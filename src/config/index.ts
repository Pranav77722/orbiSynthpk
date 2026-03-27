/**
 * App-level configuration.
 * Replaces Vite env vars (import.meta.env.VITE_*) with a mobile-safe config.
 * Values can be overridden via user settings (stored in MMKV).
 */

import type { AppVariant } from '@/types';

export const APP_VERSION = '1.0.4';

// Default API base — points to the live worldmonitor.app Vercel deployment.
// Users can override this in Settings to point at a self-hosted instance.
export const DEFAULT_API_BASE_URL = 'https://www.worldmonitor.app';

// Variant determines which panel set and map layers are active.
// Default is 'full' (geopolitical). Users can switch in Settings.
export const DEFAULT_VARIANT: AppVariant = 'full';

// Refresh intervals in milliseconds (matches web app's REFRESH_INTERVALS).
export const REFRESH_INTERVALS = {
  news: 2 * 60 * 1000,         // 2 min
  intelligence: 5 * 60 * 1000, // 5 min
  market: 3 * 60 * 1000,       // 3 min
  map: 10 * 60 * 1000,         // 10 min
  country: 5 * 60 * 1000,      // 5 min
  ai: 15 * 60 * 1000,          // 15 min (AI summaries are expensive)
} as const;

// Stale thresholds: data older than this shows a "stale" indicator.
export const STALE_THRESHOLDS = {
  news: 10 * 60 * 1000,        // 10 min
  intelligence: 15 * 60 * 1000,
  market: 10 * 60 * 1000,
  map: 30 * 60 * 1000,
  country: 15 * 60 * 1000,
} as const;

// MMKV storage keys (replaces localStorage STORAGE_KEYS).
export const STORAGE_KEYS = {
  variant: 'orbisynth-variant',
  apiBaseUrl: 'wm-api-base-url',
  apiKey: 'wm-api-key',
  mapLayers: 'wm-map-layers',
  language: 'wm-language',
  theme: 'wm-theme',
  groqApiKey: 'wm-groq-api-key',
  openrouterApiKey: 'wm-openrouter-api-key',
  nvidiaApiKeyPrimary: 'wm-nvidia-api-key-primary',
  nvidiaApiKeySecondary: 'wm-nvidia-api-key-secondary',
  ollamaApiUrl: 'wm-ollama-api-url',
  ollamaModel: 'wm-ollama-model',
  monitors: 'wm-monitors',
  feedSources: 'wm-feed-sources',
  disabledSources: 'wm-disabled-sources',
  feedViewCategory: 'wm-feed-view-category',
  onboardingDone: 'wm-onboarding-done',
  navIntroShown: 'nav_intro_shown',
  lastVariant: 'wm-last-variant',
  panelOrderPrefix: 'panel-order-',
} as const;

export type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS];

// Monitor accent colors (matches web app's MONITOR_COLORS).
export const MONITOR_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#3b82f6', '#a855f7', '#ec4899', '#06b6d4',
] as const;

// How long to cache API responses in TanStack Query.
export const QUERY_CACHE_TTL = {
  news: 2 * 60 * 1000,
  intelligence: 5 * 60 * 1000,
  market: 3 * 60 * 1000,
  country: 10 * 60 * 1000,
  ai: 30 * 60 * 1000,
  map: 5 * 60 * 1000,   // map layer data refreshes every 5 min
  static: 60 * 60 * 1000, // hourly for static/config data
} as const;

// Maximum items to display in virtualized lists before truncation.
export const LIST_LIMITS = {
  news: 50,
  feed: 30,
  countries: 80,
  alerts: 20,
} as const;

// Source tier thresholds for visual prioritization.
export const TIER_COLORS: Record<number, string> = {
  1: '#ef4444', // Wire services - red accent
  2: '#f97316', // Major outlets - orange
  3: '#3b82f6', // Specialty sources - blue
  4: '#6b7280', // Aggregators - gray
};
