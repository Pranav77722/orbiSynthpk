export type TheaterName =
  | 'middle-east'
  | 'eastern-europe'
  | 'western-europe'
  | 'western-pacific'
  | 'horn-of-africa';

export interface MilitaryBase {
  id: string;
  name: string;
  country: string;
  operatorCountry?: string;
  theater?: TheaterName;
  lat: number;
  lon: number;
  type: string;
}

export interface FlightSignal {
  id: string;
  callsign?: string;
  lat: number;
  lon: number;
  country?: string;
  operatorCountry?: string;
  timestamp: number;
}

export interface VesselSignal {
  id: string;
  mmsi?: string;
  name?: string;
  lat: number;
  lon: number;
  country?: string;
  operatorCountry?: string;
  vesselClass?: string;
  timestamp: number;
  aisGap?: boolean;
}

export type VesselClusterType = 'deployment' | 'exercise' | 'transit';

export interface VesselCluster {
  id: string;
  type: VesselClusterType;
  theater: TheaterName;
  vesselIds: string[];
  vesselCount: number;
  hasCarrier: boolean;
  centerLat: number;
  centerLon: number;
  detectedAt: number;
}

export interface ForeignPresenceEvent {
  id: string;
  hostCountry: string;
  operatorCountry: string;
  theater: TheaterName;
  weight: number;
  detectedAt: number;
}

export interface MilitarySurgeResult {
  theater: TheaterName;
  flights: number;
  vessels: number;
  foreignPresenceWeight: number;
  clusters: VesselCluster[];
  severity: 'normal' | 'elevated' | 'high';
  updatedAt: number;
}
