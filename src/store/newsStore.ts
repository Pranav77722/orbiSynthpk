/**
 * News / feed store.
 * Holds the live news items, clustering state, and velocity metrics.
 * Server-side fetching is managed by TanStack Query; this store holds
 * derived UI state like selected items, filters, and breaking news.
 */

import { create } from 'zustand';
import type { NewsItem, ClusteredEvent, VelocityMetrics } from '@/types';

export type FeedCategory =
  | 'all' | 'politics' | 'us' | 'europe' | 'middleeast'
  | 'africa' | 'latam' | 'asia' | 'energy' | 'tech'
  | 'markets' | 'gov' | 'thinktanks';

export interface FeedFilter {
  category: FeedCategory;
  showAlertsOnly: boolean;
  minTier: 1 | 2 | 3 | 4;
  lang: string | null;
}

interface NewsState {
  // Current active feed filters
  filter: FeedFilter;

  // Breaking news banner item (top-level alert)
  breakingNews: NewsItem | null;

  // Selected news item for detail modal
  selectedItem: NewsItem | ClusteredEvent | null;

  // Velocity metrics for current feed
  velocityMetrics: VelocityMetrics | null;

  // Disabled source names (user preference)
  disabledSources: Set<string>;

  // Cached items for search (populated by useNewsDigest hook result)
  cachedItems: NewsItem[];

  // Last successful data refresh timestamp (ISO)
  lastRefreshed: string | null;

  // Actions
  setFilter: (partial: Partial<FeedFilter>) => void;
  setBreakingNews: (item: NewsItem | null) => void;
  selectItem: (item: NewsItem | ClusteredEvent | null) => void;
  setVelocityMetrics: (metrics: VelocityMetrics | null) => void;
  toggleSource: (sourceName: string) => void;
  setCachedItems: (items: NewsItem[]) => void;
  setLastRefreshed: (iso: string) => void;
  resetForVariantChange: () => void;
}

export const useNewsStore = create<NewsState>()((set, _get) => ({
  filter: {
    category: 'all',
    showAlertsOnly: false,
    minTier: 1,
    lang: null,
  },
  breakingNews: null,
  selectedItem: null,
  velocityMetrics: null,
  disabledSources: new Set<string>(),
  cachedItems: [],
  lastRefreshed: null,

  setFilter: (partial) =>
    set((s) => ({ filter: { ...s.filter, ...partial } })),

  setBreakingNews: (item) => set({ breakingNews: item }),

  selectItem: (item) => set({ selectedItem: item }),

  setVelocityMetrics: (metrics) => set({ velocityMetrics: metrics }),

  toggleSource: (sourceName) =>
    set((s) => {
      const next = new Set(s.disabledSources);
      if (next.has(sourceName)) {
        next.delete(sourceName);
      } else {
        next.add(sourceName);
      }
      return { disabledSources: next };
    }),

  setCachedItems: (items) => set({ cachedItems: items }),

  setLastRefreshed: (iso) => set({ lastRefreshed: iso }),

  resetForVariantChange: () =>
    set({
      breakingNews: null,
      selectedItem: null,
      velocityMetrics: null,
      cachedItems: [],
      lastRefreshed: null,
    }),
}));
