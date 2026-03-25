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

import React, { useCallback, useEffect, useState } from 'react';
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
import { useCategoryNews } from '@/hooks/useNews';
import { ApiKeyBanner } from '@/components/ui/ApiKeyBanner';
import { useSettingsStore } from '@/store/settingsStore';

import type {
  FeedStackParamList,
  RootStackParamList,
  TabParamList,
} from '@/navigation/RootNavigator';
import type { NewsItem } from '@/types';
import type { FeedCategory } from '@/store/newsStore';

type FeedNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<FeedStackParamList>,
  CompositeNavigationProp<
    BottomTabNavigationProp<TabParamList>,
    NativeStackNavigationProp<RootStackParamList>
  >
>;

// ── Category tabs ──────────────────────────────────────────────────────────

const CATEGORIES: Array<{ key: FeedCategory; label: string }> = [
  { key: 'all',         label: 'All' },
  { key: 'politics',    label: 'World' },
  { key: 'us',          label: 'US' },
  { key: 'europe',      label: 'Europe' },
  { key: 'middleeast',  label: 'Middle East' },
  { key: 'africa',      label: 'Africa' },
  { key: 'latam',       label: 'LatAm' },
  { key: 'asia',        label: 'Asia' },
  { key: 'energy',      label: 'Energy' },
  { key: 'markets',     label: 'Markets' },
  { key: 'tech',        label: 'Tech' },
];

// ── Feed list ──────────────────────────────────────────────────────────────

export default function FeedScreen() {
  const navigation    = useNavigation<FeedNavProp>();
  const route = useRoute<RouteProp<FeedStackParamList, 'FeedMain'>>();
  const insets        = useSafeAreaInsets();
  const initialCategory = (route.params?.category as FeedCategory | undefined) ?? 'all';
  const [category, setCategory] = useState<FeedCategory>(initialCategory);
  const [refreshing, setRefreshing] = useState(false);
  const showPropagandaRiskBadges = useSettingsStore((s) => s.showPropagandaRiskBadges);

  const { items, isLoading, isError, refetch } = useCategoryNews(category);

  useEffect(() => {
    const incomingCategory = route.params?.category as FeedCategory | undefined;
    if (incomingCategory && incomingCategory !== category) {
      setCategory(incomingCategory);
    }
  }, [category, route.params?.category]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const onPressItem = useCallback((item: NewsItem) => {
    navigation.navigate('NewsDetail', {
      link: item.link,
      title: item.title,
      source: item.source,
    });
  }, [navigation]);

  const renderItem = useCallback(({ item }: { item: NewsItem }) => (
    <NewsCard
      item={{
        ...item,
        propagandaRisk: showPropagandaRiskBadges ? item.propagandaRisk : undefined,
      }}
      onPress={onPressItem}
    />
  ), [onPressItem, showPropagandaRiskBadges]);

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
              onPress={() => setCategory(cat.key)}
            >
              <Text style={[styles.tabText, category === cat.key && styles.tabTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          )}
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
