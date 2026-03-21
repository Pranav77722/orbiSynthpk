import { haversineKm } from '@/utils';
import type { GeoPoint } from '@/types';

export interface InfrastructurePoint extends GeoPoint {
  id: string;
  name: string;
  category: 'cables' | 'pipelines' | 'datacenters' | 'military-bases' | 'nuclear-facilities';
}

export interface InfrastructureCorrelation {
  id: string;
  name: string;
  category: InfrastructurePoint['category'];
  distanceKm: number;
}

const MAX_RADIUS_KM = 600;

export const correlateInfrastructure = (
  event: GeoPoint,
  infrastructure: InfrastructurePoint[],
): InfrastructureCorrelation[] => {
  const nearby = infrastructure
    .map((point) => ({
      id: point.id,
      name: point.name,
      category: point.category,
      distanceKm: haversineKm(event.lat, event.lon, point.lat, point.lon),
    }))
    .filter((item) => item.distanceKm <= MAX_RADIUS_KM)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return nearby;
};
