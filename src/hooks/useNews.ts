/**
 * TanStack Query hooks for news/feed data.
 * These hooks handle server-state fetching, caching, stale indicators,
 * and background refresh — replacing the web app's RefreshScheduler.
 */

import { useQuery } from '@tanstack/react-query';
import { fetchAllNews } from '@/services/news/newsService';
import { useSettingsStore } from '@/store/settingsStore';
import { useNewsStore } from '@/store/newsStore';
import { QUERY_CACHE_TTL, REFRESH_INTERVALS } from '@/config';
import type { NewsItem } from '@/types';

// ── Query keys ─────────────────────────────────────────────────────────────

export const newsKeys = {
  all:       () => ['news'] as const,
  digest:    (variant: string, lang: string) => ['news', 'digest', variant, lang] as const,
  category:  (category: string, variant: string, lang: string) => ['news', 'category', category, variant, lang] as const,
};

// ── Hooks ──────────────────────────────────────────────────────────────────

/**
 * Fetches the full news digest for the current variant and language.
 * Automatically refreshes every 2 minutes.
 */
export function useNewsDigest() {
  const variant       = useSettingsStore((s) => s.variant);
  const feedCategories = useSettingsStore((s) => s.variantConfig.feedCategories);
  const language      = useSettingsStore((s) => s.language);
  const setCached     = useNewsStore((s) => s.setCachedItems);
  const setRefreshed  = useNewsStore((s) => s.setLastRefreshed);
  const variantFeedKey = feedCategories.join(',');

  return useQuery({
    queryKey: [...newsKeys.digest(variant, language), variantFeedKey],
    queryFn:  async () => {
      const result = await fetchAllNews(variant, language);
      setCached(result.items);
      setRefreshed(new Date().toISOString());
      return result;
    },
    staleTime: QUERY_CACHE_TTL.news,
    refetchInterval: REFRESH_INTERVALS.news,
    retry: 2,
  });
}

/**
 * Returns flattened, sorted news items for the specified filter.
 * Backed by the digest query so it shares the same cache entry.
 */
export function useCategoryNews(category: string) {
  const variant  = useSettingsStore((s) => s.variant);
  const feedCategories = useSettingsStore((s) => s.variantConfig.feedCategories);
  const language = useSettingsStore((s) => s.language);
  const variantFeedKey = feedCategories.join(',');

  const digest = useQuery({
    queryKey: [...newsKeys.digest(variant, language), variantFeedKey],
    queryFn:  () => fetchAllNews(variant, language),
    staleTime: QUERY_CACHE_TTL.news,
    refetchInterval: REFRESH_INTERVALS.news,
    retry: 2,
  });

  if (category === 'all' || !digest.data) {
    return { ...digest, items: digest.data?.items ?? [] };
  }

  const catItems = digest.data.byCategory[category] ?? [];
  return { ...digest, items: catItems };
}

/**
 * Returns breaking/alert-level news items only.
 */
export function useBreakingNews(): { items: NewsItem[]; isLoading: boolean; isError: boolean } {
  const { data, isLoading, isError } = useNewsDigest();
  const items = (data?.items ?? []).filter((i) => i.isAlert || i.threat?.level === 'critical');
  return { items, isLoading, isError };
}
