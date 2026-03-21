/**
 * TanStack Query hooks for map layer data.
 */

import { useQuery } from '@tanstack/react-query';
import {
  fetchConflictEvents,
  fetchMilitaryBases,
  fetchNuclearFacilities,
  fetchHotspots,
  fetchCyberThreats,
  fetchWildfires,
  fetchEarthquakes,
} from '@/services/map/mapService';
import { QUERY_CACHE_TTL, REFRESH_INTERVALS } from '@/config';
import { useSettingsStore } from '@/store/settingsStore';
import { useMapStore } from '@/store/mapStore';
import type { MapLayers } from '@/types';

export const mapKeys = {
  conflicts:  () => ['map', 'conflicts'] as const,
  bases:      () => ['map', 'bases'] as const,
  nuclear:    () => ['map', 'nuclear'] as const,
  hotspots:   () => ['map', 'hotspots'] as const,
  cyber:      () => ['map', 'cyber'] as const,
  wildfires:  () => ['map', 'wildfires'] as const,
  earthquakes:() => ['map', 'earthquakes'] as const,
};

export function useLayerEnabled(layer: keyof MapLayers): boolean {
  const storeLayers = useSettingsStore((s) => s.mapLayers);
  const overrides   = useMapStore((s) => s.layerOverrides);
  return Boolean(overrides[layer] ?? storeLayers[layer] ?? false);
}

export function useConflictEvents() {
  const enabled = useLayerEnabled('conflicts');
  return useQuery({
    queryKey: mapKeys.conflicts(),
    queryFn:  fetchConflictEvents,
    staleTime: QUERY_CACHE_TTL.map,
    refetchInterval: REFRESH_INTERVALS.map,
    enabled,
    retry: 1,
  });
}

export function useMilitaryBases() {
  const enabled = useLayerEnabled('bases');
  return useQuery({
    queryKey: mapKeys.bases(),
    queryFn:  fetchMilitaryBases,
    staleTime: QUERY_CACHE_TTL.static,
    enabled,
    retry: 1,
  });
}

export function useNuclearFacilities() {
  const enabled = useLayerEnabled('nuclear');
  return useQuery({
    queryKey: mapKeys.nuclear(),
    queryFn:  fetchNuclearFacilities,
    staleTime: QUERY_CACHE_TTL.static,
    enabled,
    retry: 1,
  });
}

export function useHotspots(forceEnabled = false) {
  const layerEnabled = useLayerEnabled('hotspots');
  return useQuery({
    queryKey: mapKeys.hotspots(),
    queryFn:  fetchHotspots,
    staleTime: QUERY_CACHE_TTL.intelligence,
    refetchInterval: REFRESH_INTERVALS.intelligence,
    enabled: forceEnabled || layerEnabled,
    retry: 1,
  });
}

export function useCyberThreats() {
  const enabled = useLayerEnabled('cyberThreats');
  return useQuery({
    queryKey: mapKeys.cyber(),
    queryFn:  fetchCyberThreats,
    staleTime: QUERY_CACHE_TTL.intelligence,
    refetchInterval: REFRESH_INTERVALS.intelligence,
    enabled,
    retry: 1,
  });
}

export function useWildfires() {
  const enabled = useLayerEnabled('fires');
  return useQuery({
    queryKey: mapKeys.wildfires(),
    queryFn:  fetchWildfires,
    staleTime: QUERY_CACHE_TTL.intelligence,
    refetchInterval: REFRESH_INTERVALS.map,
    enabled,
    retry: 1,
  });
}

export function useEarthquakes() {
  const enabled = useLayerEnabled('natural');
  return useQuery({
    queryKey: mapKeys.earthquakes(),
    queryFn:  fetchEarthquakes,
    staleTime: QUERY_CACHE_TTL.intelligence,
    refetchInterval: REFRESH_INTERVALS.map,
    enabled,
    retry: 1,
  });
}
