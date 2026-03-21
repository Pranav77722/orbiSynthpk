import type { GeoPoint } from '@/types';

type StrategicHub = GeoPoint & {
  id: string;
  name: string;
  countryCode: string;
  aliases?: string[];
};

export const STRATEGIC_HUBS: StrategicHub[] = [
  { id: 'kyiv', name: 'Kyiv', countryCode: 'UA', lat: 50.4501, lon: 30.5234, aliases: ['kiev'] },
  { id: 'tehran', name: 'Tehran', countryCode: 'IR', lat: 35.6892, lon: 51.389 },
  { id: 'damascus', name: 'Damascus', countryCode: 'SY', lat: 33.5138, lon: 36.2765 },
  { id: 'baghdad', name: 'Baghdad', countryCode: 'IQ', lat: 33.3152, lon: 44.3661 },
  { id: 'jerusalem', name: 'Jerusalem', countryCode: 'IL', lat: 31.7683, lon: 35.2137 },
  { id: 'sanaa', name: 'Sanaa', countryCode: 'YE', lat: 15.3694, lon: 44.191 },
  { id: 'khartoum', name: 'Khartoum', countryCode: 'SD', lat: 15.5007, lon: 32.5599 },
  { id: 'mogadishu', name: 'Mogadishu', countryCode: 'SO', lat: 2.0469, lon: 45.3182 },
  { id: 'beijing', name: 'Beijing', countryCode: 'CN', lat: 39.9042, lon: 116.4074 },
  { id: 'taipei', name: 'Taipei', countryCode: 'TW', lat: 25.033, lon: 121.5654 },
  { id: 'tokyo', name: 'Tokyo', countryCode: 'JP', lat: 35.6762, lon: 139.6503 },
  { id: 'seoul', name: 'Seoul', countryCode: 'KR', lat: 37.5665, lon: 126.978 },
  { id: 'washington', name: 'Washington', countryCode: 'US', lat: 38.9072, lon: -77.0369 },
  { id: 'moscow', name: 'Moscow', countryCode: 'RU', lat: 55.7558, lon: 37.6173 },
  { id: 'london', name: 'London', countryCode: 'GB', lat: 51.5074, lon: -0.1278 },
  { id: 'paris', name: 'Paris', countryCode: 'FR', lat: 48.8566, lon: 2.3522 },
  { id: 'berlin', name: 'Berlin', countryCode: 'DE', lat: 52.52, lon: 13.405 },
  { id: 'warsaw', name: 'Warsaw', countryCode: 'PL', lat: 52.2297, lon: 21.0122 },
  { id: 'abuja', name: 'Abuja', countryCode: 'NG', lat: 9.0765, lon: 7.3986 },
  { id: 'addis-ababa', name: 'Addis Ababa', countryCode: 'ET', lat: 8.9806, lon: 38.7578 },
  { id: 'caracas', name: 'Caracas', countryCode: 'VE', lat: 10.4806, lon: -66.9036 },
  { id: 'mexico-city', name: 'Mexico City', countryCode: 'MX', lat: 19.4326, lon: -99.1332 },
  { id: 'riyadh', name: 'Riyadh', countryCode: 'SA', lat: 24.7136, lon: 46.6753 },
  { id: 'doha', name: 'Doha', countryCode: 'QA', lat: 25.2854, lon: 51.531 },
  { id: 'abu-dhabi', name: 'Abu Dhabi', countryCode: 'AE', lat: 24.4539, lon: 54.3773 },
  { id: 'manila', name: 'Manila', countryCode: 'PH', lat: 14.5995, lon: 120.9842 },
  { id: 'ankara', name: 'Ankara', countryCode: 'TR', lat: 39.9334, lon: 32.8597 },
  { id: 'cairo', name: 'Cairo', countryCode: 'EG', lat: 30.0444, lon: 31.2357 },
  { id: 'kabul', name: 'Kabul', countryCode: 'AF', lat: 34.5553, lon: 69.2075 },
  { id: 'tripoli', name: 'Tripoli', countryCode: 'LY', lat: 32.8872, lon: 13.1913 },
];
