/**
 * Country detail screen.
 *
 * Mobile replacement for the web app's CountryBriefPanel + CountryDeepDivePanel
 * + CountryIntelModal (a complex modal that showed country news, signals, CII score,
 * infrastructure exposure, AI brief, economic indicators, and prediction markets).
 *
 * On mobile, this is a full screen with sections:
 * 1. Header (country name, CII score, trend)
 * 2. Active Signals chips
 * 3. AI Intelligence Brief
 * 4. Top Headlines
 * 5. Economic Indicators
 * 6. Infrastructure Exposure (nearby bases/cables/nuclear)
 *
 * The AI brief generation uses the same provider chain as the web app
 * (Ollama → Groq → OpenRouter → extractive fallback).
 */

import React, { useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Text,
  ActivityIndicator, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp, RouteProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import {
  COLORS, SPACING, TYPOGRAPHY,
  colors, spacing, typography,
} from '@/theme';
import { Card } from '@/components/ui/Card';
import { NewsCard } from '@/components/cards/NewsCard';
import { GlassCard } from '@/components/ui/GlassCard';
import { useCountryIntelligence } from '@/hooks/useCountry';
import { generateSummary } from '@/services/ai/aiService';
import { useSettingsStore } from '@/store/settingsStore';
import { SignalChip as SignalPill } from '@/components/ui/SignalChip';

import type { NewsItem } from '@/types';
import type {
  CountriesStackParamList,
  FeedStackParamList,
  HomeStackParamList,
  IntelligenceStackParamList,
  MapStackParamList,
  RootStackParamList,
  TabParamList,
} from '@/navigation/RootNavigator';

// CountryDetailScreen lives in multiple stacks; only type the routes it actually pushes
type Route = RouteProp<{ CountryDetail: { countryCode: string } }, 'CountryDetail'>;
type LocalCountryNav =
  | NativeStackNavigationProp<HomeStackParamList>
  | NativeStackNavigationProp<MapStackParamList>
  | NativeStackNavigationProp<CountriesStackParamList>
  | NativeStackNavigationProp<IntelligenceStackParamList>
  | NativeStackNavigationProp<FeedStackParamList>;

type Nav = CompositeNavigationProp<
  LocalCountryNav,
  CompositeNavigationProp<
    BottomTabNavigationProp<TabParamList>,
    NativeStackNavigationProp<RootStackParamList>
  >
>;

// ── Instability level color ─────────────────────────────────────────────────

function scoreColor(score?: number): string {
  if (score == null) { return COLORS.textDim; }
  if (score >= 70) { return COLORS.threatCritical; }
  if (score >= 50) { return COLORS.threatHigh; }
  if (score >= 30) { return COLORS.threatMedium; }
  return COLORS.threatLow;
}

function scoreLabel(score?: number): string {
  if (score == null) { return 'Unknown'; }
  if (score >= 70) { return 'Critical'; }
  if (score >= 50) { return 'High'; }
  if (score >= 30) { return 'Elevated'; }
  return 'Low';
}

// ── AI brief section ────────────────────────────────────────────────────────

function AiBriefSection({ countryName, headlines }: { countryName: string; headlines: NewsItem[] }) {
  const secrets = useSettingsStore((s) => s.secrets);
  const enabled = useSettingsStore((s) => s.enableAiSummaries);

  const { data: brief, isLoading } = useQuery({
    queryKey: ['ai-brief', countryName],
    queryFn: () => generateSummary(
      {
        headlines: headlines.map((h) => h.title),
        geoContext: countryName,
      },
      {
        groqApiKey:         secrets.groqApiKey,
        openrouterApiKey:   secrets.openrouterApiKey,
        nvidiaApiKeyPrimary: secrets.nvidiaApiKeyPrimary,
        nvidiaApiKeySecondary: secrets.nvidiaApiKeySecondary,
        ollamaApiUrl:       secrets.ollamaApiUrl,
        ollamaModel:        secrets.ollamaModel,
      },
    ),
    staleTime: 30 * 60 * 1000,
    enabled: enabled && headlines.length > 0,
  });

  if (!enabled) {
    return (
      <View style={briefStyles.disabled}>
        <Text style={briefStyles.disabledText}>
          AI briefs disabled. Enable in Settings or configure an API key.
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={briefStyles.loading}>
        <ActivityIndicator size="small" color={COLORS.textSecondary} />
        <Text style={briefStyles.loadingText}>Generating brief...</Text>
      </View>
    );
  }

  if (!brief) {
    return null;
  }

  return (
    <View style={briefStyles.container}>
      <Text style={briefStyles.summary}>{brief.summary}</Text>
      <View style={briefStyles.meta}>
        <Text style={briefStyles.provider}>{brief.provider} · {brief.model}</Text>
        {brief.cached && <Text style={briefStyles.cached}>Cached</Text>}
      </View>
    </View>
  );
}

const briefStyles = StyleSheet.create({
  container: {
    padding: SPACING.base,
  },
  summary: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    lineHeight: TYPOGRAPHY.sm * 1.6,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  provider: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
  },
  cached: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.accentBlue,
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.base,
    gap: SPACING.sm,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
  },
  disabled: {
    padding: SPACING.base,
  },
  disabledText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
    fontStyle: 'italic',
  },
});

// ── Main screen ────────────────────────────────────────────────────────────

export default function CountryDetailScreen() {
  const route  = useRoute<Route>();
  const nav    = useNavigation<Nav>();
  const insets = useSafeAreaInsets();

  const { countryCode } = route.params;

  const { data, isLoading, isError } = useCountryIntelligence(countryCode);
  const score = data?.instabilityScore ?? 0;
  const signalEntries = data?.signals
    ? [
        { type: 'protests' as const, count: data.signals.protests ?? 0 },
        { type: 'mil. air' as const, count: data.signals.militaryAir ?? 0 },
        { type: 'mil. sea' as const, count: data.signals.militarySea ?? 0 },
        { type: 'outages' as const, count: data.signals.outages ?? 0 },
        { type: 'conflicts' as const, count: data.signals.conflictEvents ?? 0 },
        { type: 'displaced' as const, count: data.signals.displaced ?? 0 },
      ].filter((entry) => entry.count > 0)
    : [];

  const onPressNews = useCallback((item: NewsItem) => {
    nav.navigate('NewsDetail', {
      link: item.link,
      title: item.title,
      source: item.source,
    });
  }, [nav]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {isLoading && !data ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.textSecondary} size="large" />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Failed to load country data.</Text>
        </View>
      ) : data ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Country header */}
          <GlassCard style={styles.headerCard} severity={score >= 70 ? 'critical' : score >= 50 ? 'high' : score >= 30 ? 'medium' : 'low'}>
            <View style={styles.header}>
              <Text style={styles.countryName}>{data.name}</Text>
              <View style={styles.scoreRow}>
                <Text style={[styles.score, { color: scoreColor(data.instabilityScore) }]}>
                  {data.instabilityScore?.toFixed(0) ?? '—'}
                </Text>
                <Text style={[styles.scoreLabel, { color: scoreColor(data.instabilityScore) }]}>
                  {scoreLabel(data.instabilityScore)} Instability
                </Text>
                {data.instabilityTrend && (
                  <Text style={[styles.trend, { color: scoreColor(data.instabilityScore) }]}>
                    {data.instabilityTrend === 'rising' ? '↑' : data.instabilityTrend === 'falling' ? '↓' : '→'}
                  </Text>
                )}
              </View>
            </View>
          </GlassCard>

          {/* Active signals */}
          {signalEntries.length > 0 && (
            <Card title="Active Signals" style={styles.cardNoHPad}>
              <View style={styles.signalsRow}>
                {signalEntries.map((entry) => (
                  <SignalPill key={entry.type} type={entry.type} count={entry.count} />
                ))}
              </View>
            </Card>
          )}

          {/* AI Brief */}
          <Card title="Intelligence Brief" accentColor={COLORS.accentBlue}>
            <AiBriefSection countryName={data.name} headlines={data.topHeadlines} />
          </Card>

          {/* Top headlines */}
          <Card title="Top News" style={styles.cardNoHPad}>
            {data.topHeadlines.slice(0, 6).map((item) => (
              <NewsCard key={item.link} item={item} onPress={onPressNews} compact />
            ))}
            {data.topHeadlines.length === 0 && (
              <Text style={styles.emptyText}>No recent country-specific coverage.</Text>
            )}
          </Card>

          {/* Economic indicators */}
          {data.economicIndicators && data.economicIndicators.length > 0 && (
            <Card title="Economic Indicators" style={styles.cardNoHPad}>
              {data.economicIndicators.map((ind, i) => (
                <View key={i} style={styles.indicatorRow}>
                  <Text style={styles.indicatorLabel}>{ind.label}</Text>
                  <View style={styles.indicatorRight}>
                    <Text style={styles.indicatorValue}>{ind.value}</Text>
                    {ind.change != null && (
                      <Text style={[styles.indicatorChange, { color: ind.change >= 0 ? colors.low : colors.critical }]}>
                        {ind.change >= 0 ? '+' : ''}{ind.change.toFixed(1)}%
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </Card>
          )}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.void,
  },
  headerCard: {
    marginHorizontal: SPACING.base,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  countryName: {
    ...typography.displayL,
    color: colors.textPrimary,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    gap: SPACING.sm,
  },
  score: {
    ...typography.dataXL,
  },
  scoreLabel: {
    ...typography.labelM,
  },
  trend: {
    ...typography.dataS,
  },
  cardNoHPad: {},
  signalsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: colors.critical,
    ...typography.bodyM,
  },
  emptyText: {
    padding: SPACING.base,
    color: colors.textMuted,
    ...typography.bodyS,
    fontStyle: 'italic',
  },
  indicatorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
  },
  indicatorLabel: {
    flex: 1,
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  indicatorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  indicatorValue: {
    ...typography.dataS,
    color: colors.textPrimary,
  },
  indicatorChange: {
    ...typography.labelS,
  },
});
