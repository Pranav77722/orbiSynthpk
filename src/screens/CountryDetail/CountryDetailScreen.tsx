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

import React, { useState, useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Text, TouchableOpacity,
  ActivityIndicator, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp, NavigationProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import { Card } from '@/components/ui/Card';
import { NewsCard } from '@/components/cards/NewsCard';
import { useCountryIntelligence } from '@/hooks/useCountry';
import { generateSummary } from '@/services/ai/aiService';
import { useSettingsStore } from '@/store/settingsStore';

import type { NewsItem } from '@/types';

// CountryDetailScreen lives in multiple stacks; only type the routes it actually pushes
type Route = RouteProp<{ CountryDetail: { countryCode: string } }, 'CountryDetail'>;
type Nav   = NavigationProp<{ NewsDetail: { link: string; title: string } }>;

// ── Instability level color ─────────────────────────────────────────────────

function scoreColor(score?: number): string {
  if (score == null) return COLORS.textDim;
  if (score >= 70) return COLORS.threatCritical;
  if (score >= 50) return COLORS.threatHigh;
  if (score >= 30) return COLORS.threatMedium;
  return COLORS.threatLow;
}

function scoreLabel(score?: number): string {
  if (score == null) return 'Unknown';
  if (score >= 70) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 30) return 'Elevated';
  return 'Low';
}

// ── Signal chips ────────────────────────────────────────────────────────────

function SignalChip({ label, value, color }: { label: string; value: number; color: string }) {
  if (!value) return null;
  return (
    <View style={[chipStyles.chip, { borderColor: color }]}>
      <Text style={[chipStyles.value, { color }]}>{value}</Text>
      <Text style={chipStyles.label}>{label}</Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 4,
    backgroundColor: COLORS.bgTertiary,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  value: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.bold,
  },
  label: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
  },
});

// ── AI brief section ────────────────────────────────────────────────────────

function AiBriefSection({ countryName, headlines }: { countryName: string; headlines: NewsItem[] }) {
  const secrets = useSettingsStore((s) => s.secrets);
  const enabled = useSettingsStore((s) => s.enableAiSummaries);

  const { data: brief, isLoading, refetch } = useQuery({
    queryKey: ['ai-brief', countryName],
    queryFn: () => generateSummary(
      {
        headlines: headlines.map((h) => h.title),
        geoContext: countryName,
      },
      {
        groqApiKey:         secrets.groqApiKey,
        openrouterApiKey:   secrets.openrouterApiKey,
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

  if (!brief) return null;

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

  const onPressNews = useCallback((item: NewsItem) => {
    nav.navigate('NewsDetail', { link: item.link, title: item.title });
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

          {/* Active signals */}
          {data.signals && Object.keys(data.signals).length > 0 && (
            <Card title="Active Signals" style={styles.cardNoHPad}>
              <View style={styles.signalsRow}>
                <SignalChip label="protests" value={data.signals.protests ?? 0} color={COLORS.accentOrange} />
                <SignalChip label="mil. air" value={data.signals.militaryAir ?? 0} color={COLORS.accentBlue} />
                <SignalChip label="mil. sea" value={data.signals.militarySea ?? 0} color={COLORS.accentBlue} />
                <SignalChip label="outages" value={data.signals.outages ?? 0} color={COLORS.accentYellow} />
                <SignalChip label="quakes" value={data.signals.earthquakes ?? 0} color={COLORS.threatMedium} />
                <SignalChip label="conflicts" value={data.signals.conflictEvents ?? 0} color={COLORS.threatCritical} />
                <SignalChip label="displaced" value={data.signals.displaced ?? 0} color={COLORS.accentPrimary} />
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
                      <Text style={[styles.indicatorChange, { color: ind.change >= 0 ? COLORS.accentGreen : COLORS.accentPrimary }]}>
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
    backgroundColor: COLORS.bgPrimary,
  },
  header: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.base,
    backgroundColor: COLORS.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  countryName: {
    fontSize: TYPOGRAPHY['2xl'],
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.textPrimary,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    gap: SPACING.sm,
  },
  score: {
    fontSize: TYPOGRAPHY.xl,
    fontWeight: TYPOGRAPHY.extrabold,
  },
  scoreLabel: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.medium,
  },
  trend: {
    fontSize: TYPOGRAPHY.xl,
    fontWeight: TYPOGRAPHY.bold,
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
    color: COLORS.error,
    fontSize: TYPOGRAPHY.sm,
  },
  emptyText: {
    padding: SPACING.base,
    color: COLORS.textDim,
    fontSize: TYPOGRAPHY.sm,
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
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
  },
  indicatorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  indicatorValue: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.medium,
    color: COLORS.textPrimary,
  },
  indicatorChange: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.medium,
  },
});
