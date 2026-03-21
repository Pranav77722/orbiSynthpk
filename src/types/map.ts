export interface GeoPoint {
  lat: number;
  lon: number;
  label?: string;
}

export type TimeWindow = '1h' | '6h' | '24h' | '48h' | '7d';

export type RegionPresetId =
  | 'global'
  | 'north-america'
  | 'south-america'
  | 'europe'
  | 'middle-east'
  | 'africa'
  | 'asia-pacific'
  | 'indo-pacific';

export interface RegionPreset {
  id: RegionPresetId;
  label: string;
  centerLng: number;
  centerLat: number;
  zoom: number;
}

export type MapLayerId =
  | 'geopoliticalBoundaries'
  | 'conflicts'
  | 'hotspots'
  | 'bases'
  | 'nuclear'
  | 'military'
  | 'cables'
  | 'pipelines'
  | 'waterways'
  | 'ports'
  | 'sanctions'
  | 'irradiators'
  | 'ais'
  | 'flights'
  | 'weather'
  | 'climate'
  | 'fires'
  | 'natural'
  | 'economic'
  | 'outages'
  | 'cyberThreats'
  | 'datacenters'
  | 'protests'
  | 'displacement'
  | 'ucdpEvents'
  | 'minerals'
  | 'spaceports'
  | 'gpsJamming'
  | 'startupHubs'
  | 'techHQs'
  | 'cloudRegions'
  | 'techEvents'
  | 'accelerators'
  | 'stockExchanges'
  | 'financialCenters'
  | 'centralBanks'
  | 'commodityHubs'
  | 'gulfInvestments'
  | 'positiveEvents'
  | 'kindness'
  | 'happiness'
  | 'renewableInstallations'
  | 'speciesRecovery'
  | 'miningSites'
  | 'processingPlants'
  | 'commodityPorts'
  | 'tradeRoutes'
  | 'ciiChoropleth'
  | 'dayNight'
  | 'news'
  | 'iranAttacks'
  | 'vessels'
  | 'military-bases';

export type MapLayers = Partial<Record<MapLayerId, boolean>>;

export interface MapCameraState {
  latitude: number;
  longitude: number;
  zoom: number;
}
