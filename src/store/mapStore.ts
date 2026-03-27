/**
 * Map UI state store.
 * Manages active layers, selected marker, search results, and UI overlays.
 * Replaces the web app's URL state coupling (parseMapUrlState) with Zustand.
 */

import { create } from 'zustand';
import type { MapLayers, GeoPoint, TimeWindow } from '@/types';

export type MapMode = 'default' | 'country-select' | 'search-result';

interface MapState {
  activeMode: MapMode;

  // Camera state
  camera: {
    latitude: number;
    longitude: number;
    zoom: number;
  };

  // Selected geographic point (from tap or search)
  selectedPoint: (GeoPoint & { countryCode?: string }) | null;

  // Layer visibility overrides beyond settings defaults
  layerOverrides: Partial<MapLayers>;

  // Active map event time filter
  timeWindow: TimeWindow;

  // Visual mode toggle
  is3DMode: boolean;

  // Whether the layer toggle panel is open
  layerPanelOpen: boolean;

  // Country code hovered/selected on the map
  focusedCountryCode: string | null;

  // Actions
  setCamera: (lat: number, lon: number, zoom: number) => void;
  selectPoint: (point: (GeoPoint & { countryCode?: string }) | null) => void;
  setLayerOverride: (layer: keyof MapLayers, enabled: boolean) => void;
  clearLayerOverrides: () => void;
  setLayerPanelOpen: (open: boolean) => void;
  setFocusedCountry: (code: string | null) => void;
  setMode: (mode: MapMode) => void;
  setTimeWindow: (window: TimeWindow) => void;
  set3DMode: (enabled: boolean) => void;
  resetCamera: () => void;
}

const DEFAULT_CAMERA = { latitude: 20, longitude: 0, zoom: 2 };

export const useMapStore = create<MapState>()((set) => ({
  activeMode: 'default',
  camera: DEFAULT_CAMERA,
  selectedPoint: null,
  layerOverrides: {},
  timeWindow: '24h',
  is3DMode: false,
  layerPanelOpen: false,
  focusedCountryCode: null,

  setCamera: (latitude, longitude, zoom) =>
    set({ camera: { latitude, longitude, zoom } }),

  selectPoint: (point) =>
    set({ selectedPoint: point, activeMode: point ? 'country-select' : 'default' }),

  setLayerOverride: (layer, enabled) =>
    set((s) => ({ layerOverrides: { ...s.layerOverrides, [layer]: enabled } })),

  clearLayerOverrides: () => set({ layerOverrides: {} }),

  setLayerPanelOpen: (open) => set({ layerPanelOpen: open }),

  setFocusedCountry: (code) => set({ focusedCountryCode: code }),

  setMode: (mode) => set({ activeMode: mode }),

  setTimeWindow: (window) => set({ timeWindow: window }),

  set3DMode: (enabled) => set({ is3DMode: enabled }),

  resetCamera: () => set({ camera: DEFAULT_CAMERA, selectedPoint: null, activeMode: 'default' }),
}));
