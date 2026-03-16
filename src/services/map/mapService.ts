/**
 * Map data service.
 * Fetches geoJSON / point data for map layers from the existing Vercel endpoints.
 *
 * The web app rendered map layers client-side using deck.gl + globe.gl.
 * Mobile uses react-native-maps with MapLibre tiles.
 * This service provides typed data models for each layer.
 */

import { apiGet } from '@/api/client';
import type { Hotspot, GeoPoint } from '@/types';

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

// ── Fetchers ───────────────────────────────────────────────────────────────

export async function fetchConflictEvents(): Promise<ConflictEvent[]> {
  return apiGet<ConflictEvent[]>('/api/conflict/v1/events');
}

export async function fetchMilitaryBases(): Promise<MilitaryBase[]> {
  return apiGet<MilitaryBase[]>('/api/military/v1/bases');
}

export async function fetchNuclearFacilities(): Promise<NuclearFacility[]> {
  return apiGet<NuclearFacility[]>('/api/military/v1/nuclear');
}

export async function fetchHotspots(): Promise<Hotspot[]> {
  return apiGet<Hotspot[]>('/api/intelligence/v1/hotspots');
}

export async function fetchCyberThreats(): Promise<CyberThreat[]> {
  return apiGet<CyberThreat[]>('/api/cyber/v1/threats');
}

export async function fetchWildfires(): Promise<WildfirePoint[]> {
  return apiGet<WildfirePoint[]>('/api/wildfire/v1/active');
}

export async function fetchEarthquakes(): Promise<EarthquakeEvent[]> {
  return apiGet<EarthquakeEvent[]>('/api/natural/v1/earthquakes');
}

// ── Layer config ───────────────────────────────────────────────────────────

export const MAP_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// MapLibre-compatible style URL for dark basemap
export const DARK_STYLE_URL = 'https://api.maptiler.com/maps/topo-v2-dark/style.json';

// Fallback OpenStreetMap tile URL (no API key needed)
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
