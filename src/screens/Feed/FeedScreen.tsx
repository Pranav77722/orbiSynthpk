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

import React, { useCallback, useState, useRef } from 'react';
import {
  View, StyleSheet, FlatList, Text, TouchableOpacity,
  RefreshControl, StatusBar, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { NewsCard } from '@/components/cards/NewsCard';
import { useCategoryNews } from '@/hooks/useNews';

import type { FeedStackParamList } from '@/navigation/RootNavigator';
import type { NewsItem } from '@/types';
import type { FeedCategory } from '@/store/newsStore';

type FeedNavProp = NativeStackNavigationProp<FeedStackParamList>;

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
  const insets        = useSafeAreaInsets();
  const [category, setCategory] = useState<FeedCategory>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { items, isLoading, isError, refetch } = useCategoryNews(category);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const onPressItem = useCallback((item: NewsItem) => {
    navigation.navigate('NewsDetail', { link: item.link, title: item.title });
  }, [navigation]);

  const renderItem = useCallback(({ item }: { item: NewsItem }) => (
    <NewsCard item={item} onPress={onPressItem} />
  ), [onPressItem]);

  const keyExtractor = useCallback((item: NewsItem) => item.link, []);

  return (
    <View style={[styles.root]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
      <ScreenHeader title="Feed" showLiveIndicator />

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
          contentContainerStyle={{ paddingTop: SPACING.sm, paddingBottom: insets.bottom + 16 }}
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
    backgroundColor: COLORS.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabsContent: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    gap: SPACING.xs,
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgTertiary,
    marginRight: SPACING.xs,
  },
  tabActive: {
    backgroundColor: COLORS.accentPrimary,
  },
  tabText: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    fontWeight: TYPOGRAPHY.medium,
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: TYPOGRAPHY.semibold,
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
