/**
 * Variant configuration for World Monitor Mobile.
 *
 * Replaces the web app's VITE_VARIANT build-time system with a runtime-switchable
 * config stored in MMKV. All three variants (full, tech, finance) + happy are
 * supported from a single binary via feature flags.
 *
 * Web → Mobile equivalence:
 *   VITE_VARIANT env var  →  MMKV key 'wm-variant' + useVariant() hook
 */

import type { AppVariant, MapLayers, PanelConfig } from '@/types';

export interface VariantMeta {
  id: AppVariant;
  label: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  icon: string;
}

export const VARIANT_META: Record<AppVariant, VariantMeta> = {
  full: {
    id: 'full',
    label: 'World Monitor',
    description: 'Geopolitics, military, OSINT, conflicts, markets',
    primaryColor: '#ef4444',
    accentColor: '#ef4444',
    icon: '🌍',
  },
  tech: {
    id: 'tech',
    label: 'Tech Monitor',
    description: 'AI/ML, startups, cybersecurity, developer tools',
    primaryColor: '#3b82f6',
    accentColor: '#3b82f6',
    icon: '💻',
  },
  finance: {
    id: 'finance',
    label: 'Finance Monitor',
    description: 'Markets, trading, central banks, macro indicators',
    primaryColor: '#22c55e',
    accentColor: '#22c55e',
    icon: '📈',
  },
  happy: {
    id: 'happy',
    label: 'Happy Monitor',
    description: 'Positive global events, conservation, progress',
    primaryColor: '#a855f7',
    accentColor: '#a855f7',
    icon: '🌱',
  },
};

// ── Panel configurations per variant ──────────────────────────────────────

// Each panel maps to a mobile screen tab or section.
// Priority 1 = featured in main tabs; priority 2 = secondary sections.

const FULL_PANELS: Record<string, PanelConfig> = {
  'live-news':        { name: 'Live News', enabled: true, priority: 1 },
  'insights':         { name: 'AI Insights', enabled: true, priority: 1 },
  'strategic-posture':{ name: 'Strategic Posture', enabled: true, priority: 1 },
  'cii':              { name: 'Country Instability', enabled: true, priority: 1 },
  'strategic-risk':   { name: 'Strategic Risk', enabled: true, priority: 1 },
  'intel':            { name: 'Intel Feed', enabled: true, priority: 1 },
  'gdelt-intel':      { name: 'Live Intelligence', enabled: true, priority: 1 },
  'cascade':          { name: 'Infrastructure', enabled: true, priority: 1 },
  'markets':          { name: 'Markets', enabled: true, priority: 1 },
  'economic':         { name: 'Economic Indicators', enabled: true, priority: 1 },
  'polymarket':       { name: 'Predictions', enabled: true, priority: 1 },
  'commodities':      { name: 'Commodities', enabled: true, priority: 2 },
  'crypto':           { name: 'Crypto', enabled: true, priority: 2 },
  'supply-chain':     { name: 'Supply Chain', enabled: true, priority: 2 },
  'trade-policy':     { name: 'Trade Policy', enabled: true, priority: 2 },
  'displacement':     { name: 'UNHCR Displacement', enabled: true, priority: 2 },
  'climate':          { name: 'Climate Anomalies', enabled: true, priority: 2 },
  'security-advisories': { name: 'Security Advisories', enabled: true, priority: 2 },
  'oref-sirens':      { name: 'Israel Sirens', enabled: true, priority: 2 },
  'telegram-intel':   { name: 'Telegram Intel', enabled: true, priority: 2 },
  'world-clock':      { name: 'World Clock', enabled: true, priority: 2 },
  'satellite-fires':  { name: 'Fires', enabled: true, priority: 2 },
};

const TECH_PANELS: Record<string, PanelConfig> = {
  'live-news':        { name: 'Tech News', enabled: true, priority: 1 },
  'insights':         { name: 'AI Insights', enabled: true, priority: 1 },
  'tech-events':      { name: 'Tech Events', enabled: true, priority: 1 },
  'tech-readiness':   { name: 'Tech Readiness', enabled: true, priority: 1 },
  'security-advisories': { name: 'Security Advisories', enabled: true, priority: 1 },
  'markets':          { name: 'Markets', enabled: true, priority: 1 },
  'crypto':           { name: 'Crypto', enabled: true, priority: 1 },
  'gdelt-intel':      { name: 'Live Intelligence', enabled: true, priority: 2 },
};

const FINANCE_PANELS: Record<string, PanelConfig> = {
  'live-news':        { name: 'Finance News', enabled: true, priority: 1 },
  'markets':          { name: 'Markets', enabled: true, priority: 1 },
  'macro-signals':    { name: 'Market Radar', enabled: true, priority: 1 },
  'etf-flows':        { name: 'BTC ETF Tracker', enabled: true, priority: 1 },
  'stablecoins':      { name: 'Stablecoins', enabled: true, priority: 1 },
  'economic':         { name: 'Economic Indicators', enabled: true, priority: 1 },
  'commodities':      { name: 'Commodities', enabled: true, priority: 1 },
  'crypto':           { name: 'Crypto', enabled: true, priority: 1 },
  'polymarket':       { name: 'Predictions', enabled: true, priority: 2 },
  'supply-chain':     { name: 'Supply Chain', enabled: true, priority: 2 },
  'gulf-economies':   { name: 'Gulf Economies', enabled: true, priority: 2 },
  'trade-policy':     { name: 'Trade Policy', enabled: true, priority: 2 },
};

const HAPPY_PANELS: Record<string, PanelConfig> = {
  'live-news':        { name: 'Good News', enabled: true, priority: 1 },
  'breakthroughs':    { name: 'Breakthroughs', enabled: true, priority: 1 },
  'species-comeback': { name: 'Conservation Wins', enabled: true, priority: 1 },
  'progress-charts':  { name: 'Progress Charts', enabled: true, priority: 1 },
  'giving':           { name: 'Global Giving', enabled: true, priority: 2 },
};

export const VARIANT_PANELS: Record<AppVariant, Record<string, PanelConfig>> = {
  full:    FULL_PANELS,
  tech:    TECH_PANELS,
  finance: FINANCE_PANELS,
  happy:   HAPPY_PANELS,
};

// ── Default map layers per variant ────────────────────────────────────────
// Mobile defaults are more conservative than desktop to preserve battery/data.

const FULL_MAP_LAYERS: MapLayers = {
  geopoliticalBoundaries: true,
  conflicts: true,
  hotspots: true,
  bases: false,      // high marker count — off by default on mobile
  nuclear: true,
  sanctions: true,
  weather: false,    // tile overlay — off by default on mobile
  economic: true,
  waterways: false,
  outages: true,
  natural: true,
  news: true,
};

const TECH_MAP_LAYERS: MapLayers = {
  geopoliticalBoundaries: true,
  startupHubs: true,
  techHQs: true,
  accelerators: false,
  cloudRegions: false,
  datacenters: false,
  cyberThreats: false,
  news: true,
};

const FINANCE_MAP_LAYERS: MapLayers = {
  geopoliticalBoundaries: true,
  stockExchanges: true,
  financialCenters: true,
  centralBanks: true,
  economic: true,
  gulfInvestments: false,
  tradeRoutes: false,
  news: true,
};

const HAPPY_MAP_LAYERS: MapLayers = {
  geopoliticalBoundaries: true,
  positiveEvents: true,
  speciesRecovery: true,
  renewableInstallations: true,
  happiness: true,
  kindness: false,
};

export const VARIANT_MAP_LAYERS: Record<AppVariant, MapLayers> = {
  full:    FULL_MAP_LAYERS,
  tech:    TECH_MAP_LAYERS,
  finance: FINANCE_MAP_LAYERS,
  happy:   HAPPY_MAP_LAYERS,
};

// Helpers
export function getPanels(variant: AppVariant): Record<string, PanelConfig> {
  return VARIANT_PANELS[variant] ?? FULL_PANELS;
}

export function getDefaultMapLayers(variant: AppVariant): MapLayers {
  return VARIANT_MAP_LAYERS[variant] ?? FULL_MAP_LAYERS;
}
