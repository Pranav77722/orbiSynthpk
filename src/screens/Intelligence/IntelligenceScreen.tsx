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

import React, { useEffect, useMemo, useState } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity,
  ActivityIndicator, StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS, colors, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Card } from '@/components/ui/Card';
import { CountryRiskRow } from '@/components/cards/CountryRiskRow';
import { GlassCard } from '@/components/ui/GlassCard';
import { ApiKeyBanner } from '@/components/ui/ApiKeyBanner';
import { useStrategicRisks } from '@/hooks/useCountry';
import { useNewsDigest } from '@/hooks/useNews';
import { useHotspots } from '@/hooks/useMapLayers';
import { generateSummary } from '@/services/ai/aiService';
import { useSettingsStore } from '@/store/settingsStore';
import { useIntelligenceStore } from '@/store/intelligenceStore';
import { runAnalysis } from '@/services/analysisCore';
import { detectFocalPoints } from '@/services/focalPointDetector';
import { analyzeMilitarySurge } from '@/services/militarySurge';
import { correlateInfrastructure, type InfrastructurePoint } from '@/services/proximityCorrelation';
import { STORAGE_KEYS } from '@/config';
import { getPanelsForVariant, getVariantConfig } from '@/config/variants';
import { getObject, setObject } from '@/persistence';
import { STRATEGIC_HUBS } from '@/data/strategicHubs';

import type { IntelligenceStackParamList } from '@/navigation/RootNavigator';
import type { AppVariant, Hotspot, PanelKey } from '@/types';

type IntelNavProp = NativeStackNavigationProp<IntelligenceStackParamList>;

// ── World brief (AI summary of top headlines) ──────────────────────────────

function WorldBriefPanelContent() {
  const secrets = useSettingsStore((s) => s.secrets);
  const enabled = useSettingsStore((s) => s.enableAiSummaries);
  const variant = useSettingsStore((s) => s.variant);
  const { data: newsData } = useNewsDigest();

  const topHeadlines = (newsData?.items ?? [])
    .filter((i) => i.isAlert || (i.tier ?? 3) <= 2)
    .slice(0, 15)
    .map((i) => i.title);

  const { data: brief, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['world-brief', variant, topHeadlines.slice(0, 5).join('|')],
    queryFn: () =>
      generateSummary(
        { headlines: topHeadlines, geoContext: 'Global', variant, lang: 'en' },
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
    <View>
      <TouchableOpacity
        style={styles.refreshInlineBtn}
        onPress={() => refetch()}
        disabled={isLoading || isRefetching}
        activeOpacity={0.8}
      >
        <Text style={styles.refreshBtn}>↺ Refresh brief</Text>
      </TouchableOpacity>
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
    </View>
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

type PanelItem = {
  key: PanelKey;
  title: string;
  render: () => React.ReactNode;
};

const PANEL_TITLE_MAP: Record<PanelKey, string> = {
  worldBrief: 'World Brief',
  news: 'Live News',
  cii: 'Country Instability',
  hotspots: 'Active Hotspots',
  focalPoints: 'Focal Points',
  military: 'Military Activity',
  vessels: 'Naval Vessels',
  anomalies: 'Anomalies',
  posture: 'Strategic Posture',
  markets: 'Markets',
  outages: 'Outages',
  weather: 'Weather',
  techBrief: 'Tech Brief',
  aiNews: 'AI News',
  githubTrending: 'GitHub Trending',
  startupFunding: 'Startup Funding',
  unicornTracker: 'Unicorn Tracker',
  layoffTracker: 'Layoff Tracker',
  cyberThreats: 'Cyber Threats',
  serviceStatus: 'Service Status',
  techEvents: 'Tech Events',
  marketTicker: 'Market Ticker',
  livePrices: 'Live Prices',
  sectorHeatmap: 'Sector Heatmap',
  centralBankWatch: 'Central Bank Watch',
  fredIndicators: 'FRED Indicators',
  predictionMarkets: 'Prediction Markets',
  btcEtfFlows: 'BTC ETF Flows',
  stablecoins: 'Stablecoins',
  forexPanel: 'Forex',
  supplyChain: 'Supply Chain',
  tradePolicy: 'Trade Policy',
  economicPanel: 'Economic Indicators',
  gulfFDI: 'Gulf FDI',
  energyPrices: 'Energy Prices',
  oilAnalytics: 'Oil Analytics',
  chokepoints: 'Chokepoints',
  miningNews: 'Mining News',
  opecWatch: 'OPEC Watch',
  shippingCosts: 'Shipping Costs',
  commodityNews: 'Commodity News',
  goodNewsBrief: 'Good News Brief',
  humanProgress: 'Human Progress',
  conservationWins: 'Conservation Wins',
  renewableEnergy: 'Renewable Energy',
  scienceBreakthroughs: 'Science Breakthroughs',
  globalGiving: 'Global Giving',
  peaceDeals: 'Peace Deals',
  healthProgress: 'Health Progress',
};

const DEFAULT_PANEL_FALLBACK_ORDER: PanelKey[] = ['worldBrief', 'hotspots', 'cii', 'markets', 'weather'];

function panelOrderStorageKey(variant: AppVariant): string {
  return `${STORAGE_KEYS.panelOrderPrefix}${variant}`;
}

function ensurePanelOrder(
  candidate: PanelKey[] | undefined,
  variantPanels: PanelKey[],
): PanelKey[] {
  const activeSet = new Set<PanelKey>(variantPanels);
  const filtered = (candidate ?? []).filter((panel) => activeSet.has(panel));
  const remaining = variantPanels.filter((panel) => !filtered.includes(panel));
  const combined = [...filtered, ...remaining];
  return combined.length > 0 ? combined : [...DEFAULT_PANEL_FALLBACK_ORDER];
}

export default function IntelligenceScreen() {
  const navigation = useNavigation<IntelNavProp>();
  const insets     = useSafeAreaInsets();
  const variant = useSettingsStore((s) => s.variant);
  const accentColor = getVariantConfig(variant).accentColor;
  const setAnalysis = useIntelligenceStore((state) => state.setAnalysis);
  const setHotspotsInStore = useIntelligenceStore((state) => state.setHotspots);
  const setFocalPointsInStore = useIntelligenceStore((state) => state.setFocalPoints);
  const focalPoints = useIntelligenceStore((state) => state.focalPoints);
  const anomalies = useIntelligenceStore((state) => state.anomalies);
  const enableMarketData = useSettingsStore((s) => s.enableMarketData);

  const { data: riskData, isLoading: riskLoading } = useStrategicRisks();
  const { data: hotspots, isLoading: hotspotsLoading } = useHotspots(true);
  const { data: newsData } = useNewsDigest();

  const topRisks = (riskData ?? [])
    .filter((r) => r.overallRisk >= 30)
    .sort((a, b) => b.overallRisk - a.overallRisk)
    .slice(0, 10);

  const activeHotspots = (hotspots ?? [])
    .filter((h) => h.level === 'high' || h.level === 'elevated')
    .sort((a, b) => (b.escalationScore ?? 0) - (a.escalationScore ?? 0));
  const criticalHotspots = activeHotspots.filter((item) => item.level === 'high').length;
  const topRiskScore = topRisks[0]?.overallRisk ?? 0;

  const variantPanels = useMemo(() => getPanelsForVariant(variant), [variant]);
  const [panelOrder, setPanelOrder] = useState<PanelKey[]>(() => ensurePanelOrder(undefined, variantPanels));
  const [collapsedPanels, setCollapsedPanels] = useState<Set<PanelKey>>(new Set());

  useEffect(() => {
    const persisted = getObject<PanelKey[]>(panelOrderStorageKey(variant), []);
    const nextOrder = ensurePanelOrder(persisted, variantPanels);
    setPanelOrder(nextOrder);
    setCollapsedPanels(new Set());
  }, [variant, variantPanels]);

  const persistOrder = React.useCallback((nextOrder: PanelKey[]) => {
    setPanelOrder(nextOrder);
    setObject(panelOrderStorageKey(variant), nextOrder);
  }, [variant]);

  const togglePanel = React.useCallback((panel: PanelKey) => {
    setCollapsedPanels((prev) => {
      const next = new Set(prev);
      if (next.has(panel)) {
        next.delete(panel);
      } else {
        next.add(panel);
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    if (hotspots) {
      setHotspotsInStore(hotspots);
    }
  }, [hotspots, setHotspotsInStore]);

  React.useEffect(() => {
    const signals =
      (newsData?.items ?? [])
        .filter((item) => typeof item.lat === 'number' && typeof item.lon === 'number')
        .map((item, index) => ({
          id: item.id ?? `${item.link}:${index}`,
          type: 'news_velocity' as const,
          lat: item.lat as number,
          lon: item.lon as number,
          countryCode: undefined,
          value: 1,
          severity:
            item.threat?.level === 'critical'
              ? 4
              : item.threat?.level === 'high'
                ? 3
                : item.threat?.level === 'medium'
                  ? 2
                  : 1,
          timestamp: new Date(item.pubDate).getTime(),
          metadata: {
            newsId: item.id ?? item.link,
          },
        })) ?? [];

    const mentionCounts = (newsData?.items ?? []).reduce<Record<string, number>>((acc, item) => {
      const countryCode = (item.locationName ?? '').slice(0, 2).toUpperCase();
      if (countryCode.length === 2) {
        acc[countryCode] = (acc[countryCode] ?? 0) + 1;
      }
      return acc;
    }, {});

    const focalInputs = STRATEGIC_HUBS.map((hub) => ({
      entity: hub.name,
      events: signals.filter((signal) =>
        Math.abs(signal.lat - hub.lat) < 3 && Math.abs(signal.lon - hub.lon) < 3,
      ),
    }));
    const detectedFocalPoints = detectFocalPoints(focalInputs);
    setFocalPointsInStore(detectedFocalPoints);

    const analysis = runAnalysis({
      signals,
      mentionCounts,
      hotspots: hotspots ?? [],
      focalPoints: detectedFocalPoints,
    });
    setAnalysis(analysis);
  }, [newsData, hotspots, setAnalysis, setFocalPointsInStore]);

  const militarySurge = useMemo(() => analyzeMilitarySurge({
    theater: 'middle-east',
    flights: (newsData?.items ?? []).filter((item) =>
      (item.title ?? '').toLowerCase().includes('flight')
      || (item.title ?? '').toLowerCase().includes('airstrike'),
    ).length,
    vessels: (newsData?.items ?? [])
      .filter((item) => typeof item.lat === 'number' && typeof item.lon === 'number')
      .map((item, index) => ({
        id: item.id ?? `${item.link}:${index}`,
        lat: item.lat as number,
        lon: item.lon as number,
        vesselClass: item.title,
        timestamp: new Date(item.pubDate).getTime(),
      })),
    foreignPresence: [],
  }), [newsData?.items]);

  const proximityCorrelations = useMemo(() => {
    const infrastructure: InfrastructurePoint[] = STRATEGIC_HUBS.map((hub) => ({
      id: hub.id,
      name: hub.name,
      category: 'datacenters',
      lat: hub.lat,
      lon: hub.lon,
    }));
    return (newsData?.items ?? [])
      .filter((item) => typeof item.lat === 'number' && typeof item.lon === 'number')
      .slice(0, 10)
      .map((item) => ({
        item,
        matches: correlateInfrastructure({ lat: item.lat as number, lon: item.lon as number }, infrastructure),
      }))
      .filter((entry) => entry.matches.length > 0)
      .slice(0, 5);
  }, [newsData?.items]);

  const availablePanels = useMemo(() => {
    const panelMap: Partial<Record<PanelKey, PanelItem>> = {
      worldBrief: {
        key: 'worldBrief',
        title: PANEL_TITLE_MAP.worldBrief,
        render: () => <WorldBriefPanelContent />,
      },
      hotspots: {
        key: 'hotspots',
        title: PANEL_TITLE_MAP.hotspots,
        render: () => (
          <View>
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
          </View>
        ),
      },
      cii: {
        key: 'cii',
        title: PANEL_TITLE_MAP.cii,
        render: () => (
          <View>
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
            {topRisks.length === 0 && !riskLoading && (
              <Text style={styles.emptyText}>No countries above current risk threshold.</Text>
            )}
          </View>
        ),
      },
      markets: {
        key: 'markets',
        title: PANEL_TITLE_MAP.markets,
        render: () => (
          enableMarketData ? (
            <Text style={styles.emptyText}>Market data is active on Home and synced here by variant order.</Text>
          ) : (
            <Text style={styles.emptyText}>Enable Market Data in Settings to surface market intelligence panels.</Text>
          )
        ),
      },
      weather: {
        key: 'weather',
        title: PANEL_TITLE_MAP.weather,
        render: () => (
          <Text style={styles.emptyText}>Weather layer data is available on Map. No standalone intelligence card for this variant.</Text>
        ),
      },
      focalPoints: {
        key: 'focalPoints',
        title: PANEL_TITLE_MAP.focalPoints,
        render: () => (
          <View>
            {focalPoints.slice(0, 6).map((point) => (
              <View key={point.id} style={styles.analysisRow}>
                <Text style={styles.analysisTitle}>{point.entity}</Text>
                <Text style={styles.analysisMeta}>
                  score {point.intensity ?? point.confidence.toFixed(2)} · events {point.relatedNewsIds.length}
                </Text>
                {point.locations[0] ? (
                  <Text style={styles.analysisMeta}>
                    {point.locations[0].lat.toFixed(2)}, {point.locations[0].lon.toFixed(2)}
                  </Text>
                ) : null}
              </View>
            ))}
            {focalPoints.length === 0 ? <Text style={styles.emptyText}>No focal points detected yet.</Text> : null}
          </View>
        ),
      },
      military: {
        key: 'military',
        title: PANEL_TITLE_MAP.military,
        render: () => (
          <View style={styles.analysisRow}>
            <Text style={styles.analysisTitle}>Middle East surge: {militarySurge.severity.toUpperCase()}</Text>
            <Text style={styles.analysisMeta}>
              flights {militarySurge.flights} · vessels {militarySurge.vessels} · clusters {militarySurge.clusters.length}
            </Text>
            <Text style={styles.analysisMeta}>{new Date(militarySurge.updatedAt).toISOString()}</Text>
          </View>
        ),
      },
      anomalies: {
        key: 'anomalies',
        title: PANEL_TITLE_MAP.anomalies,
        render: () => (
          <View>
            {anomalies.slice(0, 5).map((anomaly) => (
              <View key={anomaly.id} style={styles.analysisRow}>
                <Text style={styles.analysisTitle}>{anomaly.signal} · {anomaly.region}</Text>
                <Text style={styles.analysisMeta}>
                  z {anomaly.zScore.toFixed(2)} · {anomaly.severity.toUpperCase()} · {new Date(anomaly.timestamp).toISOString()}
                </Text>
              </View>
            ))}
            {anomalies.length === 0 ? <Text style={styles.emptyText}>No anomalies in current processing window.</Text> : null}
          </View>
        ),
      },
      posture: {
        key: 'posture',
        title: PANEL_TITLE_MAP.posture,
        render: () => (
          <View>
            {proximityCorrelations.map(({ item, matches }) => (
              <View key={item.link} style={styles.analysisRow}>
                <Text style={styles.analysisTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.analysisMeta}>
                  nearest {matches[0]?.name} · {matches[0]?.distanceKm.toFixed(1)}km · strength {Math.max(0, 1 - (matches[0]?.distanceKm ?? 0) / 600).toFixed(2)}
                </Text>
              </View>
            ))}
            {proximityCorrelations.length === 0 ? <Text style={styles.emptyText}>No proximity correlations currently available.</Text> : null}
          </View>
        ),
      },
    };

    const selectable = variantPanels.filter((panel) => panelMap[panel]);
    const ordered = ensurePanelOrder(panelOrder, selectable);
    return ordered.map((panel) => panelMap[panel] as PanelItem);
  }, [
    activeHotspots,
    anomalies,
    enableMarketData,
    focalPoints,
    hotspotsLoading,
    militarySurge,
    navigation,
    panelOrder,
    proximityCorrelations,
    riskLoading,
    topRisks,
    variantPanels,
  ]);

  const renderPanelItem = ({ item, drag, isActive }: RenderItemParams<PanelItem>) => {
    const collapsed = collapsedPanels.has(item.key);
    return (
      <TouchableOpacity onLongPress={drag} disabled={isActive} activeOpacity={0.95}>
        <Card
          title={item.title}
          subtitle="Long press and drag to reorder"
          accentColor={accentColor}
          onHeaderPress={() => togglePanel(item.key)}
          headerRight={<Text style={styles.expandToggle}>{collapsed ? '▸' : '▾'}</Text>}
          loading={item.key === 'hotspots' ? (hotspotsLoading && !hotspots) : item.key === 'cii' ? (riskLoading && !riskData) : false}
          badge={item.key === 'cii' && topRisks.length > 0 ? `${topRisks.length}` : undefined}
        >
          {collapsed ? (
            <Text style={styles.collapsedText}>Collapsed</Text>
          ) : (
            item.render()
          )}
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
      <ScreenHeader title="Intelligence" showLiveIndicator />
      <ApiKeyBanner />
      <View style={styles.metricsRow}>
        <GlassCard style={styles.metricCard}>
          <Text style={styles.metricLabel}>hotspots</Text>
          <Text style={[styles.metricValue, { color: colors.high }]}>{activeHotspots.length}</Text>
        </GlassCard>
        <GlassCard style={styles.metricCard}>
          <Text style={styles.metricLabel}>critical</Text>
          <Text style={[styles.metricValue, { color: colors.critical }]}>{criticalHotspots}</Text>
        </GlassCard>
        <GlassCard style={styles.metricCard}>
          <Text style={styles.metricLabel}>risk peak</Text>
          <Text style={[styles.metricValue, { color: colors.medium }]}>{Math.round(topRiskScore)}</Text>
        </GlassCard>
      </View>
      <DraggableFlatList
        data={availablePanels}
        keyExtractor={(item) => item.key}
        renderItem={renderPanelItem}
        contentContainerStyle={{ paddingTop: spacing.xs, paddingBottom: insets.bottom + 16 }}
        onDragEnd={({ data }) => persistOrder(data.map((panel) => panel.key))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.void,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: SPACING.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  metricCard: {
    flex: 1,
    minHeight: 60,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  metricLabel: {
    ...typography.labelS,
    color: colors.textMuted,
  },
  metricValue: {
    ...typography.dataL,
    marginTop: 3,
  },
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
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
    padding: 4,
  },
  refreshInlineBtn: {
    alignSelf: 'flex-end',
    marginRight: SPACING.base,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  expandToggle: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.lg,
    fontWeight: TYPOGRAPHY.bold,
    minWidth: 14,
    textAlign: 'center',
  },
  collapsedText: {
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.base,
    color: COLORS.textDim,
    fontSize: TYPOGRAPHY.sm,
    fontStyle: 'italic',
  },
  analysisRow: {
    paddingHorizontal: SPACING.base,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.ash,
  },
  analysisTitle: {
    ...typography.labelM,
    color: colors.textPrimary,
  },
  analysisMeta: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
  },
});
