/**
 * Map data service.
 * Fetches geoJSON / point data for map layers from WorldMonitor RPC endpoints.
 *
 * The web app rendered map layers client-side using deck.gl + globe.gl.
 * Mobile uses react-native-maps with MapLibre tiles.
 * This service provides typed data models for each layer.
 */

import { apiGet } from '@/api/client';
import type { Hotspot, GeoPoint } from '@/types';
import { STRATEGIC_HUBS } from '@/data';
import { fetchAllNews } from '@/services/news/newsService';

// ── Layer data types ───────────────────────────────────────────────────────

export interface ConflictEvent {
  id: string;
  lat: number;
  lon: number;
  country: string;
  eventType: string;
  fatalities: number;
  description: string;
  date: string;
}

export interface MilitaryBase {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  type: string;
  operator?: string;
}

export interface NuclearFacility {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  type: 'power' | 'research' | 'weapon' | 'storage';
  status?: string;
}

export interface CyberThreat {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source?: string;
  description?: string;
  date: string;
}

export interface WildfirePoint {
  id: string;
  lat: number;
  lon: number;
  brightness: number;
  confidence: number;
  date: string;
}

export interface EarthquakeEvent {
  id: string;
  lat: number;
  lon: number;
  magnitude: number;
  depth: number;
  location: string;
  date: string;
}

export interface NewsMarker extends GeoPoint {
  id: string;
  title: string;
  source: string;
  link: string;
  isAlert: boolean;
  pubDate: string;
}

interface ApiConflictResponse {
  events: Array<{
    id: string;
    eventType: string;
    country: string;
    location?: { latitude: number; longitude: number };
    occurredAt: number;
    fatalities: number;
    actors: string[];
    admin1: string;
  }>;
}

interface ApiMilitaryBaseEntry {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  kind: string;
  countryIso2: string;
  type: string;
  branch: string;
  status: string;
  catNuclear: boolean;
}

interface ApiMilitaryBasesResponse {
  bases: ApiMilitaryBaseEntry[];
}

interface ApiCyberResponse {
  threats: Array<{
    id: string;
    type: string;
    source: string;
    indicator: string;
    location?: { latitude: number; longitude: number };
    country: string;
    severity: string;
    malwareFamily: string;
    lastSeenAt: number;
  }>;
}

interface ApiWildfireResponse {
  fireDetections: Array<{
    id: string;
    location?: { latitude: number; longitude: number };
    brightness: number;
    confidence: string;
    detectedAt: number;
  }>;
}

interface ApiEarthquakeResponse {
  earthquakes: Array<{
    id: string;
    place: string;
    magnitude: number;
    depthKm: number;
    location?: { latitude: number; longitude: number };
    occurredAt: number;
  }>;
}

const GLOBAL_MILITARY_BASES_URL =
  '/api/military/v1/list-military-bases?sw_lat=-85&sw_lon=-180&ne_lat=85&ne_lon=180&zoom=2';
const DEFAULT_HOTSPOT_COUNTRIES = new Set(['UA', 'IL', 'IR', 'SY', 'YE', 'SD', 'AF', 'IQ']);

const toEpochMs = (value: number | undefined): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return Date.now();
  }
  return value > 1_000_000_000_000 ? value : value * 1000;
};

const toIsoDate = (value: number | undefined): string => new Date(toEpochMs(value)).toISOString();

const parseNuclearType = (kind: string): NuclearFacility['type'] => {
  const normalized = kind.toLowerCase();
  if (normalized.includes('power')) {
    return 'power';
  }
  if (normalized.includes('research')) {
    return 'research';
  }
  if (normalized.includes('weapon') || normalized.includes('explosion')) {
    return 'weapon';
  }
  return 'storage';
};

const parseCyberSeverity = (value: string): CyberThreat['severity'] => {
  if (value.includes('CRITICAL')) {
    return 'critical';
  }
  if (value.includes('HIGH')) {
    return 'high';
  }
  if (value.includes('MEDIUM')) {
    return 'medium';
  }
  return 'low';
};

const parseFireConfidence = (value: string): number => {
  if (value.includes('HIGH')) {
    return 0.9;
  }
  if (value.includes('NOMINAL')) {
    return 0.65;
  }
  if (value.includes('LOW')) {
    return 0.35;
  }
  return 0.5;
};

async function fetchGlobalMilitaryBaseEntries(): Promise<ApiMilitaryBaseEntry[]> {
  const response = await apiGet<ApiMilitaryBasesResponse>(GLOBAL_MILITARY_BASES_URL);
  return response.bases ?? [];
}

// ── Fetchers ───────────────────────────────────────────────────────────────

export async function fetchConflictEvents(): Promise<ConflictEvent[]> {
  const response = await apiGet<ApiConflictResponse>('/api/conflict/v1/list-acled-events?page_size=500');
  return (response.events ?? [])
    .filter((event) => Number.isFinite(event.location?.latitude) && Number.isFinite(event.location?.longitude))
    .map((event) => {
      const actors = event.actors?.filter(Boolean).join(' vs ');
      const summary = [event.admin1, actors].filter(Boolean).join(' · ');
      return {
        id: event.id,
        lat: event.location?.latitude ?? 0,
        lon: event.location?.longitude ?? 0,
        country: event.country,
        eventType: event.eventType,
        fatalities: event.fatalities,
        description: summary || event.eventType,
        date: toIsoDate(event.occurredAt),
      };
    });
}

export async function fetchMilitaryBases(): Promise<MilitaryBase[]> {
  const entries = await fetchGlobalMilitaryBaseEntries();
  return entries.map((entry) => ({
    id: entry.id,
    name: entry.name,
    country: entry.countryIso2,
    lat: entry.latitude,
    lon: entry.longitude,
    type: entry.type || entry.kind,
    operator: entry.branch || undefined,
  }));
}

export async function fetchNuclearFacilities(): Promise<NuclearFacility[]> {
  const entries = await fetchGlobalMilitaryBaseEntries();
  return entries
    .filter((entry) => entry.catNuclear || entry.kind.toLowerCase().includes('nuclear'))
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      country: entry.countryIso2,
      lat: entry.latitude,
      lon: entry.longitude,
      type: parseNuclearType(entry.kind),
      status: entry.status || undefined,
    }));
}

export async function fetchHotspots(): Promise<Hotspot[]> {
  try {
    const { items } = await fetchAllNews('full', 'en');
    const byCountry = new Map<string, {
      code: string;
      hubName: string;
      lat: number;
      lon: number;
      mentions: number;
      alerts: number;
    }>();

    for (const hub of STRATEGIC_HUBS) {
      const aliases = [hub.name, ...(hub.aliases ?? [])].map((value) => value.toLowerCase());
      let mentions = 0;
      let alerts = 0;
      for (const item of items) {
        const text = `${item.title} ${item.locationName ?? ''}`.toLowerCase();
        if (!aliases.some((alias) => text.includes(alias))) {
          continue;
        }
        mentions += 1;
        if (item.isAlert || item.threat?.level === 'critical') {
          alerts += 1;
        }
      }

      const existing = byCountry.get(hub.countryCode);
      const score = mentions + alerts * 2;
      if (!existing || score > existing.mentions + existing.alerts * 2) {
        byCountry.set(hub.countryCode, {
          code: hub.countryCode,
          hubName: hub.name,
          lat: hub.lat,
          lon: hub.lon,
          mentions,
          alerts,
        });
      }
    }

    return Array.from(byCountry.values())
      .map((entry) => {
        let score = entry.mentions + entry.alerts * 2;
        if (score === 0 && DEFAULT_HOTSPOT_COUNTRIES.has(entry.code)) {
          score = 2;
        }
        const level: Hotspot['level'] = score >= 5 ? 'high' : score >= 2 ? 'elevated' : 'low';
        const trend: Hotspot['escalationTrend'] =
          entry.alerts > 0 ? 'escalating' : score > 0 ? 'rising' : 'stable';
        return {
          id: entry.code,
          name: entry.hubName,
          lat: entry.lat,
          lon: entry.lon,
          keywords: [],
          location: entry.hubName,
          level,
          description: entry.mentions > 0
            ? `${entry.mentions} linked reports${entry.alerts > 0 ? ` · ${entry.alerts} critical` : ''}`
            : 'Baseline strategic hotspot',
          escalationScore: Math.min(100, score * 20),
          escalationTrend: trend,
          timestamp: Date.now(),
        } satisfies Hotspot;
      })
      .filter((hotspot) => hotspot.level !== 'low')
      .sort((a, b) => (b.escalationScore ?? 0) - (a.escalationScore ?? 0));
  } catch (error) {
    console.error('[mapService] fetchHotspots fallback failed:', error);
    return STRATEGIC_HUBS
      .filter((hub) => DEFAULT_HOTSPOT_COUNTRIES.has(hub.countryCode))
      .map((hub) => ({
        id: hub.countryCode,
        name: hub.name,
        lat: hub.lat,
        lon: hub.lon,
        keywords: [],
        location: hub.name,
        level: 'elevated' as const,
        description: 'Baseline strategic hotspot',
        escalationScore: 40,
        escalationTrend: 'stable' as const,
        timestamp: Date.now(),
      }));
  }
}

export async function fetchCyberThreats(): Promise<CyberThreat[]> {
  const response = await apiGet<ApiCyberResponse>('/api/cyber/v1/list-cyber-threats?page_size=500');
  return (response.threats ?? [])
    .filter((threat) => Number.isFinite(threat.location?.latitude) && Number.isFinite(threat.location?.longitude))
    .map((threat) => ({
      id: threat.id,
      name: threat.indicator || threat.malwareFamily || threat.type,
      lat: threat.location?.latitude ?? 0,
      lon: threat.location?.longitude ?? 0,
      type: threat.type.replace('CYBER_THREAT_TYPE_', '').toLowerCase(),
      severity: parseCyberSeverity(threat.severity),
      source: threat.source.replace('CYBER_THREAT_SOURCE_', '').toLowerCase(),
      description: threat.malwareFamily || threat.indicator,
      date: toIsoDate(threat.lastSeenAt),
    }));
}

export async function fetchWildfires(): Promise<WildfirePoint[]> {
  const response = await apiGet<ApiWildfireResponse>('/api/wildfire/v1/list-fire-detections?page_size=500');
  return (response.fireDetections ?? [])
    .filter((point) => Number.isFinite(point.location?.latitude) && Number.isFinite(point.location?.longitude))
    .map((point) => ({
      id: point.id,
      lat: point.location?.latitude ?? 0,
      lon: point.location?.longitude ?? 0,
      brightness: point.brightness,
      confidence: parseFireConfidence(point.confidence),
      date: toIsoDate(point.detectedAt),
    }));
}

export async function fetchEarthquakes(): Promise<EarthquakeEvent[]> {
  const response = await apiGet<ApiEarthquakeResponse>('/api/seismology/v1/list-earthquakes?page_size=500');
  return (response.earthquakes ?? [])
    .filter((event) => Number.isFinite(event.location?.latitude) && Number.isFinite(event.location?.longitude))
    .map((event) => ({
      id: event.id,
      lat: event.location?.latitude ?? 0,
      lon: event.location?.longitude ?? 0,
      magnitude: event.magnitude,
      depth: event.depthKm,
      location: event.place,
      date: toIsoDate(event.occurredAt),
    }));
}

// ── Layer config ───────────────────────────────────────────────────────────

export const MAP_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// MapLibre-compatible style URL for dark basemap
export const DARK_STYLE_URL = 'https://api.maptiler.com/maps/topo-v2-dark/style.json';

// Fallback OpenStreetMap tile URL (no API key needed)
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
