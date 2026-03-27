import React, { useCallback, useMemo, useState } from 'react';
import { Modal, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Card } from '@/components/ui/Card';
import { MarketRow } from '@/components/cards/MarketRow';
import { useNewsDigest } from '@/hooks/useNews';
import { useCommodities, useCrypto, useEquities } from '@/hooks/useMarket';
import { useHotspots, useCyberThreats, useEarthquakes } from '@/hooks/useMapLayers';
import { useStrategicRisks } from '@/hooks/useCountry';
import { useSettingsStore } from '@/store/settingsStore';
import { analyzeMilitarySurge } from '@/services/militarySurge';
import { correlateInfrastructure } from '@/services/proximityCorrelation';
import { COLORS, SPACING, colors, typography } from '@/theme';
import { INTELLIGENCE_MODULE_BY_ID, INTELLIGENCE_MODULE_ID_BY_ROUTE } from './intelModules';
import { STRATEGIC_HUBS } from '@/data/strategicHubs';

import type { IntelligenceStackParamList } from '@/navigation/RootNavigator';
import type { CryptoData, MarketData } from '@/types';

type IntelModuleRoute = RouteProp<IntelligenceStackParamList, 'IntelModule'>;

type WebcamCandidate = {
  id: string;
  title: string;
  source: string;
  lat?: number;
  lon?: number;
  region: string;
  sourceUrl: string;
  streamUrl: string;
  isYouTube: boolean;
};

function toRows(crypto: CryptoData[]): MarketData[] {
  return crypto.map((item) => ({
    symbol: item.symbol,
    name: item.name,
    display: item.symbol,
    price: item.price,
    change: item.change,
    sparkline: item.sparkline,
  }));
}

function regionLabel(lat?: number, lon?: number): string {
  if (typeof lat !== 'number' || typeof lon !== 'number') {
    return 'Unspecified';
  }
  if (lat >= 15 && lon >= -170 && lon <= -50) {return 'North America';}
  if (lat < 15 && lat >= -60 && lon >= -90 && lon <= -30) {return 'South America';}
  if (lat >= 35 && lon >= -20 && lon <= 40) {return 'Europe';}
  if (lat >= 10 && lon >= 30 && lon <= 70) {return 'Middle East';}
  if (lat >= -15 && lon >= 70 && lon <= 180) {return 'Asia-Pacific';}
  if (lat >= -35 && lat <= 35 && lon >= -20 && lon <= 55) {return 'Africa';}
  return 'Global';
}

function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '');
    let candidate = '';

    if (host === 'youtu.be') {
      candidate = url.pathname.replace('/', '');
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      const fromQuery = url.searchParams.get('v');
      if (fromQuery) {
        candidate = fromQuery;
      } else if (url.pathname.startsWith('/embed/')) {
        candidate = url.pathname.replace('/embed/', '');
      } else if (url.pathname.startsWith('/live/')) {
        candidate = url.pathname.replace('/live/', '');
      }
    }

    const normalized = candidate.trim().split('/')[0]?.split('?')[0] ?? '';
    return /^[A-Za-z0-9_-]{11}$/.test(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

function toYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
}

export default function IntelModuleScreen() {
  const navigation = useNavigation();
  const route = useRoute<IntelModuleRoute>();
  const routeName = route.name;
  const insets = useSafeAreaInsets();
  const enableMarketData = useSettingsStore((s) => s.enableMarketData);
  const routedModuleId = INTELLIGENCE_MODULE_ID_BY_ROUTE[routeName];
  const moduleId = routedModuleId ?? route.params?.moduleId;
  const module = moduleId ? INTELLIGENCE_MODULE_BY_ID[moduleId] : undefined;
  const { data: newsData } = useNewsDigest();
  const { data: hotspots = [] } = useHotspots(true);
  const { data: cyber = [] } = useCyberThreats();
  const { data: quakes = [] } = useEarthquakes();
  const { data: strategicRisks = [] } = useStrategicRisks();
  const { data: equities = [] } = useEquities(enableMarketData);
  const { data: commodities = [] } = useCommodities(enableMarketData);
  const { data: crypto = [] } = useCrypto(enableMarketData);

  const topNews = useMemo(() => (newsData?.items ?? []).slice(0, 8), [newsData?.items]);
  const marketRows = useMemo(() => [...equities.slice(0, 3), ...commodities.slice(0, 3), ...toRows(crypto).slice(0, 3)], [commodities, crypto, equities]);
  const geolocatedNews = useMemo(
    () => (newsData?.items ?? []).filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lon)),
    [newsData?.items],
  );
  const militarySurge = useMemo(
    () => analyzeMilitarySurge({
      theater: 'middle-east',
      flights: (newsData?.items ?? []).filter((item) => /\b(flight|airstrike|drone)\b/i.test(item.title)).length,
      vessels: geolocatedNews.map((item, index) => ({
        id: item.id ?? `${item.link}:${index}`,
        lat: item.lat as number,
        lon: item.lon as number,
        vesselClass: item.title,
        timestamp: new Date(item.pubDate).getTime(),
      })),
      foreignPresence: [],
    }),
    [geolocatedNews, newsData?.items],
  );
  const chokepointEvents = useMemo(
    () => (newsData?.items ?? []).filter((item) => /\b(suez|panama|hormuz|malacca|strait)\b/i.test(item.title)),
    [newsData?.items],
  );
  const correlatedInfrastructure = useMemo(() => {
    const infra = STRATEGIC_HUBS.slice(0, 20).map((hub) => ({
      id: hub.id,
      name: hub.name,
      category: 'datacenters' as const,
      lat: hub.lat,
      lon: hub.lon,
    }));
    return geolocatedNews
      .slice(0, 20)
      .map((item) => ({
        item,
        matches: correlateInfrastructure({ lat: item.lat as number, lon: item.lon as number }, infra),
      }))
      .filter((row) => row.matches.length > 0)
      .slice(0, 8);
  }, [geolocatedNews]);
  const predictedHotspots = useMemo(
    () => hotspots.slice().sort((a, b) => (b.escalationScore ?? 0) - (a.escalationScore ?? 0)).slice(0, 6),
    [hotspots],
  );
  const topRiskRegions = useMemo(
    () => strategicRisks.slice().sort((a, b) => b.overallRisk - a.overallRisk).slice(0, 6),
    [strategicRisks],
  );
  const tradeSignals = useMemo(
    () => topNews.filter((item) => /\b(trade|tariff|wto|export control|sanction|embargo|customs)\b/i.test(item.title)),
    [topNews],
  );
  const supplySignals = useMemo(
    () => topNews.filter((item) => /\b(supply chain|freight|port|container|shipping|logistics|chokepoint)\b/i.test(item.title)),
    [topNews],
  );
  const energySignals = useMemo(
    () => topNews.filter((item) => /\b(energy|oil|gas|lng|coal|uranium|pipeline|opec|refinery)\b/i.test(item.title)),
    [topNews],
  );
  const climateSignals = useMemo(
    () => topNews.filter((item) => /\b(climate|wildfire|flood|storm|drought|heatwave|arctic|sea surface)\b/i.test(item.title)),
    [topNews],
  );
  const airlineSignals = useMemo(
    () => topNews.filter((item) => /\b(airspace|notam|airline|flight|route disruption|no-fly)\b/i.test(item.title)),
    [topNews],
  );
  const webcams = useMemo<WebcamCandidate[]>(
    () =>
      geolocatedNews
        .map((item, index) => {
          const videoId = extractYouTubeVideoId(item.link);
          const isYouTube = videoId != null;
          return {
            id: item.id ?? `${item.link}:${index}`,
            title: item.title,
            source: item.source,
            lat: item.lat,
            lon: item.lon,
            region: regionLabel(item.lat, item.lon),
            sourceUrl: item.link,
            streamUrl: isYouTube ? toYouTubeEmbedUrl(videoId as string) : item.link,
            isYouTube,
          };
        })
        .sort((a, b) => Number(b.isYouTube) - Number(a.isYouTube))
        .slice(0, 8),
    [geolocatedNews],
  );
  const webcamRegionSummary = useMemo(() => {
    const summary = new Map<string, number>();
    for (const item of webcams) {
      const key = regionLabel(item.lat, item.lon);
      summary.set(key, (summary.get(key) ?? 0) + 1);
    }
    return Array.from(summary.entries()).map(([region, count]) => ({ region, count }));
  }, [webcams]);
  const indexRows = useMemo(
    () => marketRows.filter((row) => ['SPY', 'QQQ', 'DIA'].includes(row.symbol)).slice(0, 6),
    [marketRows],
  );
  const macroRows = useMemo(
    () => marketRows.filter((row) => ['VIX', 'TNX', 'DX-Y'].includes(row.symbol)).slice(0, 6),
    [marketRows],
  );
  const energyRows = useMemo(
    () => marketRows.filter((row) => /\b(oil|wti|brent|gas|lng|coal|uranium|energy)\b/i.test(`${row.name} ${row.display}`)).slice(0, 6),
    [marketRows],
  );
  const metalsRows = useMemo(
    () => marketRows.filter((row) => /\b(gold|silver|copper|lithium|cobalt|rare earth|metal)\b/i.test(`${row.name} ${row.display}`)).slice(0, 6),
    [marketRows],
  );
  const cryptoRows = useMemo(
    () => toRows(crypto).slice(0, 8),
    [crypto],
  );
  const surgeWeight = useMemo(() => {
    switch (militarySurge.severity) {
      case 'high':
        return 16;
      case 'elevated':
        return 10;
      default:
        return 4;
    }
  }, [militarySurge.severity]);
  const forecastConfidence = useMemo(
    () =>
      Math.max(
        10,
        Math.min(
          95,
          25
            + (predictedHotspots.length * 6)
            + (topRiskRegions.length * 5)
            + (correlatedInfrastructure.length * 4)
            + surgeWeight,
        ),
      ),
    [correlatedInfrastructure.length, predictedHotspots.length, surgeWeight, topRiskRegions.length],
  );
  const activeModuleId = module?.id;
  const [selectedWebcam, setSelectedWebcam] = useState<WebcamCandidate | null>(null);

  const closeWebcamModal = useCallback(() => setSelectedWebcam(null), []);
  const openMapAt = useCallback((lat?: number, lon?: number) => {
    if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      return;
    }
    navigation.navigate('Map' as never, {
      screen: 'MapMain',
      params: {
        focusLat: lat,
        focusLon: lon,
        focusZoom: 5.2,
      },
    } as never);
  }, [navigation]);

  const moduleCards = useMemo(() => {
    const byTitle = (title: string, subtitle: string, lines: string[]) => (
      <Card title={title} subtitle={subtitle}>
        <View style={styles.row}>
          {lines.map((line) => <Text key={line} style={styles.kv}>{line}</Text>)}
        </View>
      </Card>
    );
    switch (activeModuleId) {
      case 'escalationMonitor':
        return (
          <>
            {byTitle('Escalation Core', 'Military surge and hotspot momentum', [
              `Surge: ${militarySurge.severity.toUpperCase()} (${militarySurge.flights} flight signals, ${militarySurge.vessels} vessel signals)`,
              `Active vessel clusters: ${militarySurge.clusters.length}`,
              `High/elevated hotspots: ${hotspots.filter((h) => h.level === 'high' || h.level === 'elevated').length}`,
            ])}
            <Card title="Regional Escalation Trajectories" subtitle="Modeled trajectory from risk trend + surge">
              {topRiskRegions.length > 0 ? topRiskRegions.map((risk) => {
                const slope = (risk.trend === 'escalating' || risk.trend === 'rising') ? '↗' : (risk.trend === 'falling' || risk.trend === 'de-escalating') ? '↘' : '→';
                const adjusted = Math.max(0, Math.min(100, Math.round(risk.overallRisk + (militarySurge.severity === 'high' ? 8 : militarySurge.severity === 'elevated' ? 4 : 1))));
                return (
                  <View key={`${risk.countryCode}-traj`} style={styles.newsRow}>
                    <Text style={styles.newsTitle}>{risk.country} {slope}</Text>
                    <Text style={styles.newsMeta}>Trajectory {adjusted} · trend {risk.trend} · threshold {adjusted >= 70 ? 'HIGH' : adjusted >= 50 ? 'ELEVATED' : 'MONITOR'}</Text>
                  </View>
                );
              }) : <Text style={styles.emptyText}>No trajectory inputs available.</Text>}
            </Card>
            <Card title="Top Risk Regions" subtitle="Highest strategic risk scores">
              {topRiskRegions.length > 0 ? topRiskRegions.map((risk) => (
                <View key={risk.countryCode} style={styles.newsRow}>
                  <Text style={styles.newsTitle}>{risk.country} · {Math.round(risk.overallRisk)}</Text>
                  <Text style={styles.newsMeta}>{risk.trend} · military {risk.components.military} · political {risk.components.political}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No risk scores available.</Text>}
            </Card>
          </>
        );
      case 'infrastructureCascade':
        return (
          <>
            <Card title="Infrastructure Correlation" subtitle="Nearby strategic nodes to active events">
              {correlatedInfrastructure.length > 0 ? correlatedInfrastructure.map(({ item, matches }) => (
                <View key={item.link} style={styles.newsRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>{matches[0]?.name} · {matches[0]?.distanceKm.toFixed(1)}km · {matches[0]?.category}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No active infrastructure correlations.</Text>}
            </Card>
            <Card title="Chokepoint Mentions" subtitle="Suez / Panama / Hormuz / Malacca signal count">
              <View style={styles.row}>
                <Text style={styles.kv}>Detected events: {chokepointEvents.length}</Text>
                {chokepointEvents.slice(0, 5).map((item) => (
                  <Text key={item.link} style={styles.newsMeta} numberOfLines={2}>• {item.title}</Text>
                ))}
              </View>
            </Card>
            <Card title="Cascade Risk Model" subtitle="Estimated first/second-order disruption pressure">
              <View style={styles.row}>
                <Text style={styles.kv}>Primary node impacts: {correlatedInfrastructure.length}</Text>
                <Text style={styles.kv}>Second-order exposure: {Math.max(0, correlatedInfrastructure.length * 2 - 1)}</Text>
                <Text style={styles.kv}>Cascade score: {Math.min(100, Math.round(correlatedInfrastructure.length * 11 + chokepointEvents.length * 8 + (militarySurge.severity === 'high' ? 20 : militarySurge.severity === 'elevated' ? 12 : 4)))}</Text>
              </View>
            </Card>
          </>
        );
      case 'supplyChain':
        return (
          <>
            <Card title="Supply Route Stress" subtitle="Signals affecting global logistics lanes">
              <View style={styles.row}>
                <Text style={styles.kv}>Chokepoint mentions: {chokepointEvents.length}</Text>
                <Text style={styles.kv}>Logistics-tagged signals: {supplySignals.length}</Text>
                <Text style={styles.kv}>Infrastructure correlations: {correlatedInfrastructure.length}</Text>
              </View>
            </Card>
            <Card title="Disruption Scoring" subtitle="Route and region-pair stress score">
              <View style={styles.row}>
                <Text style={styles.kv}>Lane disruption score: {Math.min(100, Math.round(supplySignals.length * 11 + chokepointEvents.length * 9))}</Text>
                <Text style={styles.kv}>Region-pair stress: {Math.min(100, Math.round((topRiskRegions.length * 8) + (correlatedInfrastructure.length * 6)))}</Text>
              </View>
            </Card>
            <Card title="Chokepoint Watch" subtitle="Suez / Panama / Hormuz / Malacca activity">
              {supplySignals.length > 0 ? supplySignals.slice(0, 6).map((item) => (
                <View key={item.link} style={styles.newsRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>{item.source} · {new Date(item.pubDate).toISOString()}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No elevated supply-chain signals detected.</Text>}
            </Card>
          </>
        );
      case 'tradePolicy':
        return (
          <>
            <Card title="Trade Policy Monitor" subtitle="Tariffs, controls, sanctions, dispute dynamics">
              <View style={styles.row}>
                <Text style={styles.kv}>Policy-tagged items: {tradeSignals.length}</Text>
                <Text style={styles.kv}>High-risk regions: {topRiskRegions.length}</Text>
                <Text style={styles.kv}>Macro stress rows: {macroRows.length}</Text>
              </View>
            </Card>
            <Card title="Policy Impact Scoring" subtitle="Export-control and tariff pressure estimate">
              <View style={styles.row}>
                <Text style={styles.kv}>Policy pressure: {Math.min(100, Math.round(tradeSignals.length * 12 + macroRows.length * 7))}</Text>
                <Text style={styles.kv}>Dispute escalation: {Math.min(100, Math.round((topRiskRegions.length * 9) + (militarySurge.severity === 'high' ? 14 : 6)))}</Text>
              </View>
            </Card>
            <Card title="Latest Trade/Policy Signals" subtitle="Live headlines aligned to policy risk">
              {tradeSignals.length > 0 ? tradeSignals.slice(0, 6).map((item) => (
                <View key={item.link} style={styles.newsRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>{item.source} · {new Date(item.pubDate).toISOString()}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No active trade-policy signals right now.</Text>}
            </Card>
          </>
        );
      case 'economicWarfare':
        return (
          <>
            <Card title="Macro Risk Snapshot" subtitle="Cross-asset and geopolitical stress view">
              <View style={styles.row}>
                <Text style={styles.kv}>Top risk average: {topRiskRegions.length > 0 ? Math.round(topRiskRegions.reduce((sum, item) => sum + item.overallRisk, 0) / topRiskRegions.length) : 0}</Text>
                <Text style={styles.kv}>Crypto movers tracked: {crypto.length}</Text>
                <Text style={styles.kv}>Commodity rows tracked: {commodities.length}</Text>
              </View>
            </Card>
            <Card title="Currency / Funding Stress" subtitle="Proxy stress from macro tape">
              <View style={styles.row}>
                <Text style={styles.kv}>FX/rates proxies: {macroRows.length}</Text>
                <Text style={styles.kv}>Policy-linked events: {tradeSignals.length}</Text>
                <Text style={styles.kv}>Composite stress: {Math.min(100, Math.round((macroRows.length * 9) + (tradeSignals.length * 7) + (topRiskRegions[0]?.overallRisk ?? 0) * 0.2))}</Text>
              </View>
            </Card>
            <Card title="Economic Coercion Signals" subtitle="Sanctions/trade/currency stress headlines">
              {tradeSignals.length > 0 ? tradeSignals.slice(0, 6).map((item) => (
                <View key={item.link} style={styles.newsRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>{item.source} · {new Date(item.pubDate).toISOString()}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No elevated economic-war signals detected.</Text>}
            </Card>
          </>
        );
      case 'markets':
        return (
          <>
            <Card title="Global Market Breadth" subtitle="Major indices and macro risk sentiment">
              <View style={styles.row}>
                <Text style={styles.kv}>Indices tracked: {indexRows.length}</Text>
                <Text style={styles.kv}>Macro stress proxies: {macroRows.length}</Text>
                <Text style={styles.kv}>Cross-asset movers: {marketRows.length}</Text>
              </View>
            </Card>
            <Card title="Risk Sentiment" subtitle="Composite derived from vol/rates/cross-asset tape">
              <View style={styles.row}>
                <Text style={styles.kv}>Risk sentiment: {macroRows.length >= 2 ? 'RISK-OFF BIAS' : 'BALANCED'}</Text>
                <Text style={styles.kv}>Rates/vol signals: {macroRows.length}</Text>
                <Text style={styles.kv}>Geo stress overlay: {Math.round(topRiskRegions[0]?.overallRisk ?? 0)}</Text>
              </View>
            </Card>
            <Card title="Index & Macro Tape" subtitle="Equity + volatility + rates context">
              {enableMarketData ? (
                [...indexRows, ...macroRows].slice(0, 8).map((item) => <MarketRow key={`${item.symbol}-${item.display}`} item={item} />)
              ) : (
                <Text style={styles.emptyText}>Enable Market Data in Settings to populate this section.</Text>
              )}
            </Card>
          </>
        );
      case 'energyComplex':
        return (
          <>
            <Card title="Energy Complex" subtitle="Oil, gas and infrastructure disruption signals">
              <View style={styles.row}>
                <Text style={styles.kv}>Energy-tagged signals: {energySignals.length}</Text>
                <Text style={styles.kv}>Chokepoint mentions: {chokepointEvents.length}</Text>
                <Text style={styles.kv}>Tracked energy rows: {energyRows.length}</Text>
              </View>
            </Card>
            <Card title="Energy Tape" subtitle="Price and momentum context">
              {enableMarketData ? (
                energyRows.length > 0 ? energyRows.map((item) => <MarketRow key={`${item.symbol}-${item.display}`} item={item} />) : <Text style={styles.emptyText}>No dedicated energy rows available.</Text>
              ) : (
                <Text style={styles.emptyText}>Enable Market Data in Settings to populate this section.</Text>
              )}
            </Card>
          </>
        );
      case 'metalsMaterials':
        return (
          <>
            <Card title="Metals & Materials" subtitle="Critical mineral pressure and disruption risk">
              <View style={styles.row}>
                <Text style={styles.kv}>Metals rows tracked: {metalsRows.length}</Text>
                <Text style={styles.kv}>Infrastructure-linked events: {correlatedInfrastructure.length}</Text>
                <Text style={styles.kv}>Top risk regions: {topRiskRegions.length}</Text>
              </View>
            </Card>
            <Card title="Minerals Tape" subtitle="Gold/copper/lithium/cobalt proxy rows">
              {enableMarketData ? (
                metalsRows.length > 0 ? metalsRows.map((item) => <MarketRow key={`${item.symbol}-${item.display}`} item={item} />) : <Text style={styles.emptyText}>No metals rows available.</Text>
              ) : (
                <Text style={styles.emptyText}>Enable Market Data in Settings to populate this section.</Text>
              )}
            </Card>
          </>
        );
      case 'efcTracker':
        return (
          <>
            <Card title="EFC Stress Matrix" subtitle="Economic-financial-currency pressure indicators">
              <View style={styles.row}>
                <Text style={styles.kv}>Cross-asset rows: {marketRows.length}</Text>
                <Text style={styles.kv}>Top risk regions: {topRiskRegions.length}</Text>
                <Text style={styles.kv}>Policy signals: {tradeSignals.length}</Text>
              </View>
            </Card>
            <Card title="Macro Context Rows" subtitle="Rates, dollar, volatility, indices">
              {enableMarketData ? (
                marketRows.length > 0 ? marketRows.map((item) => <MarketRow key={`${item.symbol}-${item.display}`} item={item} />) : <Text style={styles.emptyText}>No market rows available.</Text>
              ) : (
                <Text style={styles.emptyText}>Enable Market Data in Settings to populate this section.</Text>
              )}
            </Card>
          </>
        );
      case 'cryptoTracker':
        return (
          <>
            <Card title="Crypto Stress Monitor" subtitle="Price behavior during geopolitical escalation">
              <View style={styles.row}>
                <Text style={styles.kv}>Crypto assets tracked: {cryptoRows.length}</Text>
                <Text style={styles.kv}>Military surge: {militarySurge.severity.toUpperCase()}</Text>
                <Text style={styles.kv}>High-risk regions: {topRiskRegions.length}</Text>
              </View>
            </Card>
            <Card title="Crypto Tape" subtitle="BTC / ETH / majors">
              {enableMarketData ? (
                cryptoRows.length > 0 ? cryptoRows.map((item) => <MarketRow key={`${item.symbol}-${item.display}`} item={item} />) : <Text style={styles.emptyText}>No crypto rows available.</Text>
              ) : (
                <Text style={styles.emptyText}>Enable Market Data in Settings to populate this section.</Text>
              )}
            </Card>
          </>
        );
      case 'disasterCascade':
        return (
          <>
            <Card title="Disruption Signals" subtitle="Earthquakes, cyber, and conflict-linked disruptions">
              <View style={styles.row}>
                <Text style={styles.kv}>Earthquakes: {quakes.length}</Text>
                <Text style={styles.kv}>Cyber incidents: {cyber.length}</Text>
                <Text style={styles.kv}>Geo-tagged events: {geolocatedNews.length}</Text>
              </View>
            </Card>
            <Card title="Humanitarian Impact Model" subtitle="Secondary impact pressure estimate">
              <View style={styles.row}>
                <Text style={styles.kv}>Primary hazards: {quakes.length + cyber.length}</Text>
                <Text style={styles.kv}>At-risk regions: {topRiskRegions.length}</Text>
                <Text style={styles.kv}>Humanitarian stress: {Math.min(100, Math.round((quakes.length * 6) + (cyber.length * 4) + (topRiskRegions.length * 7)))}</Text>
              </View>
            </Card>
            <Card title="Recent Natural/Cyber Events" subtitle="Latest feed from active detectors">
              {[...quakes.slice(0, 4).map((q) => ({
                key: q.id,
                title: `M${q.magnitude.toFixed(1)} ${q.location}`,
                meta: `${q.depth.toFixed(0)}km depth · ${q.date}`,
              })), ...cyber.slice(0, 4).map((c) => ({
                key: c.id,
                title: `${c.name} · ${c.severity.toUpperCase()}`,
                meta: `${c.type} · ${c.date}`,
              }))].map((row) => (
                <View key={row.key} style={styles.newsRow}>
                  <Text style={styles.newsTitle}>{row.title}</Text>
                  <Text style={styles.newsMeta}>{row.meta}</Text>
                </View>
              ))}
              {quakes.length + cyber.length === 0 ? <Text style={styles.emptyText}>No natural/cyber events available.</Text> : null}
            </Card>
          </>
        );
      case 'climateAnomalies':
        return (
          <>
            <Card title="Climate Anomaly Watch" subtitle="Extreme-weather and climate-conflict coupling">
              <View style={styles.row}>
                <Text style={styles.kv}>Climate-tagged signals: {climateSignals.length}</Text>
                <Text style={styles.kv}>Earthquake events: {quakes.length}</Text>
                <Text style={styles.kv}>High-risk regions: {topRiskRegions.length}</Text>
              </View>
            </Card>
            <Card title="Map-Layer Coupling" subtitle="Linked with active weather/earthquake map layers">
              <View style={styles.row}>
                <Text style={styles.kv}>Climate-to-map links: {Math.min(99, climateSignals.length * 6 + quakes.length * 3)}</Text>
                <Text style={styles.kv}>Conflict coupling score: {Math.min(99, Math.round((climateSignals.length * 5) + (topRiskRegions.length * 6)))}</Text>
              </View>
            </Card>
            <Card title="Recent Climate Signals" subtitle="Latest climate-linked intelligence headlines">
              {climateSignals.length > 0 ? climateSignals.slice(0, 6).map((item) => (
                <View key={item.link} style={styles.newsRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>{item.source} · {new Date(item.pubDate).toISOString()}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No elevated climate anomalies in the feed window.</Text>}
            </Card>
          </>
        );
      case 'airlineIntelligence':
        return (
          <>
            <Card title="Airspace Intelligence" subtitle="Airline disruption, NOTAM-like and route risk signals">
              <View style={styles.row}>
                <Text style={styles.kv}>Aviation-tagged signals: {airlineSignals.length}</Text>
                <Text style={styles.kv}>Military surge severity: {militarySurge.severity.toUpperCase()}</Text>
                <Text style={styles.kv}>Geo-tagged events: {geolocatedNews.length}</Text>
              </View>
            </Card>
            <Card title="Airspace Risk Coupling" subtitle="No-fly and disruption pressure linked to map context">
              <View style={styles.row}>
                <Text style={styles.kv}>Airspace disruption score: {Math.min(100, Math.round((airlineSignals.length * 12) + (militarySurge.severity === 'high' ? 18 : militarySurge.severity === 'elevated' ? 10 : 4)))}</Text>
                <Text style={styles.kv}>No-fly pressure proxy: {Math.min(100, Math.round((topRiskRegions.length * 9) + (airlineSignals.length * 5)))}</Text>
              </View>
            </Card>
            <Card title="Latest Aviation Signals" subtitle="Route closures and disruption narratives">
              {airlineSignals.length > 0 ? airlineSignals.slice(0, 6).map((item) => (
                <View key={item.link} style={styles.newsRow}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>{item.source} · {new Date(item.pubDate).toISOString()}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No active airline disruption signals detected.</Text>}
            </Card>
          </>
        );
      case 'liveWebcams':
        return (
          <>
            <Card title="Geo Watchpoints" subtitle="Feed-derived live watchpoint candidates by region">
              <View style={styles.row}>
                <Text style={styles.kv}>Watchpoints: {webcams.length}</Text>
                <Text style={styles.kv}>Hotspots modeled: {hotspots.length}</Text>
                <Text style={styles.kv}>Correlated infra events: {correlatedInfrastructure.length}</Text>
              </View>
            </Card>
            <Card title="Camera Grid" subtitle="Tap for fullscreen stream; long-view map coupling">
              {webcamRegionSummary.length > 0 ? (
                <View style={styles.row}>
                  {webcamRegionSummary.map((entry) => (
                    <Text key={entry.region} style={styles.kv}>{entry.region}: {entry.count}</Text>
                  ))}
                </View>
              ) : null}
              {webcams.length > 0 ? webcams.map((item) => (
                <View key={item.id} style={styles.webcamCard}>
                  <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.newsMeta}>
                    {item.source} · {item.region} · {(item.lat ?? 0).toFixed(2)}, {(item.lon ?? 0).toFixed(2)}
                  </Text>
                  {item.isYouTube ? <Text style={styles.webcamLiveTag}>YouTube Live</Text> : null}
                  <View style={styles.webcamActions}>
                    <TouchableOpacity style={styles.webcamBtn} onPress={() => setSelectedWebcam(item)}>
                      <Text style={styles.webcamBtnText}>{item.isYouTube ? 'Play live' : 'Open stream'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.webcamBtn} onPress={() => openMapAt(item.lat, item.lon)}>
                      <Text style={styles.webcamBtnText}>Open on map</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )) : <Text style={styles.emptyText}>No geo-tagged watchpoint candidates available.</Text>}
            </Card>
          </>
        );
      case 'predictions':
        return (
          <>
            <Card title="Forecast Candidates" subtitle="Hotspots with highest escalation scores">
              {predictedHotspots.length > 0 ? predictedHotspots.map((hotspot) => (
                <View key={hotspot.id} style={styles.newsRow}>
                  <Text style={styles.newsTitle}>{hotspot.name} · {hotspot.level?.toUpperCase() ?? 'LOW'}</Text>
                  <Text style={styles.newsMeta}>Score {Math.round(hotspot.escalationScore ?? 0)} · trend {hotspot.escalationTrend ?? 'stable'}</Text>
                </View>
              )) : <Text style={styles.emptyText}>No hotspots available for forecasting.</Text>}
            </Card>
            <Card title="Prediction Inputs" subtitle="Signals feeding forecast confidence">
              <View style={styles.row}>
                <Text style={styles.kv}>Military surge severity: {militarySurge.severity.toUpperCase()}</Text>
                <Text style={styles.kv}>Correlated infra events: {correlatedInfrastructure.length}</Text>
                <Text style={styles.kv}>Risk regions modeled: {topRiskRegions.length}</Text>
                <Text style={styles.kv}>Forecast confidence: {forecastConfidence}%</Text>
              </View>
            </Card>
            <Card title="Forecast Horizon" subtitle="Near-term and mid-term scenarios">
              <View style={styles.row}>
                <Text style={styles.kv}>72h escalation probability: {Math.min(95, Math.round((forecastConfidence * 0.82) + 6))}%</Text>
                <Text style={styles.kv}>7d disruption probability: {Math.min(95, Math.round((forecastConfidence * 0.74) + 10))}%</Text>
                <Text style={styles.kv}>Model confidence band: ±{Math.max(5, 100 - forecastConfidence)}%</Text>
              </View>
            </Card>
          </>
        );
      default:
        return null;
    }
  }, [
    chokepointEvents,
    climateSignals,
    commodities.length,
    correlatedInfrastructure,
    crypto.length,
    cryptoRows,
    cyber,
    energyRows,
    energySignals,
    enableMarketData,
    forecastConfidence,
    geolocatedNews.length,
    hotspots,
    indexRows,
    macroRows,
    marketRows,
    metalsRows,
    militarySurge,
    activeModuleId,
    predictedHotspots,
    quakes,
    supplySignals,
    topRiskRegions,
    tradeSignals,
    webcams,
    webcamRegionSummary,
    airlineSignals,
  ]);

  if (!module) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
        <ScreenHeader title="Intelligence Module" />
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Module not found.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
      <ScreenHeader title={module.title} showLiveIndicator />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
        <Card title={module.title} subtitle={module.subtitle}>
          <View style={styles.row}>
            <Text style={styles.kv}>News signals: {topNews.length}</Text>
            <Text style={styles.kv}>Hotspots: {hotspots.length}</Text>
            <Text style={styles.kv}>Cyber events: {cyber.length}</Text>
            <Text style={styles.kv}>Earthquakes: {quakes.length}</Text>
          </View>
        </Card>

        {moduleCards}

        <Card title="Market Context" subtitle="Shared market data backing this module">
          {enableMarketData ? (
            marketRows.length > 0 ? marketRows.map((item) => <MarketRow key={`${item.symbol}-${item.display}`} item={item} />) : <Text style={styles.emptyText}>No market rows available.</Text>
          ) : (
            <Text style={styles.emptyText}>Enable Market Data in Settings to populate this section.</Text>
          )}
        </Card>

        <Card title="Recent Intelligence Headlines" subtitle="Top live feed items">
          {topNews.length > 0 ? topNews.map((item) => (
            <View key={item.link} style={styles.newsRow}>
              <Text style={styles.newsTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.newsMeta}>{item.source} · {new Date(item.pubDate).toISOString()}</Text>
            </View>
          )) : <Text style={styles.emptyText}>No headlines available yet.</Text>}
        </Card>
      </ScrollView>

      <Modal visible={Boolean(selectedWebcam)} animationType="slide" onRequestClose={closeWebcamModal}>
        <View style={styles.webcamModalRoot}>
          <View style={styles.webcamModalHeader}>
            <Text style={styles.webcamModalTitle}>{selectedWebcam?.isYouTube ? 'YouTube Live Webcam' : 'Live Webcam'}</Text>
            <TouchableOpacity style={styles.webcamBtn} onPress={closeWebcamModal}>
              <Text style={styles.webcamBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
          {selectedWebcam ? (
            <WebView
              source={{ uri: selectedWebcam.streamUrl }}
              style={styles.webcamModalWebView}
              allowsInlineMediaPlayback
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              domStorageEnabled
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.void,
  },
  row: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    gap: SPACING.xs,
  },
  kv: {
    ...typography.labelM,
    color: colors.textPrimary,
    fontFamily: 'monospace',
    fontSize: 13,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  newsRow: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.ash,
  },
  newsTitle: {
    ...typography.bodyM,
    color: colors.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  newsMeta: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 4,
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 16,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...typography.bodyM,
    color: colors.textMuted,
    padding: SPACING.base,
  },
  webcamCard: {
    marginHorizontal: SPACING.base,
    marginVertical: SPACING.xs,
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: colors.ash,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 10,
  },
  webcamActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  webcamLiveTag: {
    ...typography.micro,
    color: colors.plasma,
    marginTop: 4,
    fontFamily: 'monospace',
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  webcamBtn: {
    borderWidth: 1,
    borderColor: colors.plasmaGlow,
    borderRadius: 8,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    backgroundColor: colors.plasmaFaint,
  },
  webcamBtnText: {
    ...typography.micro,
    color: colors.plasma,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  webcamModalRoot: {
    flex: 1,
    backgroundColor: colors.void,
  },
  webcamModalHeader: {
    paddingTop: 20,
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.ash,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  webcamModalTitle: {
    ...typography.labelM,
    color: colors.textPrimary,
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  webcamModalWebView: {
    flex: 1,
    backgroundColor: colors.void,
  },
});
