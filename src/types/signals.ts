export type SignalType =
  | 'military_flights'
  | 'naval_vessels'
  | 'protests'
  | 'news_velocity'
  | 'ais_gaps'
  | 'satellite_fires'
  | 'earthquakes'
  | 'internet_outages';

export interface SignalEvent {
  id: string;
  type: SignalType;
  lat: number;
  lon: number;
  region?: string;
  countryCode?: string;
  value?: number;
  severity?: number;
  timestamp: number;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface SignalWeight {
  type: SignalType;
  weight: number;
}

export interface AggregatedSignal {
  countryCode: string;
  score: number;
  contributions: Record<SignalType, number>;
  updatedAt: number;
}

export interface SignalAggregateInput {
  countryCode: string;
  baselineRisk: number;
  events: SignalEvent[];
  mentionCount: number;
  severityMultiplier?: number;
  inFocalPoint?: boolean;
  hotspotNearby?: boolean;
}
