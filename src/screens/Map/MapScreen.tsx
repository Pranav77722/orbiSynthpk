/**
 * Map screen powered by MapLibre with a dark basemap, clustered markers,
 * and a draggable layer bottom sheet.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation, useRoute, type CompositeNavigationProp, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
  type BottomSheetHandleProps,
} from '@gorhom/bottom-sheet';
import {
  Camera,
  CircleLayer,
  type CircleLayerStyle,
  FillLayer,
  type FillLayerStyle,
  MapView,
  ShapeSource,
  SymbolLayer,
  type SymbolLayerStyle,
  type CameraRef,
  type OnPressEvent,
  type ShapeSourceRef,
} from '@maplibre/maplibre-react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/theme';
import {
  LAYER_REGISTRY,
  getGroupedLayersForVariant,
  getLayerMinZoom,
  getLayerDefinition,
} from '@/data/layerRegistry';
import { REGION_PRESETS } from '@/data/regionPresets';
import { STRATEGIC_HUBS } from '@/data/strategicHubs';
import {
  useConflictEvents,
  useConflictZonePolygons,
  useCountryInstabilityPolygons,
  useEarthquakes,
  useHotspots,
  useLayerEnabled,
  useMilitaryBases,
  useNuclearFacilities,
} from '@/hooks/useMapLayers';
import { useNewsDigest } from '@/hooks/useNews';
import { useMapStore } from '@/store/mapStore';
import { useSettingsStore } from '@/store/settingsStore';
import { inWindow } from '@/utils/timeUtils';
import type { MapStackParamList, RootStackParamList } from '@/navigation/RootNavigator';
import type { MapLayerId, TimeWindow } from '@/types';

interface RegionEventPayload {
  geometry?: {
    coordinates?: number[];
  };
  properties?: {
    zoomLevel?: number;
  };
}

interface LayerToastState {
  key: number;
  message: string;
  isOn: boolean;
}

interface MarkerPopupState {
  key: number;
  layer: string;
  title: string;
  snippet: string;
  latitude: number;
  longitude: number;
  detailUrl: string;
  detailSource?: string;
  accentColor: string;
}

interface GenericLayerPoint {
  id: string;
  title: string;
  snippet: string;
  lat: number;
  lon: number;
}

function markerSymbolForLayer(layerId: MapLayerId): '▲' | '■' | '●' {
  if (layerId === 'bases' || layerId === 'military-bases' || layerId === 'spaceports') {
    return '▲';
  }
  if (layerId === 'datacenters') {
    return '■';
  }
  return '●';
}

const DARK_BASEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
const SATELLITE_BASEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
const INITIAL_CENTER: [number, number] = [0, 20];
const BRAND_CYAN = '#0FF4C6';
const SHEET_SNAP_POINTS: Array<string | number> = ['38%', '65%'];
const CLUSTER_FILTER = ['has', 'point_count'] as const;
const POINT_FILTER = ['!', ['has', 'point_count']] as const;
const CLUSTER_COUNT_STYLE: SymbolLayerStyle = {
  textField: ['get', 'point_count_abbreviated'] as const,
  textFont: ['Noto Sans Regular'],
  textColor: '#FFFFFF',
  textSize: 12,
  textAllowOverlap: true,
};
const CLUSTER_COUNT_STYLE_DARK: SymbolLayerStyle = {
  textField: ['get', 'point_count_abbreviated'] as const,
  textFont: ['Noto Sans Regular'],
  textColor: '#0C0C12',
  textSize: 12,
  textAllowOverlap: true,
};
const CONFLICT_CLUSTER_STYLE: CircleLayerStyle = {
  circleColor: ['step', ['get', 'point_count'], '#FF6D00', 5, '#FF1744', 10, '#B71C1C'] as const,
  circleRadius: ['step', ['get', 'point_count'], 12, 5, 16, 10, 20] as const,
  circleOpacity: 0.85,
  circleStrokeWidth: 1.2,
  circleStrokeColor: 'rgba(255,255,255,0.2)',
};
const CONFLICT_POINT_STYLE: CircleLayerStyle = {
  circleColor: [
    'step',
    ['coalesce', ['get', 'severity'], 1],
    '#22c55e',
    2, '#facc15',
    3, '#fb923c',
    4, '#ef4444',
  ] as const,
  circleRadius: [
    'step',
    ['coalesce', ['get', 'severity'], 1],
    4,
    2, 6,
    3, 8,
    4, 11,
    5, 14,
  ] as const,
  circleOpacity: 0.9,
  circleStrokeWidth: 1.5,
  circleStrokeColor: '#FFFFFF',
};
const HOTSPOT_CLUSTER_STYLE: CircleLayerStyle = {
  circleColor: ['step', ['get', 'point_count'], '#FFB300', 5, '#FF6D00', 10, '#EF6C00'] as const,
  circleRadius: ['step', ['get', 'point_count'], 12, 5, 16, 10, 20] as const,
  circleOpacity: 0.85,
  circleStrokeWidth: 1.2,
  circleStrokeColor: 'rgba(255,255,255,0.2)',
};
const HOTSPOT_POINT_STYLE: CircleLayerStyle = {
  circleColor: '#FF6D00',
  circleRadius: 5,
  circleOpacity: 0.92,
  circleStrokeWidth: 1.2,
  circleStrokeColor: 'rgba(255,109,0,0.35)',
};
const BASE_CLUSTER_STYLE: CircleLayerStyle = {
  circleColor: ['step', ['get', 'point_count'], '#0288D1', 5, '#1565C0', 10, '#0D47A1'] as const,
  circleRadius: ['step', ['get', 'point_count'], 11, 5, 15, 10, 19] as const,
  circleOpacity: 0.88,
  circleStrokeWidth: 1.2,
  circleStrokeColor: 'rgba(255,255,255,0.2)',
};
const BASE_POINT_STYLE: CircleLayerStyle = {
  circleColor: '#1565C0',
  circleRadius: 5,
  circleOpacity: 0.9,
  circleStrokeWidth: 1.5,
  circleStrokeColor: '#FFFFFF',
};
const BASE_POINT_SYMBOL_STYLE: SymbolLayerStyle = {
  textField: '▲',
  textFont: ['Noto Sans Regular'],
  textSize: 11,
  textColor: '#3B82F6',
  textAllowOverlap: true,
};
const NUCLEAR_CLUSTER_STYLE: CircleLayerStyle = {
  circleColor: ['step', ['get', 'point_count'], '#B2FF59', 5, '#AEEA00', 10, '#76FF03'] as const,
  circleRadius: ['step', ['get', 'point_count'], 11, 5, 15, 10, 19] as const,
  circleOpacity: 0.9,
  circleStrokeWidth: 1.2,
  circleStrokeColor: 'rgba(0,0,0,0.3)',
};
const NUCLEAR_POINT_STYLE: CircleLayerStyle = {
  circleColor: '#FDE047',
  circleRadius: 5,
  circleOpacity: 0.95,
  circleStrokeWidth: 1.5,
  circleStrokeColor: '#FFFFFF',
};
const NUCLEAR_POINT_SYMBOL_STYLE: SymbolLayerStyle = {
  textField: '☢',
  textFont: ['Noto Sans Regular'],
  textSize: 11,
  textColor: '#FDE047',
  textAllowOverlap: true,
};
const EARTHQUAKE_CLUSTER_STYLE: CircleLayerStyle = {
  circleColor: ['step', ['get', 'point_count'], '#A855F7', 5, '#7C3AED', 10, '#5B21B6'] as const,
  circleRadius: ['step', ['get', 'point_count'], 11, 5, 15, 10, 19] as const,
  circleOpacity: 0.88,
  circleStrokeWidth: 1.2,
  circleStrokeColor: 'rgba(255,255,255,0.2)',
};
const EARTHQUAKE_POINT_STYLE: CircleLayerStyle = {
  circleColor: '#9333EA',
  circleRadius: 5,
  circleOpacity: 0.9,
  circleStrokeWidth: 1.5,
  circleStrokeColor: '#FFFFFF',
};
const GENERIC_SYMBOL_STYLE: SymbolLayerStyle = {
  textField: ['coalesce', ['get', 'markerSymbol'], '●'] as const,
  textFont: ['Noto Sans Regular'],
  textSize: 11,
  textColor: ['coalesce', ['get', 'markerColor'], '#94a3b8'] as const,
  textAllowOverlap: true,
};
const GENERIC_CLUSTER_STYLE: CircleLayerStyle = {
  circleColor: ['step', ['get', 'point_count'], '#64748b', 5, '#475569', 10, '#334155'] as const,
  circleRadius: ['step', ['get', 'point_count'], 10, 5, 14, 10, 18] as const,
  circleOpacity: 0.8,
  circleStrokeWidth: 1,
  circleStrokeColor: 'rgba(255,255,255,0.2)',
};
const GENERIC_POINT_STYLE: CircleLayerStyle = {
  circleColor: '#94a3b8',
  circleRadius: 4,
  circleOpacity: 0.8,
  circleStrokeWidth: 1.2,
  circleStrokeColor: '#FFFFFF',
};
const HAPTIC_OPTIONS = {
  enableVibrateFallback: false,
  ignoreAndroidSystemSettings: false,
} as const;
const CONFLICT_ZONES_FILL_STYLE: FillLayerStyle = {
  fillColor: '#ef4444',
  fillOpacity: 0.22,
  fillOutlineColor: '#f87171',
};
const CII_CHOROPLETH_FILL_STYLE: FillLayerStyle = {
  fillColor: [
    'interpolate',
    ['linear'],
    ['get', 'instabilityScore'],
    0, '#052e16',
    20, '#365314',
    40, '#b45309',
    60, '#dc2626',
    80, '#7f1d1d',
    100, '#450a0a',
  ],
  fillOpacity: 0.52,
  fillOutlineColor: 'rgba(255,255,255,0.2)',
};
const PRESET_BAR_VARIANTS = new Set<string>(['full', 'tech', 'finance']);
const SOURCE_REGISTRATION_INTERVAL_MS = 30;
const TIME_WINDOWS: TimeWindow[] = ['1h', '6h', '24h', '48h', '7d', 'all'];
const CORE_SOURCE_IDS = [
  'cii-choropleth-source',
  'conflict-zones-source',
  'conflicts-source',
  'hotspots-source',
  'bases-source',
  'nuclear-source',
  'earthquakes-source',
] as const;

type LegendItem = {
  label: string;
  symbol: 'circle' | 'triangle' | 'square' | 'nuclear';
  color: string;
};

const LEGEND_ITEMS: LegendItem[] = [
  { label: 'High Alert', symbol: 'circle', color: '#ef4444' },
  { label: 'Elevated', symbol: 'circle', color: '#fb923c' },
  { label: 'Monitoring', symbol: 'circle', color: '#facc15' },
  { label: 'Base', symbol: 'triangle', color: '#3b82f6' },
  { label: 'Nuclear', symbol: 'nuclear', color: '#fde047' },
  { label: 'Datacenter', symbol: 'square', color: '#a855f7' },
  { label: 'Aircraft', symbol: 'circle', color: '#9333ea' },
];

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

function toTimestampMs(value: string | number | undefined): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toVisibility(enabled: boolean): 'visible' | 'none' {
  return enabled ? 'visible' : 'none';
}

function normalizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    return '';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function buildFallbackDetailsUrl(layerLabel: string, title: string, snippet: string): string {
  const query = `${layerLabel} ${title} ${snippet}`.trim();
  if (!query) {
    return '';
  }
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

type MapMainNavigation = CompositeNavigationProp<
  NativeStackNavigationProp<MapStackParamList, 'MapMain'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function LayerSheetHandle(_props: BottomSheetHandleProps) {
  return (
    <View style={handleStyles.container}>
      <View style={handleStyles.pill} />
      <Text style={handleStyles.hint}>Drag to expand</Text>
    </View>
  );
}

function ActiveLayersBadge({ count }: { count: number }) {
  if (count <= 0) {
    return null;
  }
  return (
    <View style={badgeStyles.badge}>
      <Text style={badgeStyles.text}>{count} active</Text>
    </View>
  );
}

const areTimeWindowOverlayPropsEqual = (
  prev: {
    top: number;
    timeWindow: TimeWindow;
    onSelectTimeWindow: (window: TimeWindow) => void;
  },
  next: {
    top: number;
    timeWindow: TimeWindow;
    onSelectTimeWindow: (window: TimeWindow) => void;
  },
) =>
  prev.top === next.top
  && prev.timeWindow === next.timeWindow
  && prev.onSelectTimeWindow === next.onSelectTimeWindow;

const TimeWindowOverlay = React.memo(({
  top,
  timeWindow,
  onSelectTimeWindow,
}: {
  top: number;
  timeWindow: TimeWindow;
  onSelectTimeWindow: (window: TimeWindow) => void;
}) => (
  <View style={[styles.timeWindowBar, { top }]}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.timeWindowContent}
    >
      {TIME_WINDOWS.map((window) => {
        const active = window === timeWindow;
        return (
          <TouchableOpacity
            key={window}
            onPress={() => onSelectTimeWindow(window)}
            style={[styles.timeWindowChip, active && styles.timeWindowChipActive]}
            activeOpacity={0.82}
          >
            <Text style={[styles.timeWindowChipText, active && styles.timeWindowChipTextActive]}>
              {window.toUpperCase()}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
), areTimeWindowOverlayPropsEqual);

const areRegionPresetPropsEqual = (
  prev: {
    bottom: number;
    showRegionPresets: boolean;
    onMoveToPreset: (presetId: string) => void;
  },
  next: {
    bottom: number;
    showRegionPresets: boolean;
    onMoveToPreset: (presetId: string) => void;
  },
) =>
  prev.bottom === next.bottom
  && prev.showRegionPresets === next.showRegionPresets
  && prev.onMoveToPreset === next.onMoveToPreset;

const RegionPresetsOverlay = React.memo(({
  bottom,
  showRegionPresets,
  onMoveToPreset,
}: {
  bottom: number;
  showRegionPresets: boolean;
  onMoveToPreset: (presetId: string) => void;
}) => {
  if (!showRegionPresets) {
    return null;
  }
  return (
    <View style={[styles.presetsBar, { bottom }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetsContent}>
        {REGION_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset.id}
            style={styles.presetChip}
            onPress={() => onMoveToPreset(preset.id)}
            activeOpacity={0.8}
          >
            <Text style={styles.presetChipText}>{preset.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}, areRegionPresetPropsEqual);

const areLegendOverlayPropsEqual = (
  prev: {
    bottom: number;
    compact: boolean;
  },
  next: {
    bottom: number;
    compact: boolean;
  },
) =>
  prev.bottom === next.bottom
  && prev.compact === next.compact;

const LegendOverlay = React.memo(({
  bottom,
  compact,
}: {
  bottom: number;
  compact: boolean;
}) => (
  <View style={[styles.legendBar, compact ? styles.legendBarCompact : styles.legendBarStandard, { bottom }]}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.legendContent}>
      {LEGEND_ITEMS.map((item) => (
        <View key={item.label} style={styles.legendChip}>
          {item.symbol === 'circle' ? (
            <View style={[styles.legendCircle, { backgroundColor: item.color, borderColor: '#FFFFFF' }]} />
          ) : null}
          {item.symbol === 'square' ? (
            <View style={[styles.legendSquare, { backgroundColor: item.color, borderColor: '#FFFFFF' }]} />
          ) : null}
          {item.symbol === 'triangle' ? (
            <View style={[styles.legendTriangle, { borderBottomColor: item.color }]} />
          ) : null}
          {item.symbol === 'nuclear' ? (
            <Text style={[styles.legendNuclear, { color: item.color }]}>☢</Text>
          ) : null}
          <Text style={styles.legendLabel}>{item.label}</Text>
        </View>
      ))}
    </ScrollView>
  </View>
), areLegendOverlayPropsEqual);

const areLayersFabPropsEqual = (
  prev: {
    bottom: number;
    onPress: () => void;
  },
  next: {
    bottom: number;
    onPress: () => void;
  },
) =>
  prev.bottom === next.bottom
  && prev.onPress === next.onPress;

const LayersFabOverlay = React.memo(({
  bottom,
  onPress,
}: {
  bottom: number;
  onPress: () => void;
}) => (
  <TouchableOpacity style={[styles.fab, { bottom }]} onPress={onPress}>
    <Text style={styles.fabText}>Layers</Text>
  </TouchableOpacity>
), areLayersFabPropsEqual);

function UtcClockOverlay({ top }: { top: number }) {
  const [utcNow, setUtcNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setUtcNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <View style={[styles.utcClock, { top }]}>
      <Text style={styles.utcClockText}>{utcNow.toISOString().replace('T', ' ').slice(0, 19)} UTC</Text>
    </View>
  );
}

function LayerToast({ toast, bottom }: { toast: LayerToastState; bottom: number }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    opacity.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(1200),
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [opacity, toast.key]);

  return (
    <Animated.View pointerEvents="none" style={[toastStyles.chip, { opacity, bottom }]}>
      <View style={[toastStyles.dot, toast.isOn ? toastStyles.dotOn : toastStyles.dotOff]} />
      <Text style={toastStyles.text}>
        {toast.isOn ? '▲' : '▼'} {toast.message}
      </Text>
    </Animated.View>
  );
}

function MarkerDetailPopup({
  marker,
  bottom,
  onClose,
  onViewDetails,
}: {
  marker: MarkerPopupState;
  bottom: number;
  onClose: () => void;
  onViewDetails: () => void;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(14);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 180,
        mass: 0.9,
        useNativeDriver: true,
      }),
    ]).start();
  }, [marker.key, opacity, translateY]);

  return (
    <Animated.View
      style={[
        markerPopupStyles.container,
        {
          bottom,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={markerPopupStyles.header}>
        <View style={markerPopupStyles.headerLeft}>
          <View style={[markerPopupStyles.dot, { backgroundColor: marker.accentColor }]} />
          <Text style={markerPopupStyles.layerText}>{marker.layer}</Text>
        </View>
        <TouchableOpacity onPress={onClose} style={markerPopupStyles.closeBtn} activeOpacity={0.8}>
          <Text style={markerPopupStyles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>
      <Text style={markerPopupStyles.title} numberOfLines={2}>{marker.title}</Text>
      {!!marker.snippet && (
        <Text style={markerPopupStyles.snippet} numberOfLines={3}>{marker.snippet}</Text>
      )}
      <Text style={markerPopupStyles.coordText}>
        {marker.latitude.toFixed(2)}, {marker.longitude.toFixed(2)}
      </Text>
      <TouchableOpacity style={markerPopupStyles.ctaBtn} onPress={onViewDetails} activeOpacity={0.85}>
        <Text style={markerPopupStyles.ctaText}>View Details</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function LayerPanel({
  visible,
  onClose,
  onToggleLayer,
}: {
  visible: boolean;
  onClose: () => void;
  onToggleLayer: (layerId: MapLayerId) => void;
}) {
  const mapLayers = useSettingsStore((s) => s.mapLayers);
  const variant = useSettingsStore((s) => s.variant);
  const [search, setSearch] = useState('');
  const grouped = useMemo(() => getGroupedLayersForVariant(variant), [variant]);
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => SHEET_SNAP_POINTS, []);
  const searchNormalized = search.trim().toLowerCase();
  const filteredGrouped = useMemo(
    () => grouped
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          item.displayName.toLowerCase().includes(searchNormalized)
          || item.id.toLowerCase().includes(searchNormalized),
        ),
      }))
      .filter((section) => section.items.length > 0),
    [grouped, searchNormalized],
  );

  const activeTotal = useMemo(
    () => grouped.reduce(
      (sum, section) => sum + section.items.filter((item) => Boolean(mapLayers[item.id])).length,
      0,
    ),
    [grouped, mapLayers],
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.35}
        pressBehavior="close"
      />
    ),
    [],
  );

  if (!visible) {
    return null;
  }

  return (
    <BottomSheet
      index={0}
      snapPoints={snapPoints}
      onClose={onClose}
      enablePanDownToClose
      enableDynamicSizing={false}
      bottomInset={insets.bottom}
      backdropComponent={renderBackdrop}
      handleComponent={LayerSheetHandle}
      backgroundStyle={layerStyles.background}
    >
      <View style={layerStyles.header}>
        <Text style={layerStyles.title}>Map Layers</Text>
        <View style={layerStyles.headerRight}>
          <ActiveLayersBadge count={activeTotal} />
          <TouchableOpacity onPress={onClose} style={layerStyles.closeBtn}>
            <Text style={layerStyles.closeTxt}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={layerStyles.searchWrap}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search layers..."
            placeholderTextColor="#50506A"
            style={layerStyles.searchInput}
          />
        </View>
        {filteredGrouped.map(({ group, label, items }) => {
          const activeCount = items.filter((item) => Boolean(mapLayers[item.id])).length;
          return (
            <View key={group}>
              <View style={layerStyles.groupRow}>
                <View style={layerStyles.groupLine} />
                <Text style={layerStyles.groupName}>{label}</Text>
                <Text style={layerStyles.groupCount}>{activeCount}/{items.length}</Text>
              </View>

              {items.map((item) => {
                const isActive = Boolean(mapLayers[item.id]);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[layerStyles.row, isActive && layerStyles.rowActive]}
                    onPress={() => onToggleLayer(item.id)}
                    activeOpacity={0.72}
                  >
                    <View style={[layerStyles.dot, { backgroundColor: item.color }]} />
                    <View style={layerStyles.labelWrap}>
                      <Text style={layerStyles.label}>{item.icon}  {item.displayName}</Text>
                      <Text style={layerStyles.meta}>
                        {item.dataSource === 'dynamic' ? '⚡ Live' : '📁 Static'}
                        {`  ·  Zoom ≥ ${getLayerMinZoom(item)}`}
                      </Text>
                    </View>
                    <Switch
                      value={isActive}
                      onValueChange={() => onToggleLayer(item.id)}
                      trackColor={{
                        false: '#1E1E2E',
                        true: 'rgba(15,244,198,0.35)',
                      }}
                      thumbColor={isActive ? BRAND_CYAN : '#3D3D55'}
                      ios_backgroundColor="#1E1E2E"
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })}
        {filteredGrouped.length === 0 ? (
          <Text style={layerStyles.emptySearchText}>No matching layers.</Text>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const MemoizedLayerPanel = React.memo(
  LayerPanel,
  (prev, next) =>
    prev.visible === next.visible
    && prev.onClose === next.onClose
    && prev.onToggleLayer === next.onToggleLayer,
);

export default function MapScreen() {
  const navigation = useNavigation<MapMainNavigation>();
  const route = useRoute<RouteProp<MapStackParamList, 'MapMain'>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [styleLoaded, setStyleLoaded] = useState(false);
  const [layerOpen, setLayerOpen] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [layerToast, setLayerToast] = useState<LayerToastState | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MarkerPopupState | null>(null);
  const [registeredSources, setRegisteredSources] = useState<Set<string>>(new Set());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const variant = useSettingsStore((s) => s.variant);
  const enableSatelliteMap = useSettingsStore((s) => s.enableSatelliteMap);
  const mapLayers = useSettingsStore((s) => s.mapLayers);
  const timeWindow = useMapStore((s) => s.timeWindow);
  const setTimeWindow = useMapStore((s) => s.setTimeWindow);
  const is3DMode = useMapStore((s) => s.is3DMode);
  const set3DMode = useMapStore((s) => s.set3DMode);

  const setCameraInStore = useMapStore((s) => s.setCamera);

  const conflictsEnabled = useLayerEnabled('conflicts');
  const ciiChoroplethEnabled = useLayerEnabled('ciiChoropleth');
  const hotspotsEnabled = useLayerEnabled('hotspots');
  const basesEnabled = useLayerEnabled('bases');
  const nuclearEnabled = useLayerEnabled('nuclear');
  const earthquakesEnabled = useLayerEnabled('natural');

  const { data: conflicts } = useConflictEvents(true);
  const { data: instabilityPolygons } = useCountryInstabilityPolygons();
  const { data: conflictZonePolygons } = useConflictZonePolygons();
  const { data: hotspots } = useHotspots();
  const { data: bases } = useMilitaryBases();
  const { data: nuclear } = useNuclearFacilities();
  const { data: earthquakes } = useEarthquakes();
  const { data: newsDigest } = useNewsDigest();

  const cameraRef = useRef<CameraRef>(null);
  const conflictSourceRef = useRef<ShapeSourceRef>(null);
  const hotspotSourceRef = useRef<ShapeSourceRef>(null);
  const baseSourceRef = useRef<ShapeSourceRef>(null);
  const nuclearSourceRef = useRef<ShapeSourceRef>(null);
  const earthquakeSourceRef = useRef<ShapeSourceRef>(null);
  const genericSourceRefs = useRef<Record<string, ShapeSourceRef | null>>({});
  const cameraDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showLayerToast = useCallback((message: string, isOn: boolean) => {
    setLayerToast({ key: Date.now(), message, isOn });
  }, []);

  const showRegionPresets = PRESET_BAR_VARIANTS.has(String(variant));
  const isCompactWidth = width < 390;
  const showBottomOverlays = !layerOpen;
  const tabBarClearance = insets.bottom + 8;
  const legendBottom = tabBarClearance;
  const presetsBottom = legendBottom + (showRegionPresets ? 46 : 0);
  const layersFabBottom = (showRegionPresets ? presetsBottom : legendBottom) + 62;
  const markerPopupBottom = (showRegionPresets ? presetsBottom : legendBottom) + 58;

  const genericRenderableLayers = useMemo(
    () => LAYER_REGISTRY
      .filter((layer) =>
        layer.variants.includes(variant)
        && !['conflicts', 'hotspots', 'bases', 'nuclear', 'natural'].includes(layer.id),
      ),
    [variant],
  );

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const rawLat = route.params?.focusLat;
    const rawLon = route.params?.focusLon;
    const zoom = route.params?.focusZoom ?? 5.4;
    if (
      typeof rawLat !== 'number'
      || typeof rawLon !== 'number'
      || !Number.isFinite(rawLat)
      || !Number.isFinite(rawLon)
      || rawLat > 90
      || rawLat < -90
      || rawLon > 180
      || rawLon < -180
      || !cameraRef.current
    ) {
      return;
    }
    const lat = rawLat;
    const lon = rawLon;
    cameraRef.current.setCamera({
      centerCoordinate: [lon, lat],
      zoomLevel: zoom,
      pitch: is3DMode ? 45 : 0,
      heading: is3DMode ? 20 : 0,
      animationDuration: 450,
      animationMode: 'easeTo',
    });
    setCameraInStore(lat, lon, zoom);
  }, [
    is3DMode,
    route.params?.focusLat,
    route.params?.focusLon,
    route.params?.focusZoom,
    setCameraInStore,
  ]);

  useEffect(() => {
    const state = useSettingsStore.getState();
    if (!state.mapLayers.conflicts) {
      state.setMapLayer('conflicts', true);
    }
    if (getLayerDefinition('ciiChoropleth').variants.includes(variant) && !state.mapLayers.ciiChoropleth) {
      state.setMapLayer('ciiChoropleth', true);
    }
  }, [variant]);

  const handleToggleLayer = useCallback((layerId: MapLayerId) => {
    ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
    const currentState = useSettingsStore.getState();
    const currentlyEnabled = Boolean(currentState.mapLayers[layerId]);
    const nextEnabled = !currentlyEnabled;
    currentState.setMapLayer(layerId, nextEnabled);
    showLayerToast(getLayerDefinition(layerId).displayName, nextEnabled);
  }, [showLayerToast]);

  const handleCloseLayerPanel = useCallback(() => {
    setLayerOpen(false);
  }, []);

  const handleCloseMarkerPopup = useCallback(() => {
    setSelectedMarker(null);
  }, []);

  const handleOpenMarkerDetails = useCallback(async () => {
    if (!selectedMarker?.detailUrl) {
      Alert.alert('Details Unavailable', 'Detailed article link is not available for this marker.');
      return;
    }
    const normalized = normalizeExternalUrl(selectedMarker.detailUrl);
    if (!normalized) {
      Alert.alert('Missing Link', 'No valid details link is available for this marker.');
      return;
    }
    try {
      navigation.navigate('NewsDetail', {
        link: normalized,
        title: selectedMarker.title,
        source: selectedMarker.detailSource ?? selectedMarker.layer,
      });
    } catch (error) {
      console.error('[MapScreen] failed opening marker details screen:', error);
      Alert.alert('Unable to Open Details', 'Please try again.');
    }
  }, [navigation, selectedMarker]);

  const handleClusterPress = useCallback(
    async (
      sourceRef: { current: ShapeSourceRef | null },
      event: OnPressEvent,
    ) => {
      const feature = event.features[0];
      if (!feature) {
        return;
      }
      const properties = (feature.properties ?? {}) as Record<string, unknown>;
      const isCluster = properties.cluster === true && typeof properties.cluster_id === 'number';
      if (!isCluster || !sourceRef.current || !cameraRef.current) {
        return;
      }
      try {
        const expansionZoom = await sourceRef.current.getClusterExpansionZoom(feature);
        cameraRef.current.setCamera({
          centerCoordinate: [event.coordinates.longitude, event.coordinates.latitude],
          zoomLevel: Math.max(expansionZoom, 3),
          animationDuration: 450,
          animationMode: 'easeTo',
        });
      } catch (error) {
        console.error('[MapScreen] cluster expansion failed:', error);
      }
    },
    [],
  );

  const handleSourcePress = useCallback(
    async (
      sourceRef: { current: ShapeSourceRef | null },
      event: OnPressEvent,
      layerLabel: string,
      accentColor: string,
    ) => {
      const feature = event.features[0];
      if (!feature) {
        return;
      }
      const properties = (feature.properties ?? {}) as Record<string, unknown>;
      const isCluster = properties.cluster === true && typeof properties.cluster_id === 'number';
      if (isCluster) {
        await handleClusterPress(sourceRef, event);
        return;
      }

      const title = typeof properties.title === 'string' && properties.title.trim().length > 0
        ? properties.title
        : 'Map Signal';
      const snippet = typeof properties.snippet === 'string' ? properties.snippet : '';
      const featureLink =
        (typeof properties.url === 'string' && properties.url)
        || (typeof properties.link === 'string' && properties.link)
        || (typeof properties.sourceUrl === 'string' && properties.sourceUrl)
        || '';
      const detailSource = typeof properties.source === 'string' ? properties.source : undefined;
      const detailUrl = featureLink || buildFallbackDetailsUrl(layerLabel, title, snippet);
      setSelectedMarker({
        key: Date.now(),
        layer: layerLabel,
        title,
        snippet,
        latitude: event.coordinates.latitude,
        longitude: event.coordinates.longitude,
        detailUrl,
        detailSource,
        accentColor,
      });
      ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
    },
    [handleClusterPress],
  );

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
    if (cameraDebounceRef.current) {
      clearTimeout(cameraDebounceRef.current);
    }
    cameraDebounceRef.current = setTimeout(() => {
      setCameraInStore(lat, lon, typeof zoom === 'number' && Number.isFinite(zoom) ? zoom : 2);
    }, 320);
  }, [setCameraInStore]);

  useEffect(() => () => {
    if (cameraDebounceRef.current) {
      clearTimeout(cameraDebounceRef.current);
    }
  }, []);

  const conflictMarkers = useMemo(
    () =>
      (conflicts ?? [])
        .filter((item) => isValidCoordinate(item.lat, item.lon))
        .filter((item) => {
          const timestamp = toTimestampMs(item.date);
          return timestamp == null || inWindow(timestamp, timeWindow, nowMs);
        }),
    [conflicts, nowMs, timeWindow],
  );
  const hotspotMarkers = useMemo(
    () =>
      (hotspots ?? [])
        .filter((item) => isValidCoordinate(item.lat, item.lon))
        .filter((item) => {
          const timestamp = toTimestampMs(item.timestamp);
          return timestamp == null || inWindow(timestamp, timeWindow, nowMs);
        }),
    [hotspots, nowMs, timeWindow],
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
    () =>
      (earthquakes ?? [])
        .filter((item) => isValidCoordinate(item.lat, item.lon))
        .filter((item) => {
          const timestamp = toTimestampMs(item.date);
          return timestamp == null || inWindow(timestamp, timeWindow, nowMs);
        }),
    [earthquakes, nowMs, timeWindow],
  );

  const newsMarkers = useMemo(
    () =>
      (newsDigest?.items ?? [])
        .filter((item) => isValidCoordinate(item.lat, item.lon))
        .filter((item) => {
          const timestamp = toTimestampMs(item.timestamp ?? item.publishedAt ?? item.pubDate);
          return timestamp == null || inWindow(timestamp, timeWindow, nowMs);
        })
        .slice(0, 350),
    [newsDigest?.items, nowMs, timeWindow],
  );

  const conflictFeatureCollection = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: conflictMarkers.map((item) => ({
        type: 'Feature' as const,
        id: `conflict-${item.id}`,
        properties: {
          title: item.eventType,
          snippet: item.description,
          severity: item.severity,
          severityLevel: item.severityLevel,
          fatalities: item.fatalities,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.lon, item.lat] as [number, number],
        },
      })),
    }),
    [conflictMarkers],
  );

  const hotspotFeatureCollection = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: hotspotMarkers.map((item) => ({
        type: 'Feature' as const,
        id: `hotspot-${item.id}`,
        properties: {
          title: item.name,
          snippet: item.description ?? item.subtext ?? '',
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.lon, item.lat] as [number, number],
        },
      })),
    }),
    [hotspotMarkers],
  );

  const baseFeatureCollection = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: baseMarkers.map((item) => ({
        type: 'Feature' as const,
        id: `base-${item.id}`,
        properties: {
          title: item.name,
          snippet: item.country,
          markerSymbol: '▲',
          markerColor: '#3b82f6',
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.lon, item.lat] as [number, number],
        },
      })),
    }),
    [baseMarkers],
  );

  const nuclearFeatureCollection = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: nuclearMarkers.map((item) => ({
        type: 'Feature' as const,
        id: `nuclear-${item.id}`,
        properties: {
          title: item.name,
          snippet: `${item.country} · ${item.type}`,
          markerSymbol: '☢',
          markerColor: '#fde047',
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.lon, item.lat] as [number, number],
        },
      })),
    }),
    [nuclearMarkers],
  );

  const earthquakeFeatureCollection = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: earthquakeMarkers.map((item) => ({
        type: 'Feature' as const,
        id: `earthquake-${item.id}`,
        properties: {
          title: item.location,
          snippet: `M${item.magnitude.toFixed(1)} · depth ${item.depth.toFixed(0)}km`,
          magnitude: item.magnitude,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [item.lon, item.lat] as [number, number],
        },
      })),
    }),
    [earthquakeMarkers],
  );

  const genericLayerCollections = useMemo(() => {
    const basePoints: GenericLayerPoint[] = STRATEGIC_HUBS.map((hub) => ({
      id: hub.id,
      title: hub.name,
      snippet: hub.countryCode,
      lat: hub.lat,
      lon: hub.lon,
    }));

    const collections: Record<string, { type: 'FeatureCollection'; features: Array<{
      type: 'Feature';
      id: string;
      properties: {
        title: string;
        snippet: string;
        source?: string;
        link?: string;
      };
      geometry: { type: 'Point'; coordinates: [number, number] };
    }> }> = {};

    for (const layer of LAYER_REGISTRY) {
      if (['conflicts', 'hotspots', 'bases', 'nuclear', 'natural'].includes(layer.id)) {
        continue;
      }
      const features = layer.id === 'news'
        ? newsMarkers.map((item, index) => ({
          type: 'Feature' as const,
          id: item.id ?? `news-marker-${index}`,
          properties: {
            title: item.title,
            snippet: `${item.source}${item.locationName ? ` · ${item.locationName}` : ''}`,
            source: item.source,
            link: item.link,
            markerSymbol: '●',
            markerColor: layer.color,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [item.lon!, item.lat!] as [number, number],
          },
        }))
        : basePoints.map((point) => ({
          type: 'Feature' as const,
          id: `${layer.id}-${point.id}`,
          properties: {
            title: `${layer.displayName} · ${point.title}`,
            snippet: point.snippet,
            markerSymbol: markerSymbolForLayer(layer.id),
            markerColor: layer.id === 'flights' ? '#9333ea' : layer.color,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [point.lon, point.lat] as [number, number],
          },
        }));
      collections[layer.id] = {
        type: 'FeatureCollection' as const,
        features,
      };
    }

    return collections;
  }, [newsMarkers]);

  const moveToPreset = useCallback((presetId: string) => {
    const preset = REGION_PRESETS.find((item) => item.id === presetId);
    if (!preset || !cameraRef.current) {
      return;
    }
    cameraRef.current.setCamera({
      centerCoordinate: [preset.centerLng, preset.centerLat],
      zoomLevel: preset.zoom,
      pitch: is3DMode ? 45 : 0,
      heading: is3DMode ? 20 : 0,
      animationDuration: 500,
      animationMode: 'flyTo',
    });
  }, [is3DMode]);

  const handleSelectTimeWindow = useCallback((window: TimeWindow) => {
    ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
    setTimeWindow(window);
  }, [setTimeWindow]);

  const handleToggleDimensionMode = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
    const next = !is3DMode;
    set3DMode(next);
    const camera = useMapStore.getState().camera;
    cameraRef.current?.setCamera({
      centerCoordinate: [camera.longitude, camera.latitude],
      zoomLevel: camera.zoom,
      pitch: next ? 45 : 0,
      heading: next ? 20 : 0,
      animationDuration: 350,
      animationMode: 'easeTo',
    });
  }, [is3DMode, set3DMode]);

  useEffect(() => {
    if (!styleLoaded) {
      setRegisteredSources(new Set());
      return;
    }

    let cancelled = false;
    const orderedSourceIds = [
      ...CORE_SOURCE_IDS,
      ...genericRenderableLayers.map((layer) => `${layer.id}-source`),
    ];
    setRegisteredSources(new Set());

    let index = 0;
    const registerNext = () => {
      if (cancelled || index >= orderedSourceIds.length) {
        return;
      }
      const nextId = orderedSourceIds[index];
      if (!nextId) {
        return;
      }
      setRegisteredSources((prev) => {
        const next = new Set(prev);
        next.add(nextId);
        return next;
      });
      index += 1;
      setTimeout(registerNext, SOURCE_REGISTRATION_INTERVAL_MS);
    };
    registerNext();

    return () => {
      cancelled = true;
    };
  }, [genericRenderableLayers, styleLoaded]);

  return (
    <View style={styles.root}>
      <MapView
        style={StyleSheet.absoluteFillObject}
        key="orbisynth-map-view"
        mapStyle={enableSatelliteMap ? SATELLITE_BASEMAP_STYLE_URL : DARK_BASEMAP_STYLE_URL}
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled
        compassViewPosition={3}
        compassViewMargins={{ x: 16, y: layersFabBottom + 72 }}
        onRegionDidChange={onRegionDidChange}
        regionDidChangeDebounceTime={250}
        onDidFinishLoadingMap={() => {
          setMapFailed(false);
          setStyleLoaded(true);
        }}
        onDidFinishLoadingStyle={() => {
          setStyleLoaded(true);
          setMapFailed(false);
        }}
        onDidFailLoadingMap={() => setMapFailed(true)}
      >
        <Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: INITIAL_CENTER,
            zoomLevel: 2.2,
            pitch: is3DMode ? 45 : 0,
            heading: is3DMode ? 20 : 0,
          }}
        />

        {styleLoaded && instabilityPolygons && registeredSources.has('cii-choropleth-source') && (
          <ShapeSource
            id="cii-choropleth-source"
            shape={instabilityPolygons}
            maxZoomLevel={16}
          >
            <FillLayer
              id="cii-choropleth-fill"
              style={{
                ...CII_CHOROPLETH_FILL_STYLE,
                visibility: toVisibility(ciiChoroplethEnabled || conflictsEnabled),
              }}
              minZoomLevel={0}
              maxZoomLevel={14}
            />
          </ShapeSource>
        )}

        {styleLoaded && conflictZonePolygons && registeredSources.has('conflict-zones-source') && (
          <ShapeSource
            id="conflict-zones-source"
            shape={conflictZonePolygons}
            maxZoomLevel={16}
          >
            <FillLayer
              id="conflict-zones-fill"
              style={{ ...CONFLICT_ZONES_FILL_STYLE, visibility: toVisibility(conflictsEnabled) }}
              minZoomLevel={0}
              maxZoomLevel={14}
            />
          </ShapeSource>
        )}

        {styleLoaded && registeredSources.has('conflicts-source') && (
          <ShapeSource
            ref={conflictSourceRef}
            id="conflicts-source"
            shape={conflictFeatureCollection}
            maxZoomLevel={16}
            cluster
            clusterRadius={40}
            clusterMaxZoomLevel={12}
            onPress={(event) => {
              void handleSourcePress(conflictSourceRef, event, 'Conflict', '#ef4444');
            }}
          >
            <CircleLayer
              id="conflicts-clusters"
              filter={CLUSTER_FILTER}
              style={{ ...CONFLICT_CLUSTER_STYLE, visibility: toVisibility(conflictsEnabled) }}
            />
            <SymbolLayer
              id="conflicts-cluster-count"
              filter={CLUSTER_FILTER}
              style={{ ...CLUSTER_COUNT_STYLE, visibility: toVisibility(conflictsEnabled) }}
            />
            <CircleLayer
              id="conflicts-points"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...CONFLICT_POINT_STYLE, visibility: toVisibility(conflictsEnabled) }}
            />
          </ShapeSource>
        )}

        {styleLoaded && registeredSources.has('hotspots-source') && (
          <ShapeSource
            ref={hotspotSourceRef}
            id="hotspots-source"
            shape={hotspotFeatureCollection}
            maxZoomLevel={16}
            cluster
            clusterRadius={40}
            clusterMaxZoomLevel={12}
            onPress={(event) => {
              void handleSourcePress(hotspotSourceRef, event, 'Hotspot', '#fb923c');
            }}
          >
            <CircleLayer
              id="hotspots-clusters"
              filter={CLUSTER_FILTER}
              style={{ ...HOTSPOT_CLUSTER_STYLE, visibility: toVisibility(hotspotsEnabled) }}
            />
            <SymbolLayer
              id="hotspots-cluster-count"
              filter={CLUSTER_FILTER}
              style={{ ...CLUSTER_COUNT_STYLE, visibility: toVisibility(hotspotsEnabled) }}
            />
            <CircleLayer
              id="hotspots-points"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...HOTSPOT_POINT_STYLE, visibility: toVisibility(hotspotsEnabled) }}
            />
          </ShapeSource>
        )}

        {styleLoaded && registeredSources.has('bases-source') && (
          <ShapeSource
            ref={baseSourceRef}
            id="bases-source"
            shape={baseFeatureCollection}
            maxZoomLevel={16}
            cluster
            clusterRadius={40}
            clusterMaxZoomLevel={12}
            onPress={(event) => {
              void handleSourcePress(baseSourceRef, event, 'Military Base', '#3b82f6');
            }}
          >
            <CircleLayer
              id="bases-clusters"
              filter={CLUSTER_FILTER}
              style={{ ...BASE_CLUSTER_STYLE, visibility: toVisibility(basesEnabled) }}
            />
            <SymbolLayer
              id="bases-cluster-count"
              filter={CLUSTER_FILTER}
              style={{ ...CLUSTER_COUNT_STYLE, visibility: toVisibility(basesEnabled) }}
            />
            <SymbolLayer
              id="bases-points-symbol"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...BASE_POINT_SYMBOL_STYLE, visibility: toVisibility(basesEnabled) }}
            />
            <CircleLayer
              id="bases-points"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...BASE_POINT_STYLE, visibility: toVisibility(basesEnabled) }}
            />
          </ShapeSource>
        )}

        {styleLoaded && registeredSources.has('nuclear-source') && (
          <ShapeSource
            ref={nuclearSourceRef}
            id="nuclear-source"
            shape={nuclearFeatureCollection}
            maxZoomLevel={16}
            cluster
            clusterRadius={40}
            clusterMaxZoomLevel={12}
            onPress={(event) => {
              void handleSourcePress(nuclearSourceRef, event, 'Nuclear', '#fde047');
            }}
          >
            <CircleLayer
              id="nuclear-clusters"
              filter={CLUSTER_FILTER}
              style={{ ...NUCLEAR_CLUSTER_STYLE, visibility: toVisibility(nuclearEnabled) }}
            />
            <SymbolLayer
              id="nuclear-cluster-count"
              filter={CLUSTER_FILTER}
              style={{ ...CLUSTER_COUNT_STYLE_DARK, visibility: toVisibility(nuclearEnabled) }}
            />
            <SymbolLayer
              id="nuclear-points-symbol"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...NUCLEAR_POINT_SYMBOL_STYLE, visibility: toVisibility(nuclearEnabled) }}
            />
            <CircleLayer
              id="nuclear-points"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...NUCLEAR_POINT_STYLE, visibility: toVisibility(nuclearEnabled) }}
            />
          </ShapeSource>
        )}

        {styleLoaded && registeredSources.has('earthquakes-source') && (
          <ShapeSource
            ref={earthquakeSourceRef}
            id="earthquakes-source"
            shape={earthquakeFeatureCollection}
            maxZoomLevel={16}
            cluster
            clusterRadius={40}
            clusterMaxZoomLevel={12}
            onPress={(event) => {
              void handleSourcePress(earthquakeSourceRef, event, 'Natural', '#9333ea');
            }}
          >
            <CircleLayer
              id="earthquakes-clusters"
              filter={CLUSTER_FILTER}
              style={{ ...EARTHQUAKE_CLUSTER_STYLE, visibility: toVisibility(earthquakesEnabled) }}
            />
            <SymbolLayer
              id="earthquakes-cluster-count"
              filter={CLUSTER_FILTER}
              style={{ ...CLUSTER_COUNT_STYLE, visibility: toVisibility(earthquakesEnabled) }}
            />
            <CircleLayer
              id="earthquakes-points"
              filter={POINT_FILTER}
              minZoomLevel={0}
              style={{ ...EARTHQUAKE_POINT_STYLE, visibility: toVisibility(earthquakesEnabled) }}
            />
          </ShapeSource>
        )}

        {styleLoaded && genericRenderableLayers.map((layer) => {
          const sourceId = `${layer.id}-source`;
          if (!registeredSources.has(sourceId)) {
            return null;
          }
            const collection = genericLayerCollections[layer.id];
            if (!collection) {
              return null;
            }
            return (
              <ShapeSource
                key={`${layer.id}-source`}
                ref={(ref) => {
                  genericSourceRefs.current[layer.id] = ref;
                }}
                id={sourceId}
                shape={collection}
                maxZoomLevel={16}
                cluster
                clusterRadius={36}
                clusterMaxZoomLevel={12}
                onPress={(event) => {
                  void handleSourcePress(
                    { current: genericSourceRefs.current[layer.id] ?? null },
                    event,
                    layer.displayName,
                    layer.color,
                  );
                }}
              >
                <CircleLayer
                  id={`${layer.id}-clusters`}
                  filter={CLUSTER_FILTER}
                  style={{ ...GENERIC_CLUSTER_STYLE, visibility: toVisibility(Boolean(mapLayers[layer.id])) }}
                />
                <SymbolLayer
                  id={`${layer.id}-cluster-count`}
                  filter={CLUSTER_FILTER}
                  style={{ ...CLUSTER_COUNT_STYLE, visibility: toVisibility(Boolean(mapLayers[layer.id])) }}
                />
                <SymbolLayer
                  id={`${layer.id}-points-symbol`}
                  filter={POINT_FILTER}
                  minZoomLevel={getLayerMinZoom(layer)}
                  style={{
                    ...GENERIC_SYMBOL_STYLE,
                    visibility: toVisibility(Boolean(mapLayers[layer.id])),
                  }}
                />
                <CircleLayer
                  id={`${layer.id}-points`}
                  filter={POINT_FILTER}
                  minZoomLevel={getLayerMinZoom(layer)}
                  style={{
                    ...GENERIC_POINT_STYLE,
                    circleColor: layer.color,
                    circleRadius: layer.id === 'flights' ? 5.5 : layer.id === 'datacenters' ? 5 : 4,
                    visibility: toVisibility(Boolean(mapLayers[layer.id])),
                  }}
                />
              </ShapeSource>
            );
          })}
      </MapView>

      {mapFailed && (
        <View style={[styles.mapNotice, { top: insets.top + 8 }]}>
          <Text style={styles.mapNoticeText}>
            Map tiles failed to load. Check internet and try again.
          </Text>
        </View>
      )}

      {layerToast ? (
        <LayerToast toast={layerToast} bottom={insets.bottom + 84} />
      ) : null}

      {selectedMarker ? (
        <MarkerDetailPopup
          marker={selectedMarker}
          bottom={markerPopupBottom}
          onClose={handleCloseMarkerPopup}
          onViewDetails={handleOpenMarkerDetails}
        />
      ) : null}

      <UtcClockOverlay top={insets.top + 8} />

      <View style={[styles.dimensionToggleWrap, { top: insets.top + 42 }]}>
        <TouchableOpacity
          style={[styles.dimensionToggle, is3DMode && styles.dimensionToggleActive]}
          onPress={handleToggleDimensionMode}
          activeOpacity={0.8}
        >
          <Text style={[styles.dimensionToggleText, is3DMode && styles.dimensionToggleTextActive]}>
            {is3DMode ? '3D' : '2D'}
          </Text>
        </TouchableOpacity>
      </View>

      <TimeWindowOverlay
        top={insets.top + 84}
        timeWindow={timeWindow}
        onSelectTimeWindow={handleSelectTimeWindow}
      />

      {showBottomOverlays ? (
        <RegionPresetsOverlay
          bottom={presetsBottom}
          showRegionPresets={showRegionPresets}
          onMoveToPreset={moveToPreset}
        />
      ) : null}

      {showBottomOverlays ? (
        <LegendOverlay bottom={legendBottom} compact={isCompactWidth} />
      ) : null}

      {showBottomOverlays ? (
        <LayersFabOverlay
          bottom={layersFabBottom}
          onPress={() => setLayerOpen(true)}
        />
      ) : null}

      <MemoizedLayerPanel
        visible={layerOpen}
        onClose={handleCloseLayerPanel}
        onToggleLayer={handleToggleLayer}
      />
    </View>
  );
}

MapScreen.displayName = 'MapScreen';

const styles = StyleSheet.create({
  root: { flex: 1 },
  fab: {
    position: 'absolute',
    right: 16,
    backgroundColor: '#0C0C12',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: '#2A2A3E',
    elevation: 8,
    zIndex: 30,
  },
  fabText: {
    color: '#F0F0F8',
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
  utcClock: {
    position: 'absolute',
    left: 12,
    backgroundColor: '#0C0C12',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    zIndex: 40,
  },
  utcClockText: {
    color: '#E8E8F0',
    fontSize: TYPOGRAPHY.xs,
    fontFamily: 'monospace',
  },
  dimensionToggleWrap: {
    position: 'absolute',
    right: 12,
    zIndex: 40,
  },
  dimensionToggle: {
    backgroundColor: '#0C0C12',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dimensionToggleActive: {
    backgroundColor: 'rgba(15,244,198,0.14)',
    borderColor: 'rgba(15,244,198,0.45)',
  },
  dimensionToggleText: {
    color: '#E8E8F0',
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.semibold,
    fontFamily: 'monospace',
  },
  dimensionToggleTextActive: {
    color: BRAND_CYAN,
  },
  timeWindowBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 35,
  },
  timeWindowContent: {
    gap: 8,
    paddingHorizontal: 2,
  },
  timeWindowChip: {
    backgroundColor: '#0C0C12',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timeWindowChipActive: {
    backgroundColor: 'rgba(15,244,198,0.14)',
    borderColor: 'rgba(15,244,198,0.45)',
  },
  timeWindowChipText: {
    color: '#C8C8D8',
    fontSize: TYPOGRAPHY.xs,
    fontFamily: 'monospace',
  },
  timeWindowChipTextActive: {
    color: BRAND_CYAN,
    fontWeight: TYPOGRAPHY.semibold,
  },
  presetsBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 18,
    backgroundColor: 'rgba(12,12,18,0.92)',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 4,
  },
  presetsContent: {
    gap: 8,
    paddingHorizontal: 6,
  },
  presetChip: {
    backgroundColor: '#0C0C12',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  presetChipText: {
    color: '#E8E8F0',
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.medium,
  },
  legendBar: {
    position: 'absolute',
    left: 12,
    zIndex: 19,
    backgroundColor: 'rgba(12,12,18,0.92)',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 4,
    paddingLeft: 4,
  },
  legendBarStandard: {
    right: 12,
  },
  legendBarCompact: {
    right: 12,
  },
  legendContent: {
    gap: 6,
    paddingHorizontal: 2,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C0C12',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginRight: 6,
  },
  legendCircle: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
    marginRight: 5,
  },
  legendSquare: {
    width: 9,
    height: 9,
    borderWidth: 1.5,
    marginRight: 5,
  },
  legendTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginRight: 5,
  },
  legendNuclear: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.bold,
    marginRight: 5,
  },
  legendLabel: {
    color: '#D8D8E8',
    fontSize: 11,
    fontFamily: 'monospace',
  },
});

const layerStyles = StyleSheet.create({
  background: {
    backgroundColor: '#0C0C12',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderColor: '#2A2A3E',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1A2A',
  },
  title: {
    fontSize: 16,
    fontWeight: TYPOGRAPHY.bold,
    color: '#F0F0F8',
    letterSpacing: -0.3,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    padding: 6,
  },
  closeTxt: {
    fontSize: 16,
    color: '#50506A',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
    gap: 8,
  },
  groupLine: {
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: BRAND_CYAN,
  },
  groupName: {
    flex: 1,
    fontSize: 10,
    fontWeight: TYPOGRAPHY.bold,
    letterSpacing: 1.8,
    color: '#8888AA',
    textTransform: 'uppercase',
  },
  groupCount: {
    fontSize: 10,
    color: '#50506A',
    fontFamily: 'monospace',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: '#141420',
    gap: 12,
  },
  rowActive: {
    backgroundColor: 'rgba(15,244,198,0.03)',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  labelWrap: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: TYPOGRAPHY.medium,
    color: '#E8E8F0',
    letterSpacing: -0.1,
  },
  searchWrap: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  searchInput: {
    backgroundColor: '#11111B',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#E8E8F0',
    fontSize: TYPOGRAPHY.sm,
  },
  emptySearchText: {
    color: '#707092',
    textAlign: 'center',
    fontSize: TYPOGRAPHY.sm,
    paddingVertical: 24,
    fontFamily: 'monospace',
  },
  meta: {
    fontSize: 11,
    color: '#50506A',
    marginTop: 3,
  },
});

const handleStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  pill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3D3D55',
    marginBottom: 4,
  },
  hint: {
    fontSize: 10,
    color: '#50506A',
    letterSpacing: 0.5,
  },
});

const badgeStyles = StyleSheet.create({
  badge: {
    backgroundColor: 'rgba(15,244,198,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(15,244,198,0.35)',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  text: {
    fontSize: 11,
    color: BRAND_CYAN,
    fontWeight: TYPOGRAPHY.semibold,
  },
});

const toastStyles = StyleSheet.create({
  chip: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C0C12',
    borderWidth: 1,
    borderColor: '#2A2A3E',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 6,
    elevation: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotOn: {
    backgroundColor: BRAND_CYAN,
  },
  dotOff: {
    backgroundColor: '#3D3D55',
  },
  text: {
    fontSize: 12,
    color: '#D0D0E0',
    fontWeight: TYPOGRAPHY.medium,
  },
});

const markerPopupStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 38,
    backgroundColor: 'rgba(12,12,18,0.96)',
    borderColor: '#2A2A3E',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  layerText: {
    color: '#A8A8BC',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  closeBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  closeText: {
    color: '#7A7A90',
    fontSize: 12,
    fontWeight: TYPOGRAPHY.bold,
  },
  title: {
    color: '#F0F0F8',
    fontSize: 14,
    fontWeight: TYPOGRAPHY.semibold,
    marginBottom: 4,
  },
  snippet: {
    color: '#C8C8D8',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 6,
  },
  coordText: {
    color: '#8F8FA5',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  ctaBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(15,244,198,0.45)',
    backgroundColor: 'rgba(15,244,198,0.14)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  ctaText: {
    color: BRAND_CYAN,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.semibold,
    fontFamily: 'monospace',
  },
});
