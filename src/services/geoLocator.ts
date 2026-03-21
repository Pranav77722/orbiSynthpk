import { STRATEGIC_HUBS } from '@/data';
import { normalizeText } from '@/utils';
import type { GeoPoint } from '@/types';

export interface GeoLocationResult extends GeoPoint {
  locationName: string;
  countryCode: string;
  confidence: number;
}

const hubIndex = STRATEGIC_HUBS.map((hub) => ({
  ...hub,
  normalizedName: normalizeText(hub.name),
  normalizedAliases: (hub.aliases ?? []).map(normalizeText),
}));

export const geoLocateText = (input: string): GeoLocationResult | null => {
  const text = normalizeText(input);
  if (!text) {
    return null;
  }

  for (const hub of hubIndex) {
    if (
      text.includes(hub.normalizedName) ||
      hub.normalizedAliases.some((alias) => text.includes(alias))
    ) {
      return {
        lat: hub.lat,
        lon: hub.lon,
        locationName: hub.name,
        countryCode: hub.countryCode,
        confidence: 0.9,
      };
    }
  }

  return null;
};
