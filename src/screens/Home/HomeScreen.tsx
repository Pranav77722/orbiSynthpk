/**
 * Home screen — mobile-native dashboard.
 *
 * Replaces the web app's 44-panel CSS grid with a vertically scrollable
 * card-based dashboard using progressive disclosure:
 *
 * Card layout (variant: full):
 *   1. Breaking News Banner (when active)
 *   2. AI Insights (world brief)
 *   3. Live News (latest 5 items)
 *   4. Strategic Risk Overview (top 5 countries)
 *   5. Markets (key equities + crypto)
 *   6. Hotspots (active conflict zones)
 *   7. Quick-access CTAs → Map, Countries, Feed
 *
 * For tech/finance/happy variants, a different card set is shown (controlled via variant config).
 *
 * Navigation:
 *   Tapping a news item → NewsDetail
 *   Tapping a country row → CountryDetail
 *   Tapping "View Map" → switches to Map tab
 */

import React, { useCallback, useState } from 'react';
import {
  ScrollView, StyleSheet, View, Text, TouchableOpacity,
  RefreshControl, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { BreakingNewsBanner } from '@/components/ui/BreakingNewsBanner';
import { Card } from '@/components/ui/Card';
import { NewsCard } from '@/components/cards/NewsCard';
import { MarketRow } from '@/components/cards/MarketRow';
import { CountryRiskRow } from '@/components/cards/CountryRiskRow';
import { SearchModal } from '@/components/ui/SearchModal';
import { DataFreshnessIndicator } from '@/components/ui/DataFreshnessIndicator';

import { useNewsDigest, useBreakingNews } from '@/hooks/useNews';
import { useStrategicRisks } from '@/hooks/useCountry';
import { useEquities, useCrypto } from '@/hooks/useMarket';
import { useSettingsStore } from '@/store/settingsStore';
import { useNewsStore } from '@/store/newsStore';
import { queryClient } from '@/app/AppProviders';

import type { HomeStackParamList } from '@/navigation/RootNavigator';
import type { NewsItem } from '@/types';

type HomeNavProp = NativeStackNavigationProp<HomeStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const insets     = useSafeAreaInsets();
  const variant    = useSettingsStore((s) => s.variant);

  const [breakingDismissed, setBreakingDismissed] = useState(false);
  const [searchVisible, setSearchVisible]         = useState(false);

  const lastRefreshed = useNewsStore((s) => s.lastRefreshed);

  const { data: newsData, isLoading: newsLoading, isError: newsError, refetch: refetchNews } = useNewsDigest();
  const { items: breakingItems } = useBreakingNews();
  const { data: riskData, isLoading: riskLoading, refetch: refetchRisk } = useStrategicRisks();
  const { data: equities, isLoading: equitiesLoading } = useEquities();
  const { data: crypto, isLoading: cryptoLoading } = useCrypto();

  const [refreshing, setRefreshing] = useState(false);

  const topBreaking = breakingItems[0] ?? null;
  const latestNews  = (newsData?.items ?? []).slice(0, 8);
  const topRisks    = (riskData ?? []).sort((a, b) => b.overallRisk - a.overallRisk).slice(0, 7);
  const topEquities = (equities ?? []).slice(0, 5);
  const topCrypto   = (crypto ?? []).slice(0, 4);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([refetchNews(), refetchRisk()]);
    setRefreshing(false);
  }, [refetchNews, refetchRisk]);

  const onPressNews = useCallback((item: NewsItem) => {
    navigation.navigate('NewsDetail', { link: item.link, title: item.title });
  }, [navigation]);

  const onPressCountry = useCallback((code: string) => {
    navigation.navigate('CountryDetail', { countryCode: code });
  }, [navigation]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />

      {/* Breaking news banner — overlaid at top when active */}
      {topBreaking && !breakingDismissed && (
        <BreakingNewsBanner
          item={topBreaking}
          onPress={onPressNews}
          onDismiss={() => setBreakingDismissed(true)}
        />
      )}

      <ScreenHeader
        showLiveIndicator
        onSearchPress={() => setSearchVisible(true)}
        right={
          <DataFreshnessIndicator
            lastFetchedAt={lastRefreshed}
            isLoading={newsLoading && !newsData}
            isError={newsError}
          />
        }
      />
      <SearchModal visible={searchVisible} onClose={() => setSearchVisible(false)} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 16 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.textSecondary}
            colors={[COLORS.accentPrimary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* ── Live News ─────────────────────────────────────── */}
        <Card
          title="Live News"
          badge={newsData ? `${newsData.items.length}` : undefined}
          badgeColor={COLORS.accentGreen}
          loading={newsLoading && !newsData}
          error={newsError ? 'Failed to load news' : null}
          style={styles.cardNoHPad}
        >
          {latestNews.map((item) => (
            <NewsCard key={item.link} item={item} onPress={onPressNews} />
          ))}
          {latestNews.length > 0 && (
            <SeeMoreButton label={`See all ${newsData?.items.length ?? ''} stories`} onPress={() => {}} />
          )}
        </Card>

        {/* ── Strategic Risk ─────────────────────────────────── */}
        {(variant === 'full' || variant === 'tech') && (
          <Card
            title="Strategic Risk"
            loading={riskLoading && !riskData}
            style={styles.cardNoHPad}
            accentColor={COLORS.accentPrimary}
          >
            {topRisks.map((risk) => (
              <CountryRiskRow
                key={risk.countryCode}
                code={risk.countryCode}
                name={risk.country}
                score={risk.overallRisk}
                trend={risk.trend}
                onPress={onPressCountry}
              />
            ))}
          </Card>
        )}

        {/* ── Markets ──────────────────────────────────────────── */}
        {(variant === 'full' || variant === 'finance') && (
          <Card
            title="Markets"
            loading={equitiesLoading && !equities}
            style={styles.cardNoHPad}
            accentColor={COLORS.accentGreen}
          >
            {topEquities.map((item) => (
              <MarketRow key={item.symbol} item={item} />
            ))}
            {topCrypto.map((c) => (
              <MarketRow key={c.symbol} item={{ symbol: c.symbol, name: c.name, display: c.symbol, price: c.price, change: c.change }} />
            ))}
          </Card>
        )}

        {/* ── Quick navigation CTAs ────────────────────────────── */}
        <View style={styles.ctaRow}>
          <CtaButton label="🗺 Map" color={COLORS.accentBlue} onPress={() => {}} />
          <CtaButton label="🌍 Countries" color={COLORS.accentPrimary} onPress={() => {}} />
          <CtaButton label="🔍 Intel" color={COLORS.accentOrange} onPress={() => {}} />
        </View>
      </ScrollView>
    </View>
  );
}

// ── Helper components ──────────────────────────────────────────────────────

function SeeMoreButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.seeMoreBtn} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.seeMoreText}>{label} →</Text>
    </TouchableOpacity>
  );
}

function CtaButton({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.ctaBtn, { borderColor: color }]} onPress={onPress} activeOpacity={0.8}>
      <Text style={[styles.ctaText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: SPACING.md,
  },
  cardNoHPad: {
    // The card itself has horizontal margin; items inside expand to full card width
  },
  ctaRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.base,
    marginBottom: SPACING.base,
  },
  ctaBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
  },
  ctaText: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.semibold,
  },
  seeMoreBtn: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  seeMoreText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
  },
});
