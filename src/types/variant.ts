import type { MapLayerId } from './map';

export type VariantKey = 'full' | 'tech' | 'finance' | 'commodity' | 'happy';

export type LayerType = MapLayerId;

export type PanelKey =
  | 'worldBrief'
  | 'news'
  | 'cii'
  | 'hotspots'
  | 'focalPoints'
  | 'military'
  | 'vessels'
  | 'anomalies'
  | 'posture'
  | 'markets'
  | 'outages'
  | 'weather'
  | 'liveVideo'
  | 'techBrief'
  | 'aiNews'
  | 'githubTrending'
  | 'startupFunding'
  | 'unicornTracker'
  | 'layoffTracker'
  | 'cyberThreats'
  | 'serviceStatus'
  | 'techEvents'
  | 'marketTicker'
  | 'livePrices'
  | 'sectorHeatmap'
  | 'centralBankWatch'
  | 'fredIndicators'
  | 'predictionMarkets'
  | 'btcEtfFlows'
  | 'stablecoins'
  | 'forexPanel'
  | 'supplyChain'
  | 'tradePolicy'
  | 'economicPanel'
  | 'gulfFDI'
  | 'energyPrices'
  | 'oilAnalytics'
  | 'chokepoints'
  | 'miningNews'
  | 'opecWatch'
  | 'shippingCosts'
  | 'commodityNews'
  | 'goodNewsBrief'
  | 'humanProgress'
  | 'conservationWins'
  | 'renewableEnergy'
  | 'scienceBreakthroughs'
  | 'globalGiving'
  | 'peaceDeals'
  | 'healthProgress';

export type FeedCategory =
  | 'geopolitics'
  | 'defense'
  | 'energy'
  | 'asia'
  | 'mena'
  | 'africa'
  | 'latam'
  | 'europe'
  | 'disaster'
  | 'cyber'
  | 'ai-ml'
  | 'startups'
  | 'venture'
  | 'cybersecurity'
  | 'cloud'
  | 'semiconductors'
  | 'openSource'
  | 'techPolicy'
  | 'finance'
  | 'markets'
  | 'central-banks'
  | 'commodities'
  | 'crypto'
  | 'trade'
  | 'energy-markets'
  | 'mining'
  | 'metals'
  | 'agriculture'
  | 'shipping'
  | 'opec'
  | 'gulf-economics'
  | 'positive-news'
  | 'science'
  | 'health'
  | 'environment'
  | 'philanthropy'
  | 'development';

export type TickerSymbol =
  | 'DOW'
  | 'SPX'
  | 'NDX'
  | 'NASDAQ'
  | 'BTC'
  | 'ETH'
  | 'GOLD'
  | 'SILVER'
  | 'COPPER'
  | 'OIL'
  | 'BRENT'
  | 'GAS'
  | 'LNG'
  | 'EUR/USD'
  | 'GBP/USD'
  | 'VIX'
  | 'NVDA'
  | 'MSFT'
  | 'GOOGL'
  | 'CLEAN_ENERGY_ETF'
  | 'ESG'
  | 'SOLAR'
  | 'WIND';

export type SearchSource =
  | 'news'
  | 'countries'
  | 'hotspots'
  | 'markets'
  | 'map'
  | 'signals'
  | 'companies'
  | 'commodities'
  | 'science';

export type FeatureFlag =
  | 'aiBrief'
  | 'marketData'
  | 'mapLayers'
  | 'alerts'
  | 'liveVideo'
  | 'cyberIntel'
  | 'predictionMarkets'
  | 'commodityIntel'
  | 'positiveOnly';

export interface VariantConfig {
  key: VariantKey;
  displayName: string;
  emoji: string;
  accentColor: string;
  defaultMapLayers: LayerType[];
  hiddenMapLayers: LayerType[];
  defaultPanels: PanelKey[];
  feedCategories: FeedCategory[];
  aiSystemPrompt: string;
  aiPromptFocus: string;
  marketTickers: TickerSymbol[];
  searchSources: SearchSource[];
  enabledFeatures: FeatureFlag[];
}
