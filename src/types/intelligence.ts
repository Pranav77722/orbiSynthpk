import type { NewsItem } from './news';
import type { GeoPoint } from './map';
import type { SignalType } from './signals';

export type EscalationTrend =
  | 'escalating'
  | 'rising'
  | 'stable'
  | 'falling'
  | 'de-escalating';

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
  escalationScore?: number;
  escalationTrend?: EscalationTrend;
  whyItMatters?: string;
  timestamp?: number;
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
  provider: 'ollama' | 'groq' | 'openrouter' | 'nvidia' | 'browser' | 'extractive' | 'cache';
  model: string;
  cached: boolean;
  generatedAt: string;
}

export interface CIIScore {
  countryCode: string;
  countryName: string;
  score: number;
  baselineComponent: number;
  unrestComponent: number;
  securityComponent: number;
  infoVelocityComponent: number;
  hotspotBoost: number;
  focalBoost: number;
  timestamp: number;
}

export type AnomalySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface AnomalyAlert {
  id: string;
  signal: SignalType;
  region: string;
  zScore: number;
  severity: AnomalySeverity;
  observed: number;
  mean: number;
  stddev: number;
  timestamp: number;
}

export interface ConvergenceAlert {
  id: string;
  lat: number;
  lon: number;
  locationName: string;
  eventTypes: SignalType[];
  uniqueEventTypeCount: number;
  totalEventCount: number;
  score: number;
  startedAt: number;
  updatedAt: number;
}

export interface FocalPoint {
  id: string;
  entity: string;
  signalTypes: SignalType[];
  severity: AnomalySeverity;
  confidence: number;
  intensity?: number;
  locations: GeoPoint[];
  relatedNewsIds: string[];
  updatedAt: number;
}

export interface PostureScore {
  score: number;
  level: 'stable' | 'elevated' | 'stressed' | 'critical';
  rationale: string;
  updatedAt: number;
}
