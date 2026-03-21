import type { VariantConfig } from '@/types';

export const techVariantConfig: VariantConfig = {
  key: 'tech',
  displayName: 'TECH',
  emoji: '💻',
  accentColor: '#A855F7',
  defaultMapLayers: ['datacenters', 'cables', 'startupHubs', 'techHQs', 'cloudRegions', 'accelerators'],
  hiddenMapLayers: ['bases', 'nuclear', 'conflicts', 'pipelines', 'vessels', 'flights'],
  defaultPanels: [
    'techBrief',
    'aiNews',
    'githubTrending',
    'startupFunding',
    'unicornTracker',
    'layoffTracker',
    'cyberThreats',
    'serviceStatus',
    'techEvents',
    'liveVideo',
  ],
  feedCategories: ['ai-ml', 'startups', 'venture', 'cybersecurity', 'cloud', 'semiconductors', 'openSource', 'techPolicy'],
  aiSystemPrompt:
    'You are a technology industry analyst. Focus on AI breakthroughs, funding rounds, product launches, regulatory developments, and cybersecurity incidents. Ignore politics and geopolitics unless they directly impact technology companies or infrastructure. Identify the top emerging tech stories.',
  aiPromptFocus: 'Emphasize product impact, adoption velocity, and cybersecurity consequences for operators.',
  marketTickers: ['NASDAQ', 'BTC', 'ETH', 'NVDA', 'MSFT', 'GOOGL'],
  searchSources: ['news', 'companies', 'markets', 'map', 'signals'],
  enabledFeatures: ['aiBrief', 'marketData', 'mapLayers', 'alerts', 'liveVideo', 'cyberIntel'],
};
