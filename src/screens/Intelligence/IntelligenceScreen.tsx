/**
 * Intelligence screen — replaces the web app's AI Insights panel, Strategic Risk Overview,
 * GDELT Intel panel, DeductionPanel, and PizzINT indicator.
 *
 * Sections:
 * 1. World Brief — AI-generated global summary
 * 2. Strategic Risk table — top countries by risk
 * 3. Active Hotspots — escalating conflict zones
 * 4. Intelligence gaps / signal anomalies
 */

import React, { useState } from 'react';
import {
  View, ScrollView, StyleSheet, Text, TouchableOpacity,
  ActivityIndicator, StatusBar, FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Card } from '@/components/ui/Card';
import { CountryRiskRow } from '@/components/cards/CountryRiskRow';
import { useStrategicRisks } from '@/hooks/useCountry';
import { useNewsDigest } from '@/hooks/useNews';
import { useHotspots } from '@/hooks/useMapLayers';
import { generateSummary } from '@/services/ai/aiService';
import { useSettingsStore } from '@/store/settingsStore';

import type { IntelligenceStackParamList } from '@/navigation/RootNavigator';
import type { Hotspot } from '@/types';

type IntelNavProp = NativeStackNavigationProp<IntelligenceStackParamList>;

// ── World brief (AI summary of top headlines) ──────────────────────────────

function WorldBriefSection() {
  const secrets = useSettingsStore((s) => s.secrets);
  const enabled = useSettingsStore((s) => s.enableAiSummaries);
  const { data: newsData } = useNewsDigest();

  const topHeadlines = (newsData?.items ?? [])
    .filter((i) => i.isAlert || (i.tier ?? 3) <= 2)
    .slice(0, 15)
    .map((i) => i.title);

  const { data: brief, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['world-brief', topHeadlines.slice(0, 5).join('|')],
    queryFn: () =>
      generateSummary(
        { headlines: topHeadlines, geoContext: 'Global' },
        {
          groqApiKey:         secrets.groqApiKey,
          openrouterApiKey:   secrets.openrouterApiKey,
          ollamaApiUrl:       secrets.ollamaApiUrl,
          ollamaModel:        secrets.ollamaModel,
        },
      ),
    staleTime: 15 * 60 * 1000,
    enabled: enabled && topHeadlines.length > 0,
  });

  return (
    <Card
      title="World Brief"
      accentColor={COLORS.accentBlue}
      headerRight={
        <TouchableOpacity onPress={() => refetch()} disabled={isLoading || isRefetching}>
          <Text style={styles.refreshBtn}>↺</Text>
        </TouchableOpacity>
      }
    >
      {!enabled ? (
        <Text style={styles.disabledText}>
          Enable AI summaries in Settings to see the World Brief.
        </Text>
      ) : isLoading ? (
        <View style={styles.loadRow}>
          <ActivityIndicator size="small" color={COLORS.textSecondary} />
          <Text style={styles.loadText}>Generating brief...</Text>
        </View>
      ) : brief ? (
        <View style={styles.briefContent}>
          <Text style={styles.briefText}>{brief.summary}</Text>
          <Text style={styles.briefMeta}>{brief.provider} · {brief.model}</Text>
        </View>
      ) : (
        <Text style={styles.disabledText}>Configure an API key in Settings to enable AI briefs.</Text>
      )}
    </Card>
  );
}

// ── Hotspot card ───────────────────────────────────────────────────────────

function HotspotCard({ hotspot, onPress }: { hotspot: Hotspot; onPress: () => void }) {
  const levelColor: Record<string, string> = {
    high: COLORS.threatCritical,
    elevated: COLORS.threatHigh,
    low: COLORS.threatLow,
  };
  const color = levelColor[hotspot.level ?? 'low'] ?? COLORS.textDim;

  return (
    <TouchableOpacity style={hotspotStyles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={[hotspotStyles.level, { backgroundColor: color }]}>
        <Text style={hotspotStyles.levelText}>{(hotspot.level ?? 'LOW').toUpperCase()}</Text>
      </View>
      <View style={hotspotStyles.body}>
        <Text style={hotspotStyles.name} numberOfLines={1}>{hotspot.name}</Text>
        {hotspot.location && <Text style={hotspotStyles.location} numberOfLines={1}>{hotspot.location}</Text>}
        {hotspot.description && <Text style={hotspotStyles.desc} numberOfLines={2}>{hotspot.description}</Text>}
        {hotspot.escalationTrend && (
          <Text style={[hotspotStyles.trend, { color }]}>
            Trend: {hotspot.escalationTrend}
            {hotspot.escalationTrend === 'escalating' ? ' ↑' : hotspot.escalationTrend === 'de-escalating' ? ' ↓' : ' →'}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const hotspotStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  level: {
    width: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelText: {
    fontSize: 9,
    fontWeight: TYPOGRAPHY.bold,
    color: '#fff',
    letterSpacing: 0.5,
    transform: [{ rotate: '-90deg' }],
    width: 50,
    textAlign: 'center',
  },
  body: {
    flex: 1,
    padding: SPACING.md,
    gap: 3,
  },
  name: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.semibold,
    color: COLORS.textPrimary,
  },
  location: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
  },
  desc: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textSecondary,
    lineHeight: TYPOGRAPHY.xs * 1.5,
  },
  trend: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.medium,
    marginTop: 2,
  },
});

// ── Main screen ────────────────────────────────────────────────────────────

export default function IntelligenceScreen() {
  const navigation = useNavigation<IntelNavProp>();
  const insets     = useSafeAreaInsets();

  const { data: riskData, isLoading: riskLoading } = useStrategicRisks();
  const { data: hotspots, isLoading: hotspotsLoading } = useHotspots(true);

  const topRisks = (riskData ?? [])
    .filter((r) => r.overallRisk >= 30)
    .sort((a, b) => b.overallRisk - a.overallRisk)
    .slice(0, 10);

  const activeHotspots = (hotspots ?? [])
    .filter((h) => h.level === 'high' || h.level === 'elevated')
    .sort((a, b) => (b.escalationScore ?? 0) - (a.escalationScore ?? 0));

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
      <ScreenHeader title="Intelligence" showLiveIndicator />

      <ScrollView
        contentContainerStyle={{ paddingTop: SPACING.sm, paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* World Brief */}
        <WorldBriefSection />

        {/* Hotspots */}
        <Card title="Active Hotspots" loading={hotspotsLoading && !hotspots}>
          {activeHotspots.slice(0, 8).map((h) => (
            <HotspotCard
              key={h.id}
              hotspot={h}
              onPress={() => navigation.navigate('CountryDetail', { countryCode: h.id })}
            />
          ))}
          {activeHotspots.length === 0 && !hotspotsLoading && (
            <Text style={styles.emptyText}>No elevated hotspots detected.</Text>
          )}
        </Card>

        {/* Strategic Risk table */}
        <Card
          title="Strategic Risk"
          badge={topRisks.length > 0 ? `${topRisks.length}` : undefined}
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
              onPress={(code) => navigation.navigate('CountryDetail', { countryCode: code })}
            />
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  cardNoHPad: {},
  loadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.base,
    gap: SPACING.sm,
  },
  loadText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
  },
  briefContent: {
    padding: SPACING.base,
  },
  briefText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    lineHeight: TYPOGRAPHY.sm * 1.6,
  },
  briefMeta: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    marginTop: SPACING.sm,
  },
  disabledText: {
    padding: SPACING.base,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
    fontStyle: 'italic',
  },
  emptyText: {
    padding: SPACING.base,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
  },
  refreshBtn: {
    fontSize: TYPOGRAPHY.lg,
    color: COLORS.textDim,
    padding: 4,
  },
});
