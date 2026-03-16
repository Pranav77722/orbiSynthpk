/**
 * News service for World Monitor Mobile.
 *
 * The web app's RSS feed parsing used DOMParser (browser-only) to parse XML.
 * On mobile we call the existing Vercel /api endpoints (which already do the
 * RSS proxying, parsing, and caching server-side) instead of re-parsing RSS
 * directly in the client.
 *
 * This gives us:
 * - Typed JSON responses
 * - Server-side de-duplication and caching (Upstash Redis)
 * - Consistent threat classification from the server
 * - No browser-only XML parsing
 *
 * Primary endpoint: GET /api/news/v1/feed-digest?variant=full&lang=en
 * Returns CategoryBucket map matching the proto contract.
 */

import { apiGet } from '@/api/client';
import { classifyByKeyword, type ThreatClassification } from '@/utils/threatClassifier';
import { ALERT_KEYWORDS, ALERT_EXCLUSIONS } from '@/config/alertKeywords';
import type { NewsItem, ClusteredEvent, VelocityMetrics, VelocityLevel, SentimentType } from '@/types';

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

// ── Mappers ────────────────────────────────────────────────────────────────

function mapApiItem(item: ApiNewsItem, category: string): NewsItem {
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

// ── Feed digest fetcher ────────────────────────────────────────────────────

export async function fetchFeedDigest(
  variant: string,
  lang: string,
): Promise<ApiFeedDigestResponse> {
  return apiGet<ApiFeedDigestResponse>(
    `/api/news/v1/feed-digest?variant=${variant}&lang=${lang}`,
  );
}

// ── Category news fetcher ──────────────────────────────────────────────────

export async function fetchCategoryNews(
  category: string,
  variant: string,
  lang: string,
): Promise<NewsItem[]> {
  const digest = await fetchFeedDigest(variant, lang);
  const bucket = digest.categories[category];
  if (!bucket?.items?.length) return [];
  return bucket.items.map((item) => mapApiItem(item, category));
}

// ── All news fetcher (flattened) ───────────────────────────────────────────

export async function fetchAllNews(
  variant: string,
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

  // Deduplicate by link
  const seen = new Set<string>();
  const deduped = all.filter((item) => {
    if (seen.has(item.link)) return false;
    seen.add(item.link);
    return true;
  });

  // Sort by pubDate desc
  deduped.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());

  return { items: deduped, byCategory, generatedAt: digest.generatedAt };
}

// ── Breaking news detection ────────────────────────────────────────────────

/**
 * Classify a news item as breaking/alert based on keyword matching.
 * Mirrors the web app's logic in classifyByKeyword + alert keyword matching.
 */
export function isBreakingAlert(item: NewsItem): boolean {
  if (item.isAlert) return true;
  if (item.threat?.level === 'critical') return true;
  const title = item.title.toLowerCase();
  return ALERT_KEYWORDS.some((kw) => title.includes(kw.toLowerCase()))
    && !ALERT_EXCLUSIONS.some((ex) => title.includes(ex.toLowerCase()));
}

// ── Velocity metrics calculation ───────────────────────────────────────────

/**
 * Calculates news velocity — how fast items are arriving.
 * Simplified version of the web app's velocity.ts logic (no Web Worker needed).
 */
export function computeVelocityMetrics(items: NewsItem[]): VelocityMetrics {
  if (!items.length) {
    return { sourcesPerHour: 0, level: 'normal', trend: 'stable', sentiment: 'neutral', sentimentScore: 0 };
  }

  const now = Date.now();
  const oneHourAgo = now - 3_600_000;
  const recentItems = items.filter((i) => new Date(i.pubDate).getTime() > oneHourAgo);

  const sourcesPerHour = recentItems.length;

  let level: VelocityLevel = 'normal';
  if (sourcesPerHour > 30) level = 'spike';
  else if (sourcesPerHour > 15) level = 'elevated';

  const alertCount = recentItems.filter((i) => i.isAlert).length;
  const alertRatio = alertCount / (recentItems.length || 1);

  let sentiment: SentimentType = 'neutral';
  if (alertRatio > 0.3) sentiment = 'negative';
  else if (alertRatio < 0.05) sentiment = 'positive';

  return {
    sourcesPerHour,
    level,
    trend: 'stable', // simplified — full trend calculation needs history
    sentiment,
    sentimentScore: -alertRatio + 0.5,
  };
}

// ── Clustering ─────────────────────────────────────────────────────────────

/**
 * Cluster similar news items by title similarity.
 * Simplified version — groups by source+timeWindow proximity.
 * Full clustering used Supercluster in the web app which is map-layer specific.
 */
export function clusterNewsItems(items: NewsItem[], windowMs = 30 * 60 * 1000): ClusteredEvent[] {
  const clusters: Map<string, ClusteredEvent> = new Map();

  for (const item of items) {
    // Simple keyword-based cluster key from the first 6 significant words of the title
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
