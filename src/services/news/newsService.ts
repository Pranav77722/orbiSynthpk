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

const RSS_TIMEOUT_MS = 4_500;
const FEED_ITEM_LIMIT = 6;
const CATEGORY_ITEM_LIMIT = 16;
const MAX_FALLBACK_CATEGORIES = 5;
const MAX_FALLBACK_FEEDS_PER_CATEGORY = 1;
const MAX_ENRICH_TEXT_LENGTH = 320;
const FALLBACK_CACHE_TTL_MS = 5 * 60 * 1000;
const HEAVY_FALLBACK_VARIANTS = new Set<AppVariant>(['full', 'tech', 'finance']);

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
  return {
    source: item.source,
    title: item.title,
    link: item.link,
    pubDate: new Date(item.publishedAt * 1000).toISOString(),
    isAlert: item.isAlert,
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

    items.push({
      source,
      title,
      link,
      publishedAt,
      isAlert,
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
  if (HEAVY_FALLBACK_VARIANTS.has(variant)) {
    return {
      categories: Object.fromEntries(
        FEED_TAB_CATEGORIES.map((category) => [category, { items: [] }]),
      ) as Record<string, { items: ApiNewsItem[] }>,
      feedStatuses: { fallback: 'light_mode' },
      generatedAt: new Date().toISOString(),
    };
  }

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
  try {
    return await apiGet<ApiFeedDigestResponse>(
      `/api/news/v1/list-feed-digest?variant=${variant}&lang=${lang}`,
    );
  } catch (error) {
    console.error('[newsService] fetchFeedDigest failed, using fallback:', error);
    return fetchDirectRssDigest(variant, lang);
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

  deduped.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());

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
