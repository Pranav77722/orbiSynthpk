import type { GeoPoint } from '@/types';
import { haversineKm } from './haversine';

export const toGridCellId = (lat: number, lon: number, cellSizeDeg = 1): string => {
  const gridLat = Math.floor(lat / cellSizeDeg) * cellSizeDeg;
  const gridLon = Math.floor(lon / cellSizeDeg) * cellSizeDeg;
  return `${gridLat.toFixed(2)}:${gridLon.toFixed(2)}:${cellSizeDeg}`;
};

export const withinRadiusKm = (
  from: GeoPoint,
  to: GeoPoint,
  radiusKm: number,
): boolean => haversineKm(from.lat, from.lon, to.lat, to.lon) <= radiusKm;

export const normalizeLongitude = (lon: number): number => {
  if (lon > 180) {
    return ((lon + 180) % 360) - 180;
  }
  if (lon < -180) {
    return ((lon - 180) % 360) + 180;
  }
  return lon;
};

export const clampLatitude = (lat: number): number => Math.max(-90, Math.min(90, lat));
