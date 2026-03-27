/**
 * Feed screen — news feed with category filtering.
 *
 * Replaces the web app's multiple regional panels (LiveNewsPanel, NewsPanel for
 * politics/us/europe/etc.) with a single virtualized feed screen that has
 * swipeable/tappable category tabs.
 *
 * Pattern: bottom tab → FeedStack → FeedScreen
 * Drill-down: FeedScreen → NewsDetail (web link opened in WebView)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, StyleSheet, FlatList, Text, TouchableOpacity,
  RefreshControl, StatusBar, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS, colors, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { NewsCard } from '@/components/cards/NewsCard';
import { useNewsDigest } from '@/hooks/useNews';
import { ApiKeyBanner } from '@/components/ui/ApiKeyBanner';
import { useSettingsStore } from '@/store/settingsStore';
import { useMapStore } from '@/store/mapStore';
import { inWindow, parseTimestamp } from '@/utils/timeUtils';
import { useNewsStore, type FeedViewCategory } from '@/store/newsStore';

import type {
  FeedStackParamList,
  RootStackParamList,
  TabParamList,
} from '@/navigation/RootNavigator';
import type { NewsItem, TimeWindow } from '@/types';

type FeedNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<FeedStackParamList>,
  CompositeNavigationProp<
    BottomTabNavigationProp<TabParamList>,
    NativeStackNavigationProp<RootStackParamList>
  >
>;

// ── Category tabs ──────────────────────────────────────────────────────────

const CATEGORIES: Array<{ key: FeedViewCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'conflict', label: 'Conflict' },
  { key: 'geopolitical', label: 'Geopolitical' },
  { key: 'economic', label: 'Economic' },
  { key: 'technology', label: 'Technology' },
  { key: 'military', label: 'Military' },
  { key: 'energy', label: 'Energy' },
];

const LEGACY_CATEGORY_MAP: Record<string, FeedViewCategory> = {
  all: 'all',
  politics: 'geopolitical',
  us: 'geopolitical',
  europe: 'geopolitical',
  middleeast: 'conflict',
  africa: 'geopolitical',
  latam: 'geopolitical',
  asia: 'geopolitical',
  markets: 'economic',
  tech: 'technology',
  energy: 'energy',
};

const TIME_WINDOWS: TimeWindow[] = ['1h', '6h', '24h', '48h', '7d', 'all'];
const CONFLICT_RE = /\b(conflict|war|battle|strike|attack|offensive|shelling|insurgent|ceasefire|hostage)\b/i;
const ECONOMIC_RE = /\b(economy|market|inflation|gdp|sanction|tariff|trade|currency|bond|yield|rate|stocks?)\b/i;
const TECH_RE = /\b(tech|ai|chip|semiconductor|cyber|cloud|software|startup|datacenter|quantum)\b/i;
const MILITARY_RE = /\b(military|troop|navy|air force|missile|drone|defense|ministry|base|weapon)\b/i;
const ENERGY_RE = /\b(energy|oil|gas|lng|coal|uranium|opec|pipeline|refinery|power grid|electricity)\b/i;

function normalizeFeedCategory(value: string | undefined): FeedViewCategory {
  if (!value) {
    return 'all';
  }
  const normalized = value.trim().toLowerCase();
  if (normalized in LEGACY_CATEGORY_MAP) {
    return LEGACY_CATEGORY_MAP[normalized] ?? 'all';
  }
  if (CATEGORIES.some((item) => item.key === normalized)) {
    return normalized as FeedViewCategory;
  }
  return 'all';
}

function toTimestampMs(item: NewsItem): number | null {
  return parseTimestamp(item.timestamp ?? item.publishedAt ?? item.pubDate);
}

function isInCategory(item: NewsItem, category: FeedViewCategory): boolean {
  if (category === 'all') {
    return true;
  }
  const title = item.title ?? '';
  const location = item.locationName ?? '';
  const corpus = `${title} ${location}`;
  const threatCategory = item.threat?.category;
  switch (category) {
    case 'conflict':
      return threatCategory === 'conflict' || threatCategory === 'terrorism' || CONFLICT_RE.test(corpus);
    case 'geopolitical':
      return threatCategory === 'diplomatic'
        || threatCategory === 'general'
        || threatCategory === 'protest'
        || threatCategory === 'military'
        || CONFLICT_RE.test(corpus);
    case 'economic':
      return threatCategory === 'economic' || ECONOMIC_RE.test(corpus);
    case 'technology':
      return threatCategory === 'tech' || threatCategory === 'cyber' || TECH_RE.test(corpus);
    case 'military':
      return threatCategory === 'military' || MILITARY_RE.test(corpus);
    case 'energy':
      return threatCategory === 'economic' || ENERGY_RE.test(corpus);
    default:
      return true;
  }
}

// ── Feed list ──────────────────────────────────────────────────────────────

export default function FeedScreen() {
  const navigation    = useNavigation<FeedNavProp>();
  const route = useRoute<RouteProp<FeedStackParamList, 'FeedMain'>>();
  const insets        = useSafeAreaInsets();
  const lastRouteCategoryRef = useRef<string | undefined>(undefined);
  const category = useNewsStore((s) => s.viewCategory);
  const setViewCategory = useNewsStore((s) => s.setViewCategory);
  const [refreshing, setRefreshing] = useState(false);
  const showPropagandaRiskBadges = useSettingsStore((s) => s.showPropagandaRiskBadges);
  const timeWindow = useMapStore((s) => s.timeWindow);
  const setMapTimeWindow = useMapStore((s) => s.setTimeWindow);
  const setMapCamera = useMapStore((s) => s.setCamera);

  const { data, isLoading, isError, refetch } = useNewsDigest();

  useEffect(() => {
    const incomingRaw = route.params?.category;
    if (!incomingRaw || incomingRaw === lastRouteCategoryRef.current) {
      return;
    }
    const incomingCategory = normalizeFeedCategory(incomingRaw);
    if (incomingCategory !== category) {
      setViewCategory(incomingCategory);
    }
    lastRouteCategoryRef.current = incomingRaw;
  }, [category, route.params?.category, setViewCategory]);

  const items = useMemo(() => {
    const allItems = data?.items ?? [];
    const now = Date.now();
    return allItems
      .filter((item) => isInCategory(item, category))
      .filter((item) => {
        const ts = toTimestampMs(item);
        return ts == null || inWindow(ts, timeWindow, now);
      });
  }, [category, data?.items, timeWindow]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const onSelectTimeWindow = useCallback((window: TimeWindow) => {
    setMapTimeWindow(window);
  }, [setMapTimeWindow]);

  const onPressItem = useCallback((item: NewsItem) => {
    navigation.navigate('NewsDetail', {
      link: item.link,
      title: item.title,
      source: item.source,
    });
  }, [navigation]);

  const onJumpToMap = useCallback((item: NewsItem) => {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon)) {
      return;
    }
    const lat = item.lat as number;
    const lon = item.lon as number;
    setMapCamera(lat, lon, 5.4);
    const parent = navigation.getParent();
    parent?.navigate('Map', {
      screen: 'MapMain',
      params: {
        focusLat: lat,
        focusLon: lon,
        focusZoom: 5.4,
      },
    } as never);
  }, [navigation, setMapCamera]);

  const renderItem = useCallback(({ item }: { item: NewsItem }) => (
    <NewsCard
      item={{
        ...item,
        propagandaRisk: showPropagandaRiskBadges ? item.propagandaRisk : undefined,
      }}
      onPress={onPressItem}
      onJumpToMap={onJumpToMap}
    />
  ), [onJumpToMap, onPressItem, showPropagandaRiskBadges]);

  const keyExtractor = useCallback((item: NewsItem) => item.link, []);

  const alertsCount = items.filter((item) => item.isAlert || item.threat?.level === 'critical').length;
  const categoryMeta = CATEGORIES.find((c) => c.key === category);

  return (
    <View style={[styles.root]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
      <ScreenHeader title="Feed" showLiveIndicator />
      <ApiKeyBanner />

      {/* Category tabs — horizontally scrollable */}
      <View style={styles.tabsWrapper}>
        <FlatList
          horizontal
          data={CATEGORIES}
          keyExtractor={(c) => c.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
          renderItem={({ item: cat }) => (
            <TouchableOpacity
              style={[styles.tab, category === cat.key && styles.tabActive]}
              onPress={() => setViewCategory(cat.key)}
            >
              <Text style={[styles.tabText, category === cat.key && styles.tabTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          )}
        />
        <FlatList
          horizontal
          data={TIME_WINDOWS}
          keyExtractor={(window) => window}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeTabsContent}
          renderItem={({ item: window }) => {
            const active = window === timeWindow;
            return (
              <TouchableOpacity
                style={[styles.timeTab, active && styles.timeTabActive]}
                onPress={() => onSelectTimeWindow(window)}
              >
                <Text style={[styles.timeTabText, active && styles.timeTabTextActive]}>
                  {window.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <View style={styles.summaryWrap}>
        <SectionHeader
          title={categoryMeta ? `${categoryMeta.label} stream` : 'Live stream'}
          count={items.length}
          accentColor={colors.plasma}
          right={alertsCount > 0 ? <Text style={styles.alertChip}>⚡ {alertsCount}</Text> : null}
        />
      </View>

      {/* News feed */}
      {isLoading && items.length === 0 ? (
        <View style={styles.loadingCenter}>
          <ActivityIndicator color={COLORS.textSecondary} />
        </View>
      ) : isError ? (
        <View style={styles.loadingCenter}>
          <Text style={styles.errorText}>Failed to load feed. Pull to retry.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={{ paddingTop: SPACING.xs, paddingBottom: insets.bottom + 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.textSecondary}
              colors={[COLORS.accentPrimary]}
            />
          }
          showsVerticalScrollIndicator={false}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews
          ListEmptyComponent={
            <View style={styles.loadingCenter}>
              <Text style={styles.errorText}>No stories in this category.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  tabsWrapper: {
    backgroundColor: colors.obsidian,
    borderBottomWidth: 1,
    borderBottomColor: colors.ash,
  },
  tabsContent: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: spacing.sm,
    gap: SPACING.xs,
  },
  timeTabsContent: {
    paddingHorizontal: SPACING.sm,
    paddingBottom: spacing.sm,
    gap: SPACING.xs,
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: colors.graphite,
    marginRight: SPACING.xs,
    borderWidth: 1,
    borderColor: colors.ash,
  },
  tabActive: {
    backgroundColor: colors.plasmaFaint,
    borderColor: colors.plasmaMid,
  },
  tabText: {
    ...typography.labelS,
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.plasma,
  },
  timeTab: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    backgroundColor: colors.graphite,
    marginRight: SPACING.xs,
    borderWidth: 1,
    borderColor: colors.ash,
  },
  timeTabActive: {
    backgroundColor: colors.plasmaFaint,
    borderColor: colors.plasmaMid,
  },
  timeTabText: {
    ...typography.dataXS,
    color: colors.textMuted,
  },
  timeTabTextActive: {
    color: colors.plasma,
  },
  summaryWrap: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  alertChip: {
    ...typography.labelS,
    color: colors.critical,
    backgroundColor: colors.criticalFaint,
    borderWidth: 1,
    borderColor: colors.criticalMid,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  loadingCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING['2xl'],
  },
  errorText: {
    color: COLORS.textDim,
    fontSize: TYPOGRAPHY.sm,
    textAlign: 'center',
  },
});
