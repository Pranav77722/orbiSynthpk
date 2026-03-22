/**
 * Map screen powered by MapLibre + OSM raster tiles.
 *
 * This avoids Google Maps API-key dependency for core map rendering while
 * keeping layer toggles and data overlays intact.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Text, Modal,
  ScrollView, Switch,
} from 'react-native';
import {
  Camera,
  MapView,
  PointAnnotation,
} from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import {
  useConflictEvents,
  useEarthquakes,
  useHotspots,
  useLayerEnabled,
  useMilitaryBases,
  useNuclearFacilities,
} from '@/hooks/useMapLayers';
import { useSettingsStore } from '@/store/settingsStore';
import { useMapStore } from '@/store/mapStore';
import { getGroupedLayersForVariant } from '@/data/layerRegistry';

interface RegionEventPayload {
  geometry?: {
    coordinates?: number[];
  };
  properties?: {
    zoomLevel?: number;
  };
}

const OSM_RASTER_STYLE = {
  version: 8,
  name: 'Orbisynth OSM',
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-raster',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

const INITIAL_CENTER: [number, number] = [0, 20];

function isValidCoordinate(lat: number | undefined, lon: number | undefined): lat is number {
  return typeof lat === 'number'
    && typeof lon === 'number'
    && Number.isFinite(lat)
    && Number.isFinite(lon)
    && lat <= 90
    && lat >= -90
    && lon <= 180
    && lon >= -180;
}

function markerSize(magnitude: number | undefined): number {
  if (typeof magnitude !== 'number' || !Number.isFinite(magnitude)) {
    return 7;
  }
  return Math.min(18, Math.max(7, Math.round(magnitude * 2.2)));
}

function LayerPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const mapLayers  = useSettingsStore((s) => s.mapLayers);
  const setLayer   = useSettingsStore((s) => s.setMapLayer);
  const variant    = useSettingsStore((s) => s.variant);
  const grouped    = getGroupedLayersForVariant(variant);
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={layerStyles.backdrop}>
        <View style={[layerStyles.panel, { paddingBottom: Math.max(insets.bottom, SPACING.base) }]}>
          <Text style={layerStyles.heading}>Map Layers</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {grouped.map(({ group, label, items }) => (
              <View key={group}>
                <Text style={layerStyles.groupLabel}>{label}</Text>
                {items.map((item) => (
                  <View key={item.id} style={layerStyles.row}>
                    <View style={[layerStyles.dot, { backgroundColor: item.color }]} />
                    <View style={layerStyles.labelWrap}>
                      <Text style={layerStyles.label}>{item.icon} {item.displayName}</Text>
                      <Text style={layerStyles.meta}>
                        {item.dataSource === 'dynamic' ? 'Dynamic' : 'Static'}
                        {item.defaultZoom != null ? ` · Zoom ≥ ${item.defaultZoom}` : ''}
                      </Text>
                    </View>
                    <Switch
                      value={Boolean(mapLayers[item.id])}
                      onValueChange={(value) => setLayer(item.id, value)}
                      trackColor={{ false: COLORS.bgTertiary, true: item.color + '80' }}
                      thumbColor={mapLayers[item.id] ? item.color : COLORS.textDim}
                    />
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity style={layerStyles.closeBtn} onPress={onClose}>
            <Text style={layerStyles.closeTxt}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const [layerOpen, setLayerOpen] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  const setCamera = useMapStore((s) => s.setCamera);

  const conflictsEnabled = useLayerEnabled('conflicts');
  const hotspotsEnabled = useLayerEnabled('hotspots');
  const basesEnabled = useLayerEnabled('bases');
  const nuclearEnabled = useLayerEnabled('nuclear');
  const earthquakesEnabled = useLayerEnabled('natural');

  const { data: conflicts } = useConflictEvents();
  const { data: hotspots } = useHotspots();
  const { data: bases } = useMilitaryBases();
  const { data: nuclear } = useNuclearFacilities();
  const { data: earthquakes } = useEarthquakes();

  const onRegionDidChange = useCallback((feature: RegionEventPayload) => {
    const coordinates = feature.geometry?.coordinates;
    if (!coordinates || coordinates.length < 2) {
      return;
    }
    const lon = coordinates[0];
    const lat = coordinates[1];
    if (
      typeof lat !== 'number'
      || typeof lon !== 'number'
      || !Number.isFinite(lat)
      || !Number.isFinite(lon)
      || lat > 90
      || lat < -90
      || lon > 180
      || lon < -180
    ) {
      return;
    }
    const zoom = feature.properties?.zoomLevel;
    setCamera(lat, lon, typeof zoom === 'number' && Number.isFinite(zoom) ? zoom : 2);
  }, [setCamera]);

  const conflictMarkers = useMemo(
    () => (conflicts ?? []).filter((item) => isValidCoordinate(item.lat, item.lon)),
    [conflicts],
  );
  const hotspotMarkers = useMemo(
    () => (hotspots ?? []).filter((item) => isValidCoordinate(item.lat, item.lon)),
    [hotspots],
  );
  const baseMarkers = useMemo(
    () => (bases ?? []).filter((item) => isValidCoordinate(item.lat, item.lon)),
    [bases],
  );
  const nuclearMarkers = useMemo(
    () => (nuclear ?? []).filter((item) => isValidCoordinate(item.lat, item.lon)),
    [nuclear],
  );
  const earthquakeMarkers = useMemo(
    () => (earthquakes ?? []).filter((item) => isValidCoordinate(item.lat, item.lon)),
    [earthquakes],
  );

  return (
    <View style={styles.root}>
      <MapView
        style={StyleSheet.absoluteFillObject}
        mapStyle={OSM_RASTER_STYLE}
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled
        compassViewPosition={3}
        compassViewMargins={{ x: 16, y: insets.bottom + 88 }}
        onRegionDidChange={onRegionDidChange}
        regionDidChangeDebounceTime={250}
        onDidFinishLoadingMap={() => setMapFailed(false)}
        onDidFailLoadingMap={() => setMapFailed(true)}
      >
        <Camera defaultSettings={{ centerCoordinate: INITIAL_CENTER, zoomLevel: 1.3 }} />

        {conflictsEnabled && conflictMarkers.map((ev) => (
          <PointAnnotation
            key={ev.id}
            id={`conflict-${ev.id}`}
            coordinate={[ev.lon, ev.lat]}
            title={ev.eventType}
            snippet={ev.description}
          >
            <View style={[markerStyles.dot, { backgroundColor: COLORS.threatCritical }]} />
          </PointAnnotation>
        ))}

        {hotspotsEnabled && hotspotMarkers.map((h) => (
          <PointAnnotation
            key={h.id}
            id={`hotspot-${h.id}`}
            coordinate={[h.lon, h.lat]}
            title={h.name}
            snippet={h.description ?? h.subtext}
          >
            <View style={markerStyles.hotspot}>
              <Text style={markerStyles.hotspotText}>!</Text>
            </View>
          </PointAnnotation>
        ))}

        {basesEnabled && baseMarkers.map((b) => (
          <PointAnnotation
            key={b.id}
            id={`base-${b.id}`}
            coordinate={[b.lon, b.lat]}
            title={b.name}
            snippet={b.country}
          >
            <View style={[markerStyles.dot, { backgroundColor: COLORS.accentBlue }]} />
          </PointAnnotation>
        ))}

        {nuclearEnabled && nuclearMarkers.map((n) => (
          <PointAnnotation
            key={n.id}
            id={`nuclear-${n.id}`}
            coordinate={[n.lon, n.lat]}
            title={n.name}
            snippet={`${n.country} · ${n.type}`}
          >
            <View style={markerStyles.nuclearDot} />
          </PointAnnotation>
        ))}

        {earthquakesEnabled && earthquakeMarkers.map((eq) => (
          <PointAnnotation
            key={eq.id}
            id={`earthquake-${eq.id}`}
            coordinate={[eq.lon, eq.lat]}
            title={eq.location}
            snippet={`M${eq.magnitude.toFixed(1)} · depth ${eq.depth.toFixed(0)}km`}
          >
            <View
              style={[
                markerStyles.earthquakeDot,
                {
                  width: markerSize(eq.magnitude),
                  height: markerSize(eq.magnitude),
                  borderRadius: markerSize(eq.magnitude) / 2,
                },
              ]}
            />
          </PointAnnotation>
        ))}
      </MapView>

      {mapFailed && (
        <View style={[styles.mapNotice, { top: insets.top + 8 }]}>
          <Text style={styles.mapNoticeText}>
            Map tiles failed to load. Check internet and try again.
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 16 }]}
        onPress={() => setLayerOpen(true)}
      >
        <Text style={styles.fabText}>Layers</Text>
      </TouchableOpacity>

      <LayerPanel visible={layerOpen} onClose={() => setLayerOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fab: {
    position: 'absolute',
    right: 16,
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 8,
  },
  fabText: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.medium,
  },
  mapNotice: {
    position: 'absolute',
    left: SPACING.base,
    right: SPACING.base,
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
  },
  mapNoticeText: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.xs,
    textAlign: 'center',
  },
});

const markerStyles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  hotspot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.accentOrange,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  hotspotText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  nuclearDot: {
    backgroundColor: '#a855f7',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  earthquakeDot: {
    backgroundColor: COLORS.accentYellow + '66',
    borderWidth: 1,
    borderColor: COLORS.accentYellow,
  },
});

const layerStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  panel: {
    backgroundColor: COLORS.bgSecondary,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingTop: SPACING.base,
    paddingHorizontal: SPACING.base,
    maxHeight: '75%',
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  heading: {
    fontSize: TYPOGRAPHY.lg,
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  groupLabel: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.semibold,
    color: COLORS.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
    gap: SPACING.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  labelWrap: {
    flex: 1,
  },
  label: {
    fontSize: TYPOGRAPHY.base,
    color: COLORS.textPrimary,
  },
  meta: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    marginTop: 1,
  },
  closeBtn: {
    padding: SPACING.base,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  closeTxt: {
    color: COLORS.accentBlue,
    fontSize: TYPOGRAPHY.base,
    fontWeight: TYPOGRAPHY.medium,
  },
});
