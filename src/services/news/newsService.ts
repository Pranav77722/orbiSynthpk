/**
 * News service for World Monitor Mobile.
 *
 * Primary path uses the hosted /api digest endpoint.
 * Fallback path uses direct RSS fetching + local parsing/classification when
 * API endpoints are unavailable from React Native (e.g., auth/origin gating).
 */

import { XMLParser } from 'fast-xml-parser';
import { apiGet } from '@/api/client';
import { ALERT_EXCLUSIONS, ALERT_KEYWORDS } from '@/config/alertKeywords';
import { getVariantConfig } from '@/config/variants';
import { getCached, setCached } from '@/persistence';
import { geoLocateText } from '@/services/geoLocator';
import { classifyByKeyword } from '@/utils/threatClassifier';
import type {
  AppVariant,
  ClusteredEvent,
  NewsItem,
  SentimentType,
  ThreatClassification,
  VelocityLevel,
  VelocityMetrics,
} from '@/types';

// ── Response types (mirrors proto ListFeedDigestResponse) ─────────────────

export interface ApiFeedDigestResponse {
  categories: Record<string, { items: ApiNewsItem[] }>;
  feedStatuses: Record<string, string>;
  generatedAt: string;
}

interface ApiNewsItem {
  source: string;
  title: string;
  link: string;
  publishedAt: number; // Unix timestamp seconds
  isAlert: boolean;
  tier?: 1 | 2 | 3 | 4;
  propagandaRisk?: 'low' | 'medium' | 'high';
  stateAffiliated?: boolean;
  reliabilityScore?: number;
  biasRating?: 'low' | 'medium' | 'high';
  threat?: {
    level: string;
    category: string;
    confidence: number;
    source: string;
  };
  location?: { latitude: number; longitude: number };
  locationName: string;
}

type FeedCategoryKey =
  | 'politics'
  | 'us'
  | 'europe'
  | 'middleeast'
  | 'africa'
  | 'latam'
  | 'asia'
  | 'energy'
  | 'markets'
  | 'tech';

interface FeedConfig {
  name: string;
  url: string;
}

const FEED_CATEGORY_ALIAS_MAP: Record<string, FeedCategoryKey[]> = {
  geopolitics: ['politics', 'middleeast', 'europe'],
  defense: ['politics', 'middleeast'],
  mena: ['middleeast'],
  disaster: ['politics'],
  'ai-ml': ['tech'],
  startups: ['tech'],
  venture: ['tech', 'markets'],
  cybersecurity: ['tech'],
  cloud: ['tech'],
  semiconductors: ['tech', 'markets'],
  openSource: ['tech'],
  techPolicy: ['tech', 'politics'],
  finance: ['markets', 'politics'],
  'central-banks': ['markets'],
  commodities: ['energy', 'markets'],
  crypto: ['markets', 'tech'],
  trade: ['markets', 'politics'],
  'energy-markets': ['energy', 'markets'],
  mining: ['energy', 'markets'],
  metals: ['energy', 'markets'],
  agriculture: ['markets'],
  shipping: ['markets', 'politics'],
  opec: ['energy', 'middleeast'],
  'gulf-economics': ['energy', 'markets', 'middleeast'],
  'positive-news': ['politics', 'us', 'europe', 'asia'],
  science: ['tech'],
  health: ['politics', 'us'],
  environment: ['energy', 'politics'],
  philanthropy: ['politics', 'us'],
  development: ['politics', 'africa', 'latam'],
};

const FALLBACK_FEED_CATEGORY_ORDER: FeedCategoryKey[] = [
  'politics',
  'us',
  'europe',
  'middleeast',
  'africa',
  'latam',
  'asia',
  'energy',
  'markets',
  'tech',
];

const toFallbackCategories = (variant: AppVariant): FeedCategoryKey[] => {
  const config = getVariantConfig(variant);
  const mapped = new Set<FeedCategoryKey>();
  for (const category of config.feedCategories) {
    const aliasTargets = FEED_CATEGORY_ALIAS_MAP[category] ?? [];
    for (const target of aliasTargets) {
      mapped.add(target);
    }
  }
  if (mapped.size === 0) {
    return VARIANT_CATEGORY_MAP[variant] ?? FEED_TAB_CATEGORIES;
  }
  return FALLBACK_FEED_CATEGORY_ORDER.filter((key) => mapped.has(key));
};

const SOURCE_METADATA: Record<string, {
  tier: 1 | 2 | 3 | 4;
  propagandaRisk: 'low' | 'medium' | 'high';
  stateAffiliated: boolean;
  reliabilityScore: number;
  biasRating: 'low' | 'medium' | 'high';
}> = {
  'bbc world': { tier: 1, propagandaRisk: 'low', stateAffiliated: false, reliabilityScore: 87, biasRating: 'low' },
  'financial times world': { tier: 1, propagandaRisk: 'low', stateAffiliated: false, reliabilityScore: 90, biasRating: 'low' },
  'nytimes us': { tier: 1, propagandaRisk: 'low', stateAffiliated: false, reliabilityScore: 84, biasRating: 'medium' },
  'npr news': { tier: 2, propagandaRisk: 'low', stateAffiliated: false, reliabilityScore: 79, biasRating: 'low' },
  'al jazeera': { tier: 2, propagandaRisk: 'medium', stateAffiliated: true, reliabilityScore: 73, biasRating: 'medium' },
  'dw world': { tier: 2, propagandaRisk: 'low', stateAffiliated: true, reliabilityScore: 78, biasRating: 'low' },
  'techcrunch': { tier: 2, propagandaRisk: 'low', stateAffiliated: false, reliabilityScore: 76, biasRating: 'medium' },
  'wired': { tier: 2, propagandaRisk: 'low', stateAffiliated: false, reliabilityScore: 80, biasRating: 'low' },
  'coindesk': { tier: 3, propagandaRisk: 'medium', stateAffiliated: false, reliabilityScore: 68, biasRating: 'medium' },
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

const digestCacheKey = (variant: AppVariant, lang: string): string =>
  `${DIGEST_CACHE_KEY_PREFIX}:${variant}:${lang}`;

const sourceMetadata = (source: string) =>
  SOURCE_METADATA[source.trim().toLowerCase()] ?? {
    tier: 3 as const,
    propagandaRisk: 'medium' as const,
    stateAffiliated: false,
    reliabilityScore: 65,
    biasRating: 'medium' as const,
  };

const makeSeedItem = (
  variant: AppVariant,
  category: string,
  index: number,
  text: string,
  lat: number,
  lon: number,
): ApiNewsItem => {
  const source = `Orbisynth ${variant.toUpperCase()} Seed`;
  const sourceMeta = sourceMetadata(source);
  return {
    source,
    title: text,
    link: `https://www.worldmonitor.app/seed/${variant}/${category}/${index}`,
    publishedAt: Math.floor(Date.now() / 1000) - index * 60,
    isAlert: index === 0,
    tier: sourceMeta.tier,
    propagandaRisk: sourceMeta.propagandaRisk,
    stateAffiliated: sourceMeta.stateAffiliated,
    reliabilityScore: sourceMeta.reliabilityScore,
    biasRating: sourceMeta.biasRating,
    threat: classifyByKeyword(text),
    location: { latitude: lat, longitude: lon },
    locationName: category.toUpperCase(),
  };
};

const buildSeedDigest = (variant: AppVariant): ApiFeedDigestResponse => {
  const categories: Record<string, { items: ApiNewsItem[] }> = Object.fromEntries(
    FEED_TAB_CATEGORIES.map((category) => [category, { items: [] }]),
  );
  const activeCategories = toFallbackCategories(variant);
  for (const category of activeCategories) {
    categories[category] = {
      items: [
        makeSeedItem(variant, category, 0, `${category} baseline intelligence update`, 31.7, 35.2),
        makeSeedItem(variant, category, 1, `${category} monitoring stream remains active`, 25.2, 55.3),
        makeSeedItem(variant, category, 2, `${category} risk indicators refreshed from local seed`, 48.8, 2.3),
      ],
    };
  }
  return {
    categories,
    feedStatuses: { fallback: 'seed_dataset' },
    generatedAt: new Date().toISOString(),
  };
};

const RSS_TIMEOUT_MS = 4_500;
const FEED_ITEM_LIMIT = 6;
const CATEGORY_ITEM_LIMIT = 16;
const MAX_FALLBACK_CATEGORIES = 5;
const MAX_FALLBACK_FEEDS_PER_CATEGORY = 1;
const MAX_ENRICH_TEXT_LENGTH = 320;
const FALLBACK_CACHE_TTL_MS = 5 * 60 * 1000;
const DIGEST_CACHE_KEY_PREFIX = 'feed-digest';
const API_RETRY_ATTEMPTS = 3;
const API_BACKOFF_STEPS_MS = [250, 800, 1600] as const;

let fallbackDigestCache: {
  key: string;
  digest: ApiFeedDigestResponse;
  createdAt: number;
} | null = null;

const FEED_TAB_CATEGORIES: FeedCategoryKey[] = [
  'politics',
  'us',
  'europe',
  'middleeast',
  'africa',
  'latam',
  'asia',
  'energy',
  'markets',
  'tech',
];

const VARIANT_CATEGORY_MAP: Record<string, FeedCategoryKey[]> = {
  full: FEED_TAB_CATEGORIES,
  tech: ['tech', 'markets', 'politics', 'us', 'europe', 'asia'],
  finance: ['markets', 'energy', 'politics', 'us', 'europe', 'asia'],
  happy: ['politics', 'us', 'europe', 'asia', 'tech'],
};

const FALLBACK_FEEDS: Record<FeedCategoryKey, FeedConfig[]> = {
  politics: [
    { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    { name: 'Financial Times World', url: 'https://www.ft.com/world?format=rss' },
  ],
  us: [
    { name: 'NYTimes US', url: 'https://rss.nytimes.com/services/xml/rss/nyt/US.xml' },
    { name: 'NPR News', url: 'https://feeds.npr.org/1001/rss.xml' },
  ],
  europe: [
    { name: 'BBC Europe', url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml' },
    { name: 'DW World', url: 'https://rss.dw.com/rdf/rss-en-world' },
  ],
  middleeast: [
    { name: 'BBC Middle East', url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml' },
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  ],
  africa: [
    { name: 'BBC Africa', url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml' },
    { name: 'France24', url: 'https://www.france24.com/en/rss' },
  ],
  latam: [
    { name: 'Guardian Americas', url: 'https://www.theguardian.com/world/americas/rss' },
  ],
  asia: [
    { name: 'BBC Asia', url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml' },
    { name: 'Nikkei Asia', url: 'https://asia.nikkei.com/rss/feed/nar' },
  ],
  energy: [
    { name: 'EIA Today in Energy', url: 'https://www.eia.gov/rss/todayinenergy.xml' },
    { name: 'Guardian Environment', url: 'https://www.theguardian.com/environment/rss' },
  ],
  markets: [
    { name: 'NYTimes Business', url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml' },
    { name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  ],
  tech: [
    { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
    { name: 'Wired', url: 'https://www.wired.com/feed/rss' },
    { name: 'Hacker News', url: 'https://news.ycombinator.com/rss' },
  ],
};

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  parseTagValue: false,
  trimValues: true,
});

// ── Mappers ────────────────────────────────────────────────────────────────

function mapApiItem(item: ApiNewsItem, _category: string): NewsItem {
  const sourceMeta = sourceMetadata(item.source);
  return {
    source: item.source,
    title: item.title,
    link: item.link,
    pubDate: new Date(item.publishedAt * 1000).toISOString(),
    isAlert: item.isAlert,
    tier: item.tier ?? sourceMeta.tier,
    propagandaRisk: item.propagandaRisk ?? sourceMeta.propagandaRisk,
    stateAffiliated: item.stateAffiliated ?? sourceMeta.stateAffiliated,
    reliabilityScore: item.reliabilityScore ?? sourceMeta.reliabilityScore,
    biasRating: item.biasRating ?? sourceMeta.biasRating,
    threat: item.threat
      ? {
          level: item.threat.level.replace('THREAT_LEVEL_', '').toLowerCase() as ThreatClassification['level'],
          category: item.threat.category as ThreatClassification['category'],
          confidence: item.threat.confidence,
          source: item.threat.source as ThreatClassification['source'],
        }
      : undefined,
    lat: item.location?.latitude,
    lon: item.location?.longitude,
    locationName: item.locationName || undefined,
  };
}

const toArray = <T>(value: T | T[] | null | undefined): T[] => {
  if (Array.isArray(value)) {
    return value;
  }
  return value == null ? [] : [value];
};

const decodeEntities = (input: string): string =>
  input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const textValue = (value: unknown): string => {
  if (typeof value === 'string') {return value.trim();}
  if (typeof value === 'number') {return String(value);}
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record['#text'] === 'string') {return String(record['#text']).trim();}
    if (typeof record.__cdata === 'string') {return String(record.__cdata).trim();}
  }
  return '';
};

const extractLink = (value: unknown): string => {
  if (typeof value === 'string') {return value.trim();}
  const entries = toArray(value as unknown);
  for (const entry of entries) {
    if (typeof entry === 'string') {
      return entry.trim();
    }
    const linkObj = entry as Record<string, unknown>;
    if (linkObj.rel === 'alternate' && typeof linkObj.href === 'string') {
      return linkObj.href.trim();
    }
    if (typeof linkObj.href === 'string') {
      return linkObj.href.trim();
    }
    if (typeof linkObj['#text'] === 'string') {
      return String(linkObj['#text']).trim();
    }
  }
  return '';
};

const parsePublishedAt = (value: unknown): number => {
  if (typeof value === 'number') {
    return value > 1_000_000_000_000 ? Math.floor(value / 1000) : Math.floor(value);
  }

  const raw = textValue(value);
  if (!raw) {return Math.floor(Date.now() / 1000);}

  const asNum = Number(raw);
  if (!Number.isNaN(asNum)) {
    return asNum > 1_000_000_000_000 ? Math.floor(asNum / 1000) : Math.floor(asNum);
  }

  const parsed = Date.parse(raw);
  if (Number.isNaN(parsed)) {return Math.floor(Date.now() / 1000);}
  return Math.floor(parsed / 1000);
};

const toThreat = (title: string, body: string): NonNullable<ApiNewsItem['threat']> => {
  const classified = classifyByKeyword(`${title} ${body}`);
  return {
    level: classified.level,
    category: classified.category,
    confidence: classified.confidence,
    source: classified.source,
  };
};

const isAlertHeadline = (title: string, threatLevel?: string): boolean => {
  if (threatLevel === 'critical' || threatLevel === 'THREAT_LEVEL_CRITICAL') {
    return true;
  }
  const lowered = title.toLowerCase();
  return ALERT_KEYWORDS.some((kw) => lowered.includes(kw.toLowerCase()))
    && !ALERT_EXCLUSIONS.some((ex) => lowered.includes(ex.toLowerCase()));
};

const dedupeApiItems = (items: ApiNewsItem[]): ApiNewsItem[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.link || `${item.source}:${item.title}`;
    if (seen.has(key)) {return false;}
    seen.add(key);
    return true;
  });
};

const fetchFeedText = async (url: string): Promise<string | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RSS_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml, */*' },
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }
    return await response.text();
  } catch (error) {
    console.error('[newsService] fetchFeedText failed:', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const parseFeedItems = (
  xml: string,
  source: string,
  _category: FeedCategoryKey,
  itemLimit = FEED_ITEM_LIMIT,
): ApiNewsItem[] => {
  const parsed = xmlParser.parse(xml) as Record<string, unknown>;
  const rssItems = toArray((parsed.rss as Record<string, unknown> | undefined)?.channel
    ? ((parsed.rss as Record<string, unknown>).channel as Record<string, unknown>).item as unknown
    : undefined);
  const rdfItems = toArray((parsed['rdf:RDF'] as Record<string, unknown> | undefined)?.item as unknown);
  const atomItems = toArray((parsed.feed as Record<string, unknown> | undefined)?.entry as unknown);
  const rawItems = [...rssItems, ...rdfItems, ...atomItems];

  const items: ApiNewsItem[] = [];
  for (const raw of rawItems) {
    if (items.length >= itemLimit) {
      break;
    }

    const node = raw as Record<string, unknown>;
    const title = decodeEntities(textValue(node.title)).replace(/<[^>]*>/g, '').trim();
    const description = decodeEntities(
      textValue(node.description) || textValue(node.summary) || textValue(node['content:encoded']),
    ).replace(/<[^>]*>/g, ' ').trim();
    const link = extractLink(node.link);
    if (title.length === 0 || link.length === 0) {
      continue;
    }

    const publishedAt = parsePublishedAt(
      node.pubDate ?? node.published ?? node.updated ?? node['dc:date'] ?? node.date,
    );
    const enrichText = description.slice(0, MAX_ENRICH_TEXT_LENGTH);

    const threat = toThreat(title, enrichText);
    const geo = geoLocateText(`${title} ${enrichText}`);
    const isAlert = isAlertHeadline(title, threat.level);
    const sourceMeta = sourceMetadata(source);

    items.push({
      source,
      title,
      link,
      publishedAt,
      isAlert,
      tier: sourceMeta.tier,
      propagandaRisk: sourceMeta.propagandaRisk,
      stateAffiliated: sourceMeta.stateAffiliated,
      reliabilityScore: sourceMeta.reliabilityScore,
      biasRating: sourceMeta.biasRating,
      threat,
      location: geo ? { latitude: geo.lat, longitude: geo.lon } : undefined,
      locationName: geo?.locationName ?? '',
    } satisfies ApiNewsItem);
  }

  return items;
};

const fetchDirectRssDigest = async (
  variant: AppVariant,
  _lang: string,
): Promise<ApiFeedDigestResponse> => {
  const cacheKey = `${variant}`;
  const now = Date.now();
  if (
    fallbackDigestCache
    && fallbackDigestCache.key === cacheKey
    && now - fallbackDigestCache.createdAt < FALLBACK_CACHE_TTL_MS
  ) {
    return fallbackDigestCache.digest;
  }

  const activeCategories = toFallbackCategories(variant).slice(0, MAX_FALLBACK_CATEGORIES);
  const categories: Record<string, { items: ApiNewsItem[] }> = Object.fromEntries(
    FEED_TAB_CATEGORIES.map((category) => [category, { items: [] }]),
  );
  const feedStatuses: Record<string, string> = {};

  for (const category of activeCategories) {
    const feeds = (FALLBACK_FEEDS[category] ?? []).slice(0, MAX_FALLBACK_FEEDS_PER_CATEGORY);
    const fetched: ApiNewsItem[] = [];

    for (const feed of feeds) {
      const xml = await fetchFeedText(feed.url);
      if (!xml) {
        feedStatuses[feed.name] = 'error';
        continue;
      }

      try {
        const parsedItems = parseFeedItems(xml, feed.name, category, FEED_ITEM_LIMIT);
        feedStatuses[feed.name] = parsedItems.length > 0 ? 'ok' : 'empty';
        fetched.push(...parsedItems);
      } catch (error) {
        console.error('[newsService] parseFeedItems failed:', error);
        feedStatuses[feed.name] = 'parse_error';
      }
    }

    categories[category] = {
      items: dedupeApiItems(fetched)
        .sort((a, b) => b.publishedAt - a.publishedAt)
        .slice(0, CATEGORY_ITEM_LIMIT),
    };
  }

  const digest = {
    categories,
    feedStatuses,
    generatedAt: new Date().toISOString(),
  };
  const hasAnyContent = Object.values(digest.categories).some((bucket) => (bucket.items?.length ?? 0) > 0);
  if (!hasAnyContent) {
    return buildSeedDigest(variant);
  }
  fallbackDigestCache = {
    key: cacheKey,
    digest,
    createdAt: now,
  };
  return digest;
};

// ── Feed digest fetcher ────────────────────────────────────────────────────

export async function fetchFeedDigest(
  variant: AppVariant,
  lang: string,
): Promise<ApiFeedDigestResponse> {
  const cacheKey = digestCacheKey(variant, lang);
  const tryApi = async (): Promise<ApiFeedDigestResponse> => {
    let lastError: unknown = null;
    for (let i = 0; i < API_RETRY_ATTEMPTS; i += 1) {
      try {
        const digest = await apiGet<ApiFeedDigestResponse>(
          `/api/news/v1/list-feed-digest?variant=${variant}&lang=${lang}`,
        );
        setCached(cacheKey, digest);
        return digest;
      } catch (error) {
        lastError = error;
        if (i < API_RETRY_ATTEMPTS - 1) {
          const fallbackBackoff = API_BACKOFF_STEPS_MS[API_BACKOFF_STEPS_MS.length - 1] as number;
          await sleep((API_BACKOFF_STEPS_MS[i] as number | undefined) ?? fallbackBackoff);
        }
      }
    }
    throw lastError;
  };

  try {
    return await tryApi();
  } catch (error) {
    console.error('[newsService] fetchFeedDigest failed after retries:', error);
    const cached = getCached<ApiFeedDigestResponse>(cacheKey);
    if (cached?.data) {
      return cached.data;
    }
    const rssFallback = await fetchDirectRssDigest(variant, lang);
    setCached(cacheKey, rssFallback);
    return rssFallback;
  }
}

// ── Category news fetcher ──────────────────────────────────────────────────

export async function fetchCategoryNews(
  category: string,
  variant: AppVariant,
  lang: string,
): Promise<NewsItem[]> {
  const digest = await fetchFeedDigest(variant, lang);
  const bucket = digest.categories[category];
  if (!bucket?.items?.length) {return [];}
  return bucket.items.map((item) => mapApiItem(item, category));
}

// ── All news fetcher (flattened) ───────────────────────────────────────────

export async function fetchAllNews(
  variant: AppVariant,
  lang: string,
): Promise<{ items: NewsItem[]; byCategory: Record<string, NewsItem[]>; generatedAt: string }> {
  const digest = await fetchFeedDigest(variant, lang);

  const byCategory: Record<string, NewsItem[]> = {};
  const all: NewsItem[] = [];

  for (const [cat, bucket] of Object.entries(digest.categories)) {
    const items = (bucket.items ?? []).map((item) => mapApiItem(item, cat));
    byCategory[cat] = items;
    all.push(...items);
  }

  const seen = new Set<string>();
  const deduped = all.filter((item) => {
    if (seen.has(item.link)) {return false;}
    seen.add(item.link);
    return true;
  });

  deduped.sort((a, b) => {
    const timeDelta = new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime();
    if (timeDelta !== 0) {
      return timeDelta;
    }
    return (a.tier ?? 3) - (b.tier ?? 3);
  });

  return { items: deduped, byCategory, generatedAt: digest.generatedAt };
}

// ── Breaking news detection ────────────────────────────────────────────────

export function isBreakingAlert(item: NewsItem): boolean {
  if (item.isAlert) {return true;}
  if (item.threat?.level === 'critical') {return true;}
  const title = item.title.toLowerCase();
  return ALERT_KEYWORDS.some((kw) => title.includes(kw.toLowerCase()))
    && !ALERT_EXCLUSIONS.some((ex) => title.includes(ex.toLowerCase()));
}

// ── Velocity metrics calculation ───────────────────────────────────────────

export function computeVelocityMetrics(items: NewsItem[]): VelocityMetrics {
  if (!items.length) {
    return { sourcesPerHour: 0, level: 'normal', trend: 'stable', sentiment: 'neutral', sentimentScore: 0 };
  }

  const now = Date.now();
  const oneHourAgo = now - 3_600_000;
  const recentItems = items.filter((i) => new Date(i.pubDate).getTime() > oneHourAgo);

  const sourcesPerHour = recentItems.length;

  let level: VelocityLevel = 'normal';
  if (sourcesPerHour > 30) {level = 'spike';}
  else if (sourcesPerHour > 15) {level = 'elevated';}

  const alertCount = recentItems.filter((i) => i.isAlert).length;
  const alertRatio = alertCount / (recentItems.length || 1);

  let sentiment: SentimentType = 'neutral';
  if (alertRatio > 0.3) {sentiment = 'negative';}
  else if (alertRatio < 0.05) {sentiment = 'positive';}

  return {
    sourcesPerHour,
    level,
    trend: 'stable',
    sentiment,
    sentimentScore: -alertRatio + 0.5,
  };
}

// ── Clustering ─────────────────────────────────────────────────────────────

export function clusterNewsItems(items: NewsItem[], _windowMs = 30 * 60 * 1000): ClusteredEvent[] {
  const clusters: Map<string, ClusteredEvent> = new Map();

  for (const item of items) {
    const clusterKey = item.title
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 6)
      .join(' ');

    const existing = clusters.get(clusterKey);
    if (existing) {
      existing.sourceCount++;
      existing.allItems.push(item);
      existing.lastUpdated = item.pubDate;
      existing.topSources = Array.from(
        new Map(
          [...existing.topSources, { name: item.source, tier: item.tier ?? 3, url: item.link }]
            .map((s) => [s.name, s]),
        ).values(),
      ).slice(0, 5);
    } else {
      clusters.set(clusterKey, {
        id: `cluster-${clusterKey.replace(/\s/g, '-')}`,
        primaryTitle: item.title,
        primarySource: item.source,
        primaryLink: item.link,
        sourceCount: 1,
        topSources: [{ name: item.source, tier: item.tier ?? 3, url: item.link }],
        allItems: [item],
        firstSeen: item.pubDate,
        lastUpdated: item.pubDate,
        isAlert: item.isAlert,
        monitorColor: item.monitorColor,
        threat: item.threat,
        lat: item.lat,
        lon: item.lon,
        lang: item.lang,
      });
    }
  }

  return Array.from(clusters.values())
    .sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());
}
