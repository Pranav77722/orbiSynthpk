import type { RegionPreset } from '@/types';

export const REGION_PRESETS: RegionPreset[] = [
  { id: 'global', label: 'Global', centerLng: 0, centerLat: 20, zoom: 1.6 },
  { id: 'north-america', label: 'North America', centerLng: -102, centerLat: 40, zoom: 2.8 },
  { id: 'south-america', label: 'South America', centerLng: -60, centerLat: -16, zoom: 3.1 },
  { id: 'europe', label: 'Europe', centerLng: 12, centerLat: 50, zoom: 3.6 },
  { id: 'middle-east', label: 'Middle East', centerLng: 45, centerLat: 30, zoom: 4.2 },
  { id: 'africa', label: 'Africa', centerLng: 20, centerLat: 2, zoom: 3.0 },
  { id: 'asia-pacific', label: 'Asia Pacific', centerLng: 115, centerLat: 25, zoom: 2.7 },
  { id: 'indo-pacific', label: 'Indo-Pacific', centerLng: 135, centerLat: 8, zoom: 3.0 },
];

export const REGION_PRESET_BY_ID = REGION_PRESETS.reduce<Record<string, RegionPreset>>((acc, preset) => {
  acc[preset.id] = preset;
  return acc;
}, {});
