import type { VariantConfig } from '@/types';

export const commodityVariantConfig: VariantConfig = {
  key: 'commodity',
  displayName: 'COMMODITIES',
  emoji: '⛏️',
  accentColor: '#F59E0B',
  defaultMapLayers: ['minerals', 'pipelines', 'ports', 'miningSites', 'commodityHubs', 'waterways', 'commodityPorts'],
  hiddenMapLayers: [],
  defaultPanels: [
    'energyPrices',
    'oilAnalytics',
    'supplyChain',
    'chokepoints',
    'miningNews',
    'opecWatch',
    'shippingCosts',
    'commodityNews',
    'tradePolicy',
    // liveVideo panel removed - not implemented
  ],
  feedCategories: ['energy', 'mining', 'metals', 'agriculture', 'shipping', 'opec', 'gulf-economics'],
  aiSystemPrompt:
    'You are a commodities and energy markets analyst. Focus on oil/gas price drivers, mining sector developments, supply chain disruptions, OPEC+ decisions, chokepoint risks, and critical mineral supply dynamics.',
  aiPromptFocus: 'Surface physical bottlenecks, producer policy shifts, and inventory-demand imbalances.',
  marketTickers: ['OIL', 'BRENT', 'GAS', 'GOLD', 'SILVER', 'COPPER', 'LNG'],
  searchSources: ['news', 'commodities', 'markets', 'map', 'signals'],
  enabledFeatures: ['aiBrief', 'marketData', 'mapLayers', 'alerts', 'commodityIntel'],
};
