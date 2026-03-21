import type { AppVariant, MapLayers, PanelConfig, VariantConfig, VariantKey, PanelKey } from '@/types';
import { fullVariantConfig } from './full';
import { techVariantConfig } from './tech';
import { financeVariantConfig } from './finance';
import { commodityVariantConfig } from './commodity';
import { happyVariantConfig } from './happy';

export const VARIANT_CONFIGS: Record<VariantKey, VariantConfig> = {
  full: fullVariantConfig,
  tech: techVariantConfig,
  finance: financeVariantConfig,
  commodity: commodityVariantConfig,
  happy: happyVariantConfig,
};

export const VARIANT_KEYS = Object.keys(VARIANT_CONFIGS) as VariantKey[];

export function isVariantKey(value: string | null | undefined): value is VariantKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(VARIANT_CONFIGS, value);
}

export function getVariantConfig(variant: VariantKey): VariantConfig {
  return VARIANT_CONFIGS[variant] ?? fullVariantConfig;
}

export interface VariantMeta {
  id: AppVariant;
  label: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  icon: string;
}

const VARIANT_DESCRIPTIONS: Record<VariantKey, string> = {
  full: 'Geopolitics, military, OSINT, conflicts, markets',
  tech: 'AI/ML, startups, cybersecurity, developer tools',
  finance: 'Markets, trading, central banks, macro indicators',
  commodity: 'Energy, mining, shipping chokepoints, supply chains',
  happy: 'Positive global events, conservation, progress',
};

export const VARIANT_META: Record<AppVariant, VariantMeta> = VARIANT_KEYS.reduce(
  (acc, key) => {
    const config = getVariantConfig(key);
    acc[key] = {
      id: key,
      label: `${config.emoji} ${config.displayName}`,
      description: VARIANT_DESCRIPTIONS[key],
      primaryColor: config.accentColor,
      accentColor: config.accentColor,
      icon: config.emoji,
    };
    return acc;
  },
  {} as Record<AppVariant, VariantMeta>,
);

function panelLabel(panel: PanelKey): string {
  const labelMap: Record<PanelKey, string> = {
    worldBrief: 'World Brief',
    news: 'Live News',
    cii: 'Country Instability',
    hotspots: 'Hotspots',
    focalPoints: 'Focal Points',
    military: 'Military',
    vessels: 'Vessels',
    anomalies: 'Anomalies',
    posture: 'Posture',
    markets: 'Markets',
    outages: 'Outages',
    weather: 'Weather',
    liveVideo: 'Live Video',
    techBrief: 'Tech Brief',
    aiNews: 'AI News',
    githubTrending: 'GitHub Trending',
    startupFunding: 'Startup Funding',
    unicornTracker: 'Unicorn Tracker',
    layoffTracker: 'Layoff Tracker',
    cyberThreats: 'Cyber Threats',
    serviceStatus: 'Service Status',
    techEvents: 'Tech Events',
    marketTicker: 'Market Ticker',
    livePrices: 'Live Prices',
    sectorHeatmap: 'Sector Heatmap',
    centralBankWatch: 'Central Bank Watch',
    fredIndicators: 'FRED Indicators',
    predictionMarkets: 'Prediction Markets',
    btcEtfFlows: 'BTC ETF Flows',
    stablecoins: 'Stablecoins',
    forexPanel: 'Forex',
    supplyChain: 'Supply Chain',
    tradePolicy: 'Trade Policy',
    economicPanel: 'Economic Indicators',
    gulfFDI: 'Gulf FDI',
    energyPrices: 'Energy Prices',
    oilAnalytics: 'Oil Analytics',
    chokepoints: 'Chokepoints',
    miningNews: 'Mining News',
    opecWatch: 'OPEC Watch',
    shippingCosts: 'Shipping Costs',
    commodityNews: 'Commodity News',
    goodNewsBrief: 'Good News Brief',
    humanProgress: 'Human Progress',
    conservationWins: 'Conservation Wins',
    renewableEnergy: 'Renewable Energy',
    scienceBreakthroughs: 'Science Breakthroughs',
    globalGiving: 'Global Giving',
    peaceDeals: 'Peace Deals',
    healthProgress: 'Health Progress',
  };
  return labelMap[panel];
}

export const VARIANT_PANELS: Record<AppVariant, Record<string, PanelConfig>> = VARIANT_KEYS.reduce(
  (acc, key) => {
    const config = getVariantConfig(key);
    const panelMap: Record<string, PanelConfig> = {};
    config.defaultPanels.forEach((panel, index) => {
      panelMap[panel] = {
        name: panelLabel(panel),
        enabled: true,
        priority: index < 8 ? 1 : 2,
      };
    });
    acc[key] = panelMap;
    return acc;
  },
  {} as Record<AppVariant, Record<string, PanelConfig>>,
);

const FALSE_LAYER_DEFAULTS: MapLayers = {
  geopoliticalBoundaries: false,
  conflicts: false,
  hotspots: false,
  bases: false,
  nuclear: false,
  military: false,
  cables: false,
  pipelines: false,
  waterways: false,
  ports: false,
  sanctions: false,
  irradiators: false,
  ais: false,
  flights: false,
  weather: false,
  climate: false,
  fires: false,
  natural: false,
  economic: false,
  outages: false,
  cyberThreats: false,
  datacenters: false,
  protests: false,
  displacement: false,
  ucdpEvents: false,
  minerals: false,
  spaceports: false,
  gpsJamming: false,
  startupHubs: false,
  techHQs: false,
  cloudRegions: false,
  techEvents: false,
  accelerators: false,
  stockExchanges: false,
  financialCenters: false,
  centralBanks: false,
  commodityHubs: false,
  gulfInvestments: false,
  positiveEvents: false,
  kindness: false,
  happiness: false,
  renewableInstallations: false,
  speciesRecovery: false,
  miningSites: false,
  processingPlants: false,
  commodityPorts: false,
  tradeRoutes: false,
  ciiChoropleth: false,
  dayNight: false,
  news: false,
  iranAttacks: false,
  vessels: false,
  'military-bases': false,
};

function toMapLayers(config: VariantConfig): MapLayers {
  const next: MapLayers = { ...FALSE_LAYER_DEFAULTS, geopoliticalBoundaries: true };
  for (const layer of config.defaultMapLayers) {
    next[layer] = true;
  }
  for (const hidden of config.hiddenMapLayers) {
    next[hidden] = false;
  }
  return next;
}

export const VARIANT_MAP_LAYERS: Record<AppVariant, MapLayers> = VARIANT_KEYS.reduce(
  (acc, key) => {
    acc[key] = toMapLayers(getVariantConfig(key));
    return acc;
  },
  {} as Record<AppVariant, MapLayers>,
);

export function getPanels(variant: AppVariant): Record<string, PanelConfig> {
  return VARIANT_PANELS[variant] ?? VARIANT_PANELS.full;
}

export function getDefaultMapLayers(variant: AppVariant): MapLayers {
  return VARIANT_MAP_LAYERS[variant] ?? VARIANT_MAP_LAYERS.full;
}

export function getPanelsForVariant(variant: AppVariant): PanelKey[] {
  return [...(getVariantConfig(variant).defaultPanels ?? getVariantConfig('full').defaultPanels)];
}
