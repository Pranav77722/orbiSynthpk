// Core domain types for World Monitor Mobile
// Ported from src/types/index.ts with web-only fields removed

export type PropagandaRisk = 'low' | 'medium' | 'high';

export interface Feed {
  name: string;
  url: string | Record<string, string>;
  type?: string;
  region?: string;
  propagandaRisk?: PropagandaRisk;
  stateAffiliated?: string;
  lang?: string;
}

export type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type EventCategory =
  | 'conflict' | 'protest' | 'disaster' | 'diplomatic' | 'economic'
  | 'terrorism' | 'cyber' | 'health' | 'environmental' | 'military'
  | 'crime' | 'infrastructure' | 'tech' | 'general';

export interface ThreatClassification {
  level: ThreatLevel;
  category: EventCategory;
  confidence: number;
  source: 'keyword' | 'ml' | 'llm';
}

export interface NewsItem {
  source: string;
  title: string;
  link: string;
  pubDate: string; // ISO string (Date is not safely serializable across layers)
  isAlert: boolean;
  monitorColor?: string;
  tier?: number;
  threat?: ThreatClassification;
  lat?: number;
  lon?: number;
  locationName?: string;
  lang?: string;
  imageUrl?: string;
  happyCategory?: HappyContentCategory;
}

export type HappyContentCategory =
  | 'science' | 'environment' | 'health' | 'community' | 'innovation'
  | 'arts' | 'education' | 'humanitarian' | 'positive' | 'other';

export type VelocityLevel = 'normal' | 'elevated' | 'spike';
export type SentimentType = 'negative' | 'neutral' | 'positive';
export type DeviationLevel = 'normal' | 'elevated' | 'spike' | 'quiet';

export interface VelocityMetrics {
  sourcesPerHour: number;
  level: VelocityLevel;
  trend: 'rising' | 'stable' | 'falling';
  sentiment: SentimentType;
  sentimentScore: number;
}

export interface ClusteredEvent {
  id: string;
  primaryTitle: string;
  primarySource: string;
  primaryLink: string;
  sourceCount: number;
  topSources: Array<{ name: string; tier: number; url: string }>;
  allItems: NewsItem[];
  firstSeen: string;
  lastUpdated: string;
  isAlert: boolean;
  monitorColor?: string;
  velocity?: VelocityMetrics;
  threat?: ThreatClassification;
  lat?: number;
  lon?: number;
  lang?: string;
}

export interface MarketData {
  symbol: string;
  name: string;
  display: string;
  price: number | null;
  change: number | null;
  sparkline?: number[];
}

export interface CryptoData {
  name: string;
  symbol: string;
  price: number;
  change: number;
  sparkline?: number[];
}

// 'escalating' maps to 'rising' for display components that use a 3-way trend
export type EscalationTrend = 'escalating' | 'rising' | 'stable' | 'falling' | 'de-escalating';

export interface Hotspot {
  id: string;
  name: string;
  lat: number;
  lon: number;
  keywords: string[];
  subtext?: string;
  location?: string;
  level?: 'low' | 'elevated' | 'high';
  description?: string;
  escalationScore?: 1 | 2 | 3 | 4 | 5;
  escalationTrend?: EscalationTrend;
  whyItMatters?: string;
}

export interface GeoPoint {
  lat: number;
  lon: number;
  label?: string;
}

export type MapLayerId =
  | 'geopoliticalBoundaries'
  | 'conflicts' | 'hotspots' | 'bases' | 'nuclear' | 'military'
  | 'cables' | 'pipelines' | 'waterways' | 'ports'
  | 'sanctions' | 'irradiators'
  | 'ais' | 'flights'
  | 'weather' | 'climate' | 'fires' | 'natural'
  | 'economic' | 'outages' | 'cyberThreats' | 'datacenters'
  | 'protests' | 'displacement' | 'ucdpEvents'
  | 'minerals' | 'spaceports' | 'gpsJamming'
  // Tech variant layers
  | 'startupHubs' | 'techHQs' | 'cloudRegions' | 'techEvents' | 'accelerators'
  // Finance variant layers
  | 'stockExchanges' | 'financialCenters' | 'centralBanks' | 'commodityHubs' | 'gulfInvestments'
  // Happy variant layers
  | 'positiveEvents' | 'kindness' | 'happiness' | 'renewableInstallations' | 'speciesRecovery'
  // Commodity variant layers
  | 'miningSites' | 'processingPlants' | 'commodityPorts'
  // Trade / overlay layers
  | 'tradeRoutes' | 'ciiChoropleth' | 'dayNight' | 'news' | 'iranAttacks';

export type MapLayers = Partial<Record<MapLayerId, boolean>>;

export interface CountryIntelligence {
  code: string;
  name: string;
  instabilityScore?: number;
  instabilityTrend?: 'rising' | 'stable' | 'falling';
  topHeadlines: NewsItem[];
  signals: CountrySignals;
  brief?: string;
  briefProvider?: string;
  briefGeneratedAt?: string;
  economicIndicators?: EconomicIndicator[];
}

export interface CountrySignals {
  protests?: number;
  militaryAir?: number;
  militarySea?: number;
  outages?: number;
  earthquakes?: number;
  displaced?: number;
  conflictEvents?: number;
  activeStrikes?: number;
  gpsJammingZones?: number;
}

export interface EconomicIndicator {
  label: string;
  value: string | number;
  change?: number;
  source?: string;
}

export interface StrategicRisk {
  country: string;
  countryCode: string;
  overallRisk: number;
  components: {
    military: number;
    economic: number;
    political: number;
    cyber: number;
  };
  trend: EscalationTrend;
  summary?: string;
}

export interface PredictionMarket {
  id: string;
  title: string;
  probability: number;
  volume?: number;
  url?: string;
  category?: string;
  closesAt?: string;
}

export interface AiSummary {
  summary: string;
  provider: 'ollama' | 'groq' | 'openrouter' | 'browser' | 'extractive' | 'cache';
  model: string;
  cached: boolean;
  generatedAt: string;
}

export type AppVariant = 'full' | 'tech' | 'finance' | 'happy';

export interface AppConfig {
  variant: AppVariant;
  apiBaseUrl: string;
  apiKey?: string;
}

export interface Monitor {
  id: string;
  label: string;
  query: string;
  color: string;
}

// Panel-level config
export interface PanelConfig {
  name: string;
  enabled: boolean;
  priority?: number;
}

export type DataFreshness = 'live' | 'cached' | 'stale' | 'unavailable';

export interface DataState<T> {
  data: T | null;
  freshness: DataFreshness;
  lastUpdated: number | null;
  error?: string;
}
