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
import { useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import Markdown from 'react-native-markdown-display';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS, colors, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Card } from '@/components/ui/Card';
import { CountryRiskRow } from '@/components/cards/CountryRiskRow';
import { MarketRow } from '@/components/cards/MarketRow';
import { GlassCard } from '@/components/ui/GlassCard';
import { ApiKeyBanner } from '@/components/ui/ApiKeyBanner';
import { useStrategicRisks } from '@/hooks/useCountry';
import { useNewsDigest } from '@/hooks/useNews';
import { useCommodities, useCrypto, useEquities } from '@/hooks/useMarket';
import { useCyberThreats, useEarthquakes, useHotspots } from '@/hooks/useMapLayers';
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
import { INTELLIGENCE_MODULES } from './intelModules';

import type { IntelligenceStackParamList, RootStackParamList } from '@/navigation/RootNavigator';
import type { AppVariant, CryptoData, Hotspot, MarketData, NewsItem, PanelKey } from '@/types';

type IntelNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<IntelligenceStackParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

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
          nvidiaApiKeyPrimary: secrets.nvidiaApiKeyPrimary,
          nvidiaApiKeySecondary: secrets.nvidiaApiKeySecondary,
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
          <Markdown style={markdownStyles}>{brief.summary}</Markdown>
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

function SignalNewsList({
  items,
  onOpenItem,
  emptyMessage = MINOR_EMPTY_MESSAGE,
}: {
  items: NewsItem[];
  onOpenItem: (item: NewsItem) => void;
  emptyMessage?: string;
}) {
  if (items.length === 0) {
    return <Text style={styles.emptyText}>{emptyMessage}</Text>;
  }
  return (
    <View>
      {items.slice(0, 6).map((item) => (
        <TouchableOpacity
          key={item.link}
          style={styles.analysisRow}
          onPress={() => onOpenItem(item)}
          activeOpacity={0.85}
        >
          <Text style={styles.analysisTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.analysisMeta}>
            {item.source} · {new Date(item.pubDate).toISOString()}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function CompactMarketList({
  equities,
  commodities,
  crypto,
  showCrypto = false,
}: {
  equities: MarketData[];
  commodities: MarketData[];
  crypto: CryptoData[];
  showCrypto?: boolean;
}) {
  const asMarketRows: MarketData[] = showCrypto
    ? crypto.map((c) => ({
      symbol: c.symbol,
      name: c.name,
      display: c.symbol,
      price: c.price,
      change: c.change,
      sparkline: c.sparkline,
    }))
    : [];
  const rows = [...equities.slice(0, 3), ...commodities.slice(0, 3), ...asMarketRows.slice(0, 3)].slice(0, 6);
  if (rows.length === 0) {
    return <Text style={styles.emptyText}>{MINOR_EMPTY_MESSAGE}</Text>;
  }
  return (
    <View>
      {rows.map((item) => (
        <MarketRow key={`${item.symbol}-${item.display}`} item={item} />
      ))}
    </View>
  );
}

function genericPanelRender(
  panel: PanelKey,
  data: {
    itemsByPanel: Partial<Record<PanelKey, NewsItem[]>>;
    openNewsItem: (item: NewsItem) => void;
    equities: MarketData[];
    commodities: MarketData[];
    crypto: CryptoData[];
    cyberSignals: Array<{ title: string; summary: string }>;
    earthquakeSignals: Array<{ title: string; summary: string }>;
  },
): React.ReactNode {
  switch (panel) {
    case 'marketTicker':
    case 'livePrices':
    case 'sectorHeatmap':
    case 'centralBankWatch':
    case 'fredIndicators':
    case 'economicPanel':
    case 'gulfFDI':
    case 'energyPrices':
    case 'oilAnalytics':
    case 'shippingCosts':
      return (
        <CompactMarketList
          equities={data.equities}
          commodities={data.commodities}
          crypto={data.crypto}
        />
      );
    case 'predictionMarkets':
    case 'btcEtfFlows':
    case 'stablecoins':
    case 'forexPanel':
      return (
        <CompactMarketList
          equities={data.equities}
          commodities={data.commodities}
          crypto={data.crypto}
          showCrypto
        />
      );
    case 'cyberThreats':
      return (
        <View>
          {data.cyberSignals.slice(0, 6).map((row) => (
            <View key={row.title} style={styles.analysisRow}>
              <Text style={styles.analysisTitle}>{row.title}</Text>
              <Text style={styles.analysisMeta}>{row.summary}</Text>
            </View>
          ))}
          {data.cyberSignals.length === 0 ? <Text style={styles.emptyText}>{MINOR_EMPTY_MESSAGE}</Text> : null}
        </View>
      );
    case 'weather':
      return (
        <View>
          {data.earthquakeSignals.slice(0, 6).map((row) => (
            <View key={row.title} style={styles.analysisRow}>
              <Text style={styles.analysisTitle}>{row.title}</Text>
              <Text style={styles.analysisMeta}>{row.summary}</Text>
            </View>
          ))}
          {data.earthquakeSignals.length === 0 ? <Text style={styles.emptyText}>{MINOR_EMPTY_MESSAGE}</Text> : null}
        </View>
      );
    default:
      return (
        <SignalNewsList
          items={data.itemsByPanel[panel] ?? []}
          onOpenItem={data.openNewsItem}
          emptyMessage={MINOR_EMPTY_MESSAGE}
        />
      );
  }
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
const MINOR_EMPTY_MESSAGE = 'Awaiting more live signals for this panel.';
const NEWS_RE = {
  energy: /\b(energy|oil|gas|lng|coal|uranium|pipeline|opec|refinery|power grid)\b/i,
  trade: /\b(trade|tariff|wto|export control|shipping|port|supply chain|sanction)\b/i,
  tech: /\b(ai|semiconductor|chip|cloud|cyber|datacenter|startup|github|developer)\b/i,
  military: /\b(military|drone|airstrike|troop|vessel|missile|base|navy)\b/i,
  positive: /\b(peace|breakthrough|renewable|conservation|health|science|aid|giving|ceasefire)\b/i,
  economic: /\b(economy|inflation|gdp|market|currency|bond|yield|rates|bank)\b/i,
};
const PANEL_KEYWORD_MAP: Partial<Record<PanelKey, RegExp>> = {
  news: NEWS_RE.military,
  outages: /\b(outage|blackout|grid failure|internet outage|telecom)\b/i,
  weather: /\b(weather|storm|flood|wildfire|earthquake|heatwave|cyclone)\b/i,
  techBrief: NEWS_RE.tech,
  aiNews: /\b(ai|artificial intelligence|llm|model|openai|anthropic)\b/i,
  githubTrending: /\b(github|open source|repository|maintainer|release)\b/i,
  startupFunding: /\b(startup|funding|series [abcde]|venture|seed round)\b/i,
  unicornTracker: /\b(unicorn|valuation|late-stage)\b/i,
  layoffTracker: /\b(layoff|headcount|restructure|job cuts)\b/i,
  cyberThreats: /\b(cyber|malware|ransomware|phishing|breach|ddos)\b/i,
  serviceStatus: /\b(outage|downtime|service disruption|incident report)\b/i,
  techEvents: /\b(conference|summit|developer event|keynote)\b/i,
  predictionMarkets: /\b(prediction|odds|forecast|probability)\b/i,
  btcEtfFlows: /\b(bitcoin etf|etf inflow|etf outflow)\b/i,
  stablecoins: /\b(stablecoin|usdt|usdc|peg)\b/i,
  forexPanel: /\b(fx|forex|currency|dollar|euro|yen|sterling)\b/i,
  supplyChain: NEWS_RE.trade,
  tradePolicy: NEWS_RE.trade,
  economicPanel: NEWS_RE.economic,
  gulfFDI: /\b(gulf|fdi|investment|sovereign wealth)\b/i,
  energyPrices: NEWS_RE.energy,
  oilAnalytics: /\b(oil|brent|wti|barrel|refinery)\b/i,
  chokepoints: /\b(suez|panama|hormuz|malacca|strait)\b/i,
  miningNews: /\b(mining|lithium|cobalt|rare earth|copper)\b/i,
  opecWatch: /\b(opec|production cut|barrel)\b/i,
  shippingCosts: /\b(freight|shipping|container rates|logistics)\b/i,
  commodityNews: /\b(commodity|metals|agriculture|inventory)\b/i,
  goodNewsBrief: NEWS_RE.positive,
  humanProgress: /\b(progress|literacy|vaccination|development)\b/i,
  conservationWins: /\b(conservation|species recovery|reforestation)\b/i,
  renewableEnergy: /\b(renewable|solar|wind|battery|clean energy)\b/i,
  scienceBreakthroughs: /\b(science|breakthrough|discovery|research)\b/i,
  globalGiving: /\b(charity|donation|aid|humanitarian)\b/i,
  peaceDeals: /\b(peace|agreement|ceasefire|diplomatic breakthrough)\b/i,
  healthProgress: /\b(health|vaccine|clinical|public health)\b/i,
};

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
  const { data: cyberThreats } = useCyberThreats();
  const { data: earthquakes } = useEarthquakes();
  const { data: equities = [] } = useEquities(enableMarketData);
  const { data: commodities = [] } = useCommodities(enableMarketData);
  const { data: crypto = [] } = useCrypto(enableMarketData);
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

  const onOpenNewsItem = useMemo(
    () => (item: NewsItem) => {
      navigation.navigate('NewsDetail', {
        link: item.link,
        title: item.title,
        source: item.source,
      });
    },
    [navigation],
  );

  const itemsByPanel = useMemo(() => {
    const mapped: Partial<Record<PanelKey, NewsItem[]>> = {};
    const base = (newsData?.items ?? []).slice(0, 200);
    (Object.entries(PANEL_KEYWORD_MAP) as Array<[PanelKey, RegExp]>).forEach(([key, matcher]) => {
      mapped[key] = base.filter((item) => matcher.test(`${item.title} ${item.locationName ?? ''}`));
    });
    return mapped;
  }, [newsData?.items]);

  const cyberSignals = useMemo(
    () =>
      (cyberThreats ?? [])
        .slice(0, 8)
        .map((threat) => ({
          title: `${threat.name} · ${threat.severity.toUpperCase()}`,
          summary: `${threat.type} · ${threat.source ?? 'unknown source'} · ${threat.date}`,
        })),
    [cyberThreats],
  );

  const earthquakeSignals = useMemo(
    () =>
      (earthquakes ?? [])
        .slice(0, 8)
        .map((event) => ({
          title: `M${event.magnitude.toFixed(1)} · ${event.location}`,
          summary: `Depth ${event.depth.toFixed(0)}km · ${event.date}`,
        })),
    [earthquakes],
  );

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
            <CompactMarketList
              equities={equities}
              commodities={commodities}
              crypto={crypto}
              showCrypto
            />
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

    for (const panel of variantPanels) {
      if (panelMap[panel]) {
        continue;
      }
      panelMap[panel] = {
        key: panel,
        title: PANEL_TITLE_MAP[panel] ?? panel,
        render: () => genericPanelRender(panel, {
          itemsByPanel,
          openNewsItem: onOpenNewsItem,
          equities,
          commodities,
          crypto,
          cyberSignals,
          earthquakeSignals,
        }),
      };
    }

    const selectable = variantPanels.filter((panel) => panelMap[panel]);
    const ordered = ensurePanelOrder(panelOrder, selectable);
    return ordered.map((panel) => panelMap[panel] as PanelItem);
  }, [
    activeHotspots,
    anomalies,
    commodities,
    crypto,
    cyberSignals,
    earthquakeSignals,
    enableMarketData,
    equities,
    focalPoints,
    hotspotsLoading,
    itemsByPanel,
    militarySurge,
    navigation,
    onOpenNewsItem,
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
          <View style={styles.metricContent}>
            <Text style={styles.metricLabel}>hotspots</Text>
            <Text style={[styles.metricValue, { color: colors.high }]}>{activeHotspots.length}</Text>
          </View>
        </GlassCard>
        <GlassCard style={styles.metricCard}>
          <View style={styles.metricContent}>
            <Text style={styles.metricLabel}>critical</Text>
            <Text style={[styles.metricValue, { color: colors.critical }]}>{criticalHotspots}</Text>
          </View>
        </GlassCard>
        <GlassCard style={styles.metricCard}>
          <View style={styles.metricContent}>
            <Text style={styles.metricLabel}>risk peak</Text>
            <Text style={[styles.metricValue, { color: colors.medium }]}>{Math.round(topRiskScore)}</Text>
          </View>
        </GlassCard>
      </View>
      <DraggableFlatList
        data={availablePanels}
        keyExtractor={(item) => item.key}
        renderItem={renderPanelItem}
        contentContainerStyle={{ paddingTop: spacing.xs, paddingBottom: insets.bottom + 132 }}
        nestedScrollEnabled
        onDragEnd={({ data }) => persistOrder(data.map((panel) => panel.key))}
        ListFooterComponent={(
          <Card title="SPECIALTY MODULES" subtitle="Dedicated screens">
            <View style={styles.moduleWrap}>
              {INTELLIGENCE_MODULES.map((module) => (
                <TouchableOpacity
                  key={module.id}
                  style={styles.moduleCard}
                  onPress={() => navigation.navigate(module.route)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.moduleIcon}>{module.icon}</Text>
                  <View style={styles.moduleBody}>
                    <Text style={styles.moduleTitle}>{module.title}</Text>
                    <Text style={styles.moduleSubtitle} numberOfLines={2}>{module.subtitle}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        )}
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
    minHeight: 72,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  metricContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  metricLabel: {
    ...typography.labelS,
    color: colors.textSecondary,
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textAlign: 'center',
    includeFontPadding: false,
  },
  metricValue: {
    ...typography.dataL,
    fontFamily: 'monospace',
    fontSize: 32,
    fontWeight: '700',
    width: '100%',
    textAlign: 'center',
    lineHeight: 34,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  loadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.base,
    gap: SPACING.sm,
  },
  loadText: {
    fontSize: 13,
    color: COLORS.textDim,
  },
  briefContent: {
    padding: SPACING.base,
  },
  briefMeta: {
    fontSize: 13,
    color: COLORS.textDim,
    marginTop: SPACING.sm,
    fontFamily: 'monospace',
  },
  disabledText: {
    padding: SPACING.base,
    fontSize: 13,
    color: COLORS.textDim,
    fontStyle: 'italic',
  },
  emptyText: {
    padding: SPACING.base,
    fontSize: 13,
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
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  analysisMeta: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
    fontFamily: 'monospace',
    fontSize: 13,
    lineHeight: 18,
  },
  moduleWrap: {
    padding: SPACING.base,
    gap: spacing.sm,
  },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgElevated,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  moduleIcon: {
    fontSize: 20,
  },
  moduleBody: {
    flex: 1,
  },
  moduleTitle: {
    ...typography.labelM,
    color: colors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  moduleSubtitle: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 16,
  },
});

const markdownStyles = StyleSheet.create({
  body: {
    color: '#e0e0e0',
    fontSize: 14,
    lineHeight: 22,
    backgroundColor: 'transparent',
  },
  text: {
    color: '#e0e0e0',
    fontSize: 14,
    lineHeight: 22,
  },
  heading1: {
    color: '#00ff9d',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  heading2: {
    color: '#00ff9d',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  strong: {
    color: '#ffffff',
    fontWeight: '700',
  },
  paragraph: {
    marginBottom: 12,
  },
  bullet_list: {
    marginLeft: 16,
  },
  ordered_list: {
    marginLeft: 16,
  },
});
