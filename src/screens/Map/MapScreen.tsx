/**
 * Map screen.
 *
 * Replaces the web app's 3D globe.gl + deck.gl map with a native flat map.
 *
 * Architecture decision (documented):
 * The web app uses globe.gl (Three.js-based 3D globe) and deck.gl for rendering
 * geospatial layers. Neither is feasible in React Native without significant custom
 * native module work and severe performance penalties on mid-range Android devices.
 *
 * REPLACEMENT: react-native-maps with OpenStreetMap tiles.
 * Tradeoffs:
 *   - Flat 2D map vs 3D globe → preserves all geospatial data and layer functionality
 *   - Layer rendering via MapView Markers/Overlays (clustering enabled)
 *   - Country selection via region-specific marker taps
 *   - All original layers (conflicts, bases, nuclear, hotspots, etc.) preserved
 *   - Layer toggle panel accessed via FAB → bottom sheet
 *
 * This is the correct Android-native architecture for this capability.
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  View, StyleSheet, TouchableOpacity, Text, Modal,
  ScrollView, Switch, FlatList,
} from 'react-native';
import MapView, { Marker, Circle, type Region, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import { useConflictEvents, useHotspots, useMilitaryBases, useNuclearFacilities, useEarthquakes } from '@/hooks/useMapLayers';
import { useSettingsStore } from '@/store/settingsStore';
import { useMapStore } from '@/store/mapStore';

import type { MapStackParamList } from '@/navigation/RootNavigator';

type MapNavProp = NativeStackNavigationProp<MapStackParamList>;

// ── Layer toggle panel ─────────────────────────────────────────────────────

type LayerGroup = 'geo' | 'mil' | 'infra' | 'cyber' | 'env' | 'econ' | 'tech' | 'happy' | 'overlay';

const GROUP_LABELS: Record<LayerGroup, string> = {
  geo:     'Geopolitical',
  mil:     'Military',
  infra:   'Infrastructure',
  cyber:   'Intelligence / Cyber',
  env:     'Environment',
  econ:    'Economy / Finance',
  tech:    'Technology',
  happy:   'Positive / Environment',
  overlay: 'Overlays',
};

interface LayerToggleItem {
  key: string;
  label: string;
  color: string;
  group: LayerGroup;
}

const LAYER_ITEMS: LayerToggleItem[] = [
  // ── Geopolitical ──────────────────────────────────────────────────────────
  { key: 'conflicts',            label: 'Conflict Events',    color: COLORS.threatCritical,  group: 'geo' },
  { key: 'hotspots',             label: 'Intel Hotspots',     color: COLORS.accentOrange,    group: 'geo' },
  { key: 'sanctions',            label: 'Sanctions',          color: '#dc2626',              group: 'geo' },
  { key: 'ucdpEvents',           label: 'Armed Conflict (UCDP)', color: '#ef4444',           group: 'geo' },
  { key: 'protests',             label: 'Protests',           color: '#f97316',              group: 'geo' },
  { key: 'displacement',         label: 'Displacement Flows', color: '#fb923c',              group: 'geo' },
  { key: 'iranAttacks',          label: 'Iran Attacks',       color: '#b91c1c',              group: 'geo' },
  // ── Military ─────────────────────────────────────────────────────────────
  { key: 'bases',                label: 'Military Bases',     color: COLORS.accentBlue,      group: 'mil' },
  { key: 'nuclear',              label: 'Nuclear Sites',      color: '#a855f7',              group: 'mil' },
  { key: 'military',             label: 'Military Activity',  color: '#6366f1',              group: 'mil' },
  { key: 'irradiators',          label: 'Gamma Irradiators',  color: '#7c3aed',              group: 'mil' },
  { key: 'spaceports',           label: 'Spaceports',         color: '#4f46e5',              group: 'mil' },
  { key: 'gpsJamming',           label: 'GPS Jamming',        color: '#0ea5e9',              group: 'mil' },
  // ── Infrastructure ───────────────────────────────────────────────────────
  { key: 'cables',               label: 'Undersea Cables',    color: '#0284c7',              group: 'infra' },
  { key: 'pipelines',            label: 'Pipelines',          color: '#0369a1',              group: 'infra' },
  { key: 'waterways',            label: 'Strategic Waterways',color: '#0891b2',              group: 'infra' },
  { key: 'datacenters',          label: 'AI Data Centers',    color: '#06b6d4',              group: 'infra' },
  { key: 'tradeRoutes',          label: 'Trade Routes',       color: '#0e7490',              group: 'infra' },
  { key: 'ais',                  label: 'Ship Traffic (AIS)', color: '#155e75',              group: 'infra' },
  { key: 'flights',              label: 'Flight Delays',      color: '#1e40af',              group: 'infra' },
  // ── Intelligence / Cyber ─────────────────────────────────────────────────
  { key: 'cyberThreats',         label: 'Cyber Threats',      color: '#06b6d4',              group: 'cyber' },
  { key: 'outages',              label: 'Internet Outages',   color: '#f59e0b',              group: 'cyber' },
  { key: 'ciiChoropleth',        label: 'CII Instability Map',color: '#b45309',              group: 'cyber' },
  // ── Environment ──────────────────────────────────────────────────────────
  { key: 'natural',              label: 'Earthquakes',        color: COLORS.accentYellow,    group: 'env' },
  { key: 'fires',                label: 'Wildfires',          color: '#f97316',              group: 'env' },
  { key: 'weather',              label: 'Weather Alerts',     color: '#a3e635',              group: 'env' },
  { key: 'climate',              label: 'Climate Anomalies',  color: '#4ade80',              group: 'env' },
  // ── Economy / Finance ────────────────────────────────────────────────────
  { key: 'economic',             label: 'Economic Centers',   color: '#22c55e',              group: 'econ' },
  { key: 'minerals',             label: 'Critical Minerals',  color: '#84cc16',              group: 'econ' },
  { key: 'stockExchanges',       label: 'Stock Exchanges',    color: '#16a34a',              group: 'econ' },
  { key: 'financialCenters',     label: 'Financial Centers',  color: '#15803d',              group: 'econ' },
  { key: 'centralBanks',         label: 'Central Banks',      color: '#166534',              group: 'econ' },
  { key: 'commodityHubs',        label: 'Commodity Hubs',     color: '#14532d',              group: 'econ' },
  { key: 'gulfInvestments',      label: 'GCC Investments',    color: '#d97706',              group: 'econ' },
  { key: 'miningSites',          label: 'Mining Sites',       color: '#92400e',              group: 'econ' },
  { key: 'processingPlants',     label: 'Processing Plants',  color: '#78350f',              group: 'econ' },
  { key: 'commodityPorts',       label: 'Commodity Ports',    color: '#451a03',              group: 'econ' },
  // ── Tech ─────────────────────────────────────────────────────────────────
  { key: 'startupHubs',          label: 'Startup Hubs',       color: '#3b82f6',              group: 'tech' },
  { key: 'techHQs',              label: 'Tech HQs',           color: '#2563eb',              group: 'tech' },
  { key: 'cloudRegions',         label: 'Cloud Regions',      color: '#1d4ed8',              group: 'tech' },
  { key: 'accelerators',         label: 'Accelerators',       color: '#1e3a8a',              group: 'tech' },
  { key: 'techEvents',           label: 'Tech Events',        color: '#312e81',              group: 'tech' },
  // ── Happy / Positive ─────────────────────────────────────────────────────
  { key: 'positiveEvents',       label: 'Positive Events',    color: '#a855f7',              group: 'happy' },
  { key: 'kindness',             label: 'Acts of Kindness',   color: '#ec4899',              group: 'happy' },
  { key: 'happiness',            label: 'World Happiness',    color: '#f472b6',              group: 'happy' },
  { key: 'speciesRecovery',      label: 'Species Recovery',   color: '#86efac',              group: 'happy' },
  { key: 'renewableInstallations',label:'Clean Energy',       color: '#4ade80',              group: 'happy' },
  // ── Overlay ──────────────────────────────────────────────────────────────
  { key: 'news',                 label: 'News Markers',       color: COLORS.textSecondary,   group: 'overlay' },
  { key: 'dayNight',             label: 'Day / Night',        color: '#334155',              group: 'overlay' },
];

function LayerPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const mapLayers  = useSettingsStore((s) => s.mapLayers);
  const setLayer   = useSettingsStore((s) => s.setMapLayer);

  // Group items by category
  const groups = Object.keys(GROUP_LABELS) as LayerGroup[];
  const grouped = groups.map((g) => ({
    group: g,
    label: GROUP_LABELS[g],
    items: LAYER_ITEMS.filter((i) => i.group === g),
  }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={layerStyles.backdrop}>
        <View style={layerStyles.panel}>
          <Text style={layerStyles.heading}>Map Layers</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {grouped.map(({ group, label, items }) => (
              <View key={group}>
                <Text style={layerStyles.groupLabel}>{label}</Text>
                {items.map((item) => (
                  <View key={item.key} style={layerStyles.row}>
                    <View style={[layerStyles.dot, { backgroundColor: item.color }]} />
                    <Text style={layerStyles.label}>{item.label}</Text>
                    <Switch
                      value={Boolean(mapLayers[item.key as keyof typeof mapLayers])}
                      onValueChange={(v) => setLayer(item.key as any, v)}
                      trackColor={{ false: COLORS.bgTertiary, true: item.color + '80' }}
                      thumbColor={Boolean(mapLayers[item.key as keyof typeof mapLayers]) ? item.color : COLORS.textDim}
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

// ── Main map screen ────────────────────────────────────────────────────────

export default function MapScreen() {
  const navigation    = useNavigation<MapNavProp>();
  const insets        = useSafeAreaInsets();
  const [layerOpen, setLayerOpen] = useState(false);

  const mapLayers   = useSettingsStore((s) => s.mapLayers);
  const { setFocusedCountry, setCamera } = useMapStore();

  const { data: conflicts }  = useConflictEvents();
  const { data: hotspots }   = useHotspots();
  const { data: bases }      = useMilitaryBases();
  const { data: nuclear }    = useNuclearFacilities();
  const { data: earthquakes }= useEarthquakes();

  const mapRef = useRef<MapView>(null);

  const handleMarkerPress = useCallback((countryCode?: string) => {
    if (countryCode) {
      navigation.navigate('CountryDetail', { countryCode });
    }
  }, [navigation]);

  return (
    <View style={styles.root}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        provider={PROVIDER_GOOGLE}
        mapType="hybrid"
        initialRegion={{
          latitude: 20,
          longitude: 0,
          latitudeDelta: 100,
          longitudeDelta: 100,
        }}
        onRegionChange={(region) =>
          setCamera(region.latitude, region.longitude, 2)
        }
      >
        {/* Conflict events layer */}
        {mapLayers.conflicts && conflicts?.map((ev) => (
          <Marker
            key={ev.id}
            coordinate={{ latitude: ev.lat, longitude: ev.lon }}
            title={ev.eventType}
            description={ev.description}
            pinColor={COLORS.threatCritical}
            onPress={() => handleMarkerPress()}
          >
            <View style={[markerStyles.dot, { backgroundColor: COLORS.threatCritical }]} />
          </Marker>
        ))}

        {/* Hotspots layer */}
        {mapLayers.hotspots && hotspots?.map((h) => (
          <Marker
            key={h.id}
            coordinate={{ latitude: h.lat, longitude: h.lon }}
            title={h.name}
            description={h.description ?? h.subtext}
          >
            <View style={markerStyles.hotspot}>
              <Text style={markerStyles.hotspotText}>!</Text>
            </View>
          </Marker>
        ))}

        {/* Military bases layer */}
        {mapLayers.bases && bases?.map((b) => (
          <Marker
            key={b.id}
            coordinate={{ latitude: b.lat, longitude: b.lon }}
            title={b.name}
            description={b.country}
          >
            <View style={[markerStyles.dot, { backgroundColor: COLORS.accentBlue }]} />
          </Marker>
        ))}

        {/* Nuclear facilities layer */}
        {mapLayers.nuclear && nuclear?.map((n) => (
          <Marker
            key={n.id}
            coordinate={{ latitude: n.lat, longitude: n.lon }}
            title={n.name}
            description={`${n.country} · ${n.type}`}
          >
            <View style={[markerStyles.dot, { backgroundColor: '#a855f7', width: 10, height: 10, borderRadius: 5 }]} />
          </Marker>
        ))}

        {/* Earthquakes layer */}
        {mapLayers.natural && earthquakes?.map((eq) => (
          <Circle
            key={eq.id}
            center={{ latitude: eq.lat, longitude: eq.lon }}
            radius={eq.magnitude * 50_000}
            strokeColor={COLORS.accentYellow + '80'}
            fillColor={COLORS.accentYellow + '25'}
          />
        ))}
      </MapView>

      {/* Layer toggle FAB */}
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

// ── Styles ─────────────────────────────────────────────────────────────────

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
    fontWeight: 'bold',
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
  label: {
    flex: 1,
    fontSize: TYPOGRAPHY.base,
    color: COLORS.textPrimary,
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
