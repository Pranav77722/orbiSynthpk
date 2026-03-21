import type { VariantConfig } from '@/types';

export const financeVariantConfig: VariantConfig = {
  key: 'finance',
  displayName: 'FINANCE',
  emoji: '📈',
  accentColor: '#10B981',
  defaultMapLayers: ['stockExchanges', 'financialCenters', 'centralBanks', 'commodityHubs', 'gulfInvestments', 'cables'],
  hiddenMapLayers: ['bases', 'nuclear', 'conflicts', 'protests', 'fires'],
  defaultPanels: [
    'marketTicker',
    'livePrices',
    'sectorHeatmap',
    'centralBankWatch',
    'fredIndicators',
    'predictionMarkets',
    'btcEtfFlows',
    'stablecoins',
    'forexPanel',
    'supplyChain',
    'tradePolicy',
    'economicPanel',
    'gulfFDI',
    'liveVideo',
  ],
  feedCategories: ['finance', 'markets', 'central-banks', 'commodities', 'crypto', 'trade', 'energy-markets'],
  aiSystemPrompt:
    'You are a macro financial analyst. Focus on market-moving events, central bank signals, currency movements, commodity price drivers, and systemic financial risks. Identify the top developments affecting global capital markets.',
  aiPromptFocus: 'Prioritize rates, liquidity, volatility, and cross-asset correlation signals.',
  marketTickers: ['DOW', 'SPX', 'NDX', 'BTC', 'GOLD', 'OIL', 'EUR/USD', 'GBP/USD', 'VIX'],
  searchSources: ['news', 'markets', 'countries', 'map', 'signals', 'commodities'],
  enabledFeatures: ['aiBrief', 'marketData', 'mapLayers', 'alerts', 'liveVideo', 'predictionMarkets'],
};
