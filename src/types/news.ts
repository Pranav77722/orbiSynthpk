export type PropagandaRisk = 'low' | 'medium' | 'high';

export interface Feed {
  name: string;
  url: string | Record<string, string>;
  type?: string;
  region?: string;
  propagandaRisk?: PropagandaRisk;
  stateAffiliated?: string;
  lang?: string;
  tier?: 1 | 2 | 3 | 4;
  category?: string;
}

export type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type EventCategory =
  | 'conflict'
  | 'protest'
  | 'disaster'
  | 'diplomatic'
  | 'economic'
  | 'terrorism'
  | 'cyber'
  | 'health'
  | 'environmental'
  | 'military'
  | 'crime'
  | 'infrastructure'
  | 'tech'
  | 'general';

export interface ThreatClassification {
  level: ThreatLevel;
  category: EventCategory;
  confidence: number;
  source: 'keyword' | 'ml' | 'llm';
  matchedKeywords?: string[];
}

export type HappyContentCategory =
  | 'science'
  | 'environment'
  | 'health'
  | 'community'
  | 'innovation'
  | 'arts'
  | 'education'
  | 'humanitarian'
  | 'positive'
  | 'other';

export interface NewsItem {
  id?: string;
  source: string;
  title: string;
  link: string;
  pubDate: string;
  publishedAt?: string;
  isAlert: boolean;
  monitorColor?: string;
  tier?: number;
  threat?: ThreatClassification;
  lat?: number;
  lon?: number;
  locationName?: string;
  lang?: string;
  imageUrl?: string;
  summary?: string;
  timestamp?: number;
  happyCategory?: HappyContentCategory;
  _stale?: boolean;
  _staledAt?: number;
  propagandaRisk?: PropagandaRisk;
  stateAffiliated?: boolean;
  reliabilityScore?: number;
  biasRating?: 'low' | 'medium' | 'high';
}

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
