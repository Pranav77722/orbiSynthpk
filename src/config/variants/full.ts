import type { VariantConfig } from '@/types';

export const fullVariantConfig: VariantConfig = {
  key: 'full',
  displayName: 'WORLD',
  emoji: '🌍',
  accentColor: '#00D4FF',
  defaultMapLayers: ['conflicts', 'hotspots', 'news', 'protests', 'natural', 'weather', 'fires'],
  hiddenMapLayers: [],
  defaultPanels: [
    'worldBrief',
    'news',
    'cii',
    'hotspots',
    'focalPoints',
    'military',
    'vessels',
    'anomalies',
    'posture',
    'markets',
    'outages',
    'weather',
    'liveVideo',
  ],
  feedCategories: ['geopolitics', 'defense', 'energy', 'asia', 'mena', 'africa', 'latam', 'europe', 'disaster', 'cyber'],
  aiSystemPrompt:
    'You are a geopolitical intelligence analyst. Focus on conflict escalation, military posture, diplomatic developments, regime stability, and infrastructure threats. Identify the top 3-5 most strategically significant developments from the last hour.',
  aiPromptFocus: 'Prioritize escalation risk, strategic posture shifts, and near-term second-order effects.',
  marketTickers: ['DOW', 'SPX', 'BTC', 'GOLD', 'OIL', 'EUR/USD'],
  searchSources: ['news', 'countries', 'hotspots', 'markets', 'map', 'signals'],
  enabledFeatures: ['aiBrief', 'marketData', 'mapLayers', 'alerts', 'liveVideo', 'cyberIntel'],
};
