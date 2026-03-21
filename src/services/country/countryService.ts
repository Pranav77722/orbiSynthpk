/**
 * Country intelligence service.
 * Aggregates country-level intelligence: CII score, top news, signals, AI brief.
 *
 * Calls the existing Vercel endpoints:
 * - GET /api/intelligence/v1/risk-scores → CachedRiskScores
 * - GET /api/intelligence/v1/country?code=XX → country detail
 * - POST /api/news/v1/summarize → AI brief (via summarization chain)
 */

import { apiGet } from '@/api/client';
import type { CountryIntelligence, CountrySignals, EscalationTrend, StrategicRisk } from '@/types';
import { fetchAllNews } from '@/services/news/newsService';
import { STRATEGIC_HUBS } from '@/data';

// ── API response types ─────────────────────────────────────────────────────

export interface ApiRiskScores {
  scores: ApiCountryRisk[];
  generatedAt: string;
}

interface ApiCountryRisk {
  code: string;
  name: string;
  score: number;
  trend: EscalationTrend;
  components: {
    unrest: number;
    conflict: number;
    security: number;
    information: number;
  };
}

interface ApiRiskScoresResponse {
  ciiScores: Array<{
    region: string;
    staticBaseline: number;
    dynamicScore: number;
    combinedScore: number;
    trend: string;
    components?: {
      newsActivity?: number;
      ciiContribution?: number;
      geoConvergence?: number;
      militaryActivity?: number;
    };
  }>;
  strategicRisks: Array<{
    region: string;
    level: string;
    score: number;
    factors: string[];
    trend: string;
  }>;
}

interface ApiCountryBriefResponse {
  countryCode: string;
  countryName: string;
  brief: string;
  model: string;
  generatedAt: number;
}

// ── Service functions ──────────────────────────────────────────────────────

export async function fetchRiskScores(): Promise<ApiRiskScores> {
  try {
    const response = await apiGet<ApiRiskScoresResponse>('/api/intelligence/v1/get-risk-scores');
    const scoreMap = new Map<string, number>(
      response.ciiScores.map((entry) => [entry.region, entry.combinedScore]),
    );

    const scores = CURATED_COUNTRIES
      .map((country) => {
        const combinedScore = scoreMap.get(country.code) ?? country.baselineRisk;
        const cii = response.ciiScores.find((entry) => entry.region === country.code);
        const unrest = cii?.components?.ciiContribution ?? combinedScore * 0.35;
        const conflict = cii?.components?.geoConvergence ?? combinedScore * 0.3;
        const security = cii?.components?.militaryActivity ?? combinedScore * 0.2;
        const information = cii?.components?.newsActivity ?? combinedScore * 0.15;
        return {
          code: country.code,
          name: country.name,
          score: Math.round(combinedScore),
          trend: toEscalationTrend(cii?.trend),
          components: {
            unrest: Math.round(unrest),
            conflict: Math.round(conflict),
            security: Math.round(security),
            information: Math.round(information),
          },
        } satisfies ApiCountryRisk;
      })
      .sort((a, b) => b.score - a.score);

    return {
      scores,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[countryService] fetchRiskScores failed, using fallback:', error);
    const scores = CURATED_COUNTRIES
      .map((country) => {
        const score = country.baselineRisk;
        return {
          code: country.code,
          name: country.name,
          score,
          trend: baselineTrend(score),
          components: {
            unrest: Math.round(score * 0.35),
            conflict: Math.round(score * 0.3),
            security: Math.round(score * 0.2),
            information: Math.round(score * 0.15),
          },
        };
      })
      .sort((a, b) => b.score - a.score);

    return {
      scores,
      generatedAt: new Date().toISOString(),
    };
  }
}

export async function fetchCountryDetail(countryCode: string): Promise<CountryIntelligence> {
  const normalizedCode = countryCode.toUpperCase();
  const country = getCountryByCode(normalizedCode) ?? {
    code: normalizedCode,
    name: normalizedCode,
    baselineRisk: 40,
    searchAliases: [],
  };

  try {
    const [briefResponse, scores] = await Promise.all([
      apiGet<ApiCountryBriefResponse>(`/api/intelligence/v1/get-country-intel-brief?country_code=${encodeURIComponent(normalizedCode)}`),
      fetchRiskScores(),
    ]);

    const matchedRisk = scores.scores.find((entry) => entry.code === normalizedCode);
    const instabilityScore = matchedRisk?.score ?? country.baselineRisk;
    const topHeadlines = await fetchCountryHeadlines(country, normalizedCode);
    const signals = buildSignalsFromHeadlines(topHeadlines);

    return {
      code: normalizedCode,
      name: briefResponse.countryName || country.name,
      instabilityScore,
      instabilityTrend: toInstabilityTrend(matchedRisk?.trend),
      signals,
      topHeadlines,
      brief: briefResponse.brief || undefined,
      briefProvider: briefResponse.model || undefined,
      briefGeneratedAt: briefResponse.generatedAt
        ? new Date(briefResponse.generatedAt).toISOString()
        : undefined,
      economicIndicators: [
        { label: 'Risk Index', value: instabilityScore, source: 'get-risk-scores' },
        { label: 'Signal Count', value: topHeadlines.length, source: 'news correlation' },
      ],
    };
  } catch (error) {
    console.error('[countryService] fetchCountryDetail failed, using fallback:', error);
    const baseline = country.baselineRisk;
    const topHeadlines = await fetchCountryHeadlines(country, normalizedCode);

    return {
      code: country.code,
      name: country.name,
      instabilityScore: baseline,
      instabilityTrend: baseline >= 55 ? 'rising' : baseline <= 20 ? 'falling' : 'stable',
      signals: topHeadlines.length > 0 ? buildSignalsFromHeadlines(topHeadlines) : buildBaselineSignals(baseline),
      topHeadlines,
      economicIndicators: [
        { label: 'Risk Baseline', value: baseline, source: 'Local model' },
        { label: 'Data Mode', value: 'Offline fallback', source: 'On-device' },
      ],
    };
  }
}

export async function fetchCountryStrategicRisks(): Promise<StrategicRisk[]> {
  const scores = await fetchRiskScores();
  return scores.scores.map((s) => ({
    country: s.name,
    countryCode: s.code,
    overallRisk: s.score,
    components: {
      military:  s.components.security,
      economic:  s.components.information,
      political: s.components.unrest,
      cyber:     s.components.conflict,
    },
    trend: s.trend,
  }));
}

/**
 * Assemble full CountryIntelligence from the country detail endpoint.
 */
export async function fetchCountryIntelligence(countryCode: string): Promise<CountryIntelligence> {
  return fetchCountryDetail(countryCode);
}

// ── Country list (curated, from config) ────────────────────────────────────

export interface CountryEntry {
  code: string;
  name: string;
  baselineRisk: number;
  /** Additional search terms that resolve to this country */
  searchAliases?: string[];
}

/**
 * Curated country list ported from worldmonitor/src/config/countries.ts.
 * Includes scoring keywords as searchAliases for full-text search on the
 * Countries screen.  Ordered by descending baseline risk for default display.
 */
export const CURATED_COUNTRIES: CountryEntry[] = [
  { code: 'AF', name: 'Afghanistan',        baselineRisk: 85, searchAliases: ['afghanistan', 'afghan', 'kabul', 'taliban'] },
  { code: 'SD', name: 'Sudan',              baselineRisk: 80, searchAliases: ['sudan', 'sudanese', 'khartoum', 'rsf', 'saf'] },
  { code: 'SO', name: 'Somalia',            baselineRisk: 80, searchAliases: ['somalia', 'somali', 'mogadishu', 'al-shabaab'] },
  { code: 'YE', name: 'Yemen',              baselineRisk: 75, searchAliases: ['yemen', 'houthi', 'sanaa'] },
  { code: 'SY', name: 'Syria',              baselineRisk: 70, searchAliases: ['syria', 'syrian', 'damascus', 'assad', 'hts'] },
  { code: 'LB', name: 'Lebanon',            baselineRisk: 65, searchAliases: ['lebanon', 'lebanese', 'beirut', 'hezbollah'] },
  { code: 'MM', name: 'Myanmar',            baselineRisk: 65, searchAliases: ['myanmar', 'burmese', 'burma', 'rangoon', 'tatmadaw'] },
  { code: 'LY', name: 'Libya',              baselineRisk: 60, searchAliases: ['libya', 'libyan', 'tripoli', 'benghazi'] },
  { code: 'UA', name: 'Ukraine',            baselineRisk: 50, searchAliases: ['ukraine', 'ukrainian', 'kyiv', 'zelensky', 'zelenskyy'] },
  { code: 'IL', name: 'Israel',             baselineRisk: 45, searchAliases: ['israel', 'israeli', 'gaza', 'hamas', 'netanyahu', 'idf', 'west bank', 'tel aviv', 'jerusalem'] },
  { code: 'KP', name: 'North Korea',        baselineRisk: 45, searchAliases: ['north korea', 'pyongyang', 'kim jong', 'dprk'] },
  { code: 'IR', name: 'Iran',               baselineRisk: 40, searchAliases: ['iran', 'iranian', 'tehran', 'persian', 'irgc', 'khamenei'] },
  { code: 'MX', name: 'Mexico',             baselineRisk: 40, searchAliases: ['mexico', 'mexican', 'amlo', 'sheinbaum', 'cartel', 'sinaloa', 'jalisco', 'cjng', 'fentanyl'] },
  { code: 'RU', name: 'Russia',             baselineRisk: 35, searchAliases: ['russia', 'russian', 'moscow', 'kremlin', 'putin', 'ukraine war'] },
  { code: 'IQ', name: 'Iraq',               baselineRisk: 35, searchAliases: ['iraq', 'iraqi', 'baghdad', 'isis', 'pmu'] },
  { code: 'PK', name: 'Pakistan',           baselineRisk: 35, searchAliases: ['pakistan', 'pakistani', 'islamabad', 'imran khan'] },
  { code: 'TW', name: 'Taiwan',             baselineRisk: 30, searchAliases: ['taiwan', 'taiwanese', 'taipei', 'taiwan strait', 'pla'] },
  { code: 'TR', name: 'Turkey',             baselineRisk: 25, searchAliases: ['turkey', 'turkish', 'ankara', 'erdogan', 'türkiye'] },
  { code: 'CN', name: 'China',              baselineRisk: 25, searchAliases: ['china', 'chinese', 'beijing', 'xi jinping', 'prc', 'south china sea', 'ccp'] },
  { code: 'SA', name: 'Saudi Arabia',       baselineRisk: 20, searchAliases: ['saudi', 'riyadh', 'mbs', 'aramco', 'opec'] },
  { code: 'IN', name: 'India',              baselineRisk: 20, searchAliases: ['india', 'indian', 'new delhi', 'modi', 'kashmir'] },
  { code: 'ET', name: 'Ethiopia',           baselineRisk: 55, searchAliases: ['ethiopia', 'ethiopian', 'addis ababa', 'tigray', 'amhara'] },
  { code: 'NG', name: 'Nigeria',            baselineRisk: 50, searchAliases: ['nigeria', 'nigerian', 'abuja', 'lagos', 'boko haram'] },
  { code: 'VE', name: 'Venezuela',          baselineRisk: 55, searchAliases: ['venezuela', 'venezuelan', 'caracas', 'maduro'] },
  { code: 'PH', name: 'Philippines',        baselineRisk: 30, searchAliases: ['philippines', 'philippine', 'manila', 'marcos', 'south china sea'] },
  { code: 'KR', name: 'South Korea',        baselineRisk: 15, searchAliases: ['south korea', 'seoul', 'rok', 'korean'] },
  { code: 'EG', name: 'Egypt',              baselineRisk: 15, searchAliases: ['egypt', 'egyptian', 'cairo', 'suez', 'el-sisi'] },
  { code: 'QA', name: 'Qatar',              baselineRisk: 15, searchAliases: ['qatar', 'qatari', 'doha', 'al jazeera'] },
  { code: 'AE', name: 'United Arab Emirates', baselineRisk: 10, searchAliases: ['united arab emirates', 'uae', 'emirati', 'dubai', 'abu dhabi'] },
  { code: 'PL', name: 'Poland',             baselineRisk: 10, searchAliases: ['poland', 'polish', 'warsaw', 'nato eastern flank'] },
  { code: 'FR', name: 'France',             baselineRisk: 10, searchAliases: ['france', 'french', 'paris', 'macron', 'élysée'] },
  { code: 'BR', name: 'Brazil',             baselineRisk: 15, searchAliases: ['brazil', 'brazilian', 'brasilia', 'lula', 'bolsonaro'] },
  { code: 'JP', name: 'Japan',              baselineRisk: 8,  searchAliases: ['japan', 'japanese', 'tokyo', 'kishida', 'jsdf'] },
  { code: 'GB', name: 'United Kingdom',     baselineRisk: 5,  searchAliases: ['united kingdom', 'british', 'london', 'uk', 'starmer', 'parliament'] },
  { code: 'DE', name: 'Germany',            baselineRisk: 5,  searchAliases: ['germany', 'german', 'berlin', 'bundestag', 'merkel', 'scholz'] },
  { code: 'US', name: 'United States',      baselineRisk: 5,  searchAliases: ['united states', 'american', 'washington', 'pentagon', 'white house', 'usa', 'trump', 'biden'] },
];

function baselineTrend(score: number): EscalationTrend {
  if (score >= 75) {return 'escalating';}
  if (score >= 50) {return 'rising';}
  if (score <= 20) {return 'falling';}
  return 'stable';
}

function buildBaselineSignals(score: number): CountrySignals {
  return {
    conflictEvents: score >= 70 ? 4 : score >= 50 ? 3 : score >= 35 ? 2 : score >= 20 ? 1 : 0,
    protests: score >= 65 ? 3 : score >= 45 ? 2 : score >= 25 ? 1 : 0,
    militaryAir: score >= 60 ? 2 : score >= 40 ? 1 : 0,
    militarySea: score >= 55 ? 2 : score >= 35 ? 1 : 0,
    outages: score >= 50 ? 2 : score >= 30 ? 1 : 0,
    earthquakes: 0,
    displaced: score >= 70 ? 2 : score >= 50 ? 1 : 0,
    activeStrikes: score >= 65 ? 2 : score >= 45 ? 1 : 0,
    gpsJammingZones: score >= 75 ? 1 : 0,
  };
}

export function getCountryByCode(code: string): CountryEntry | undefined {
  return CURATED_COUNTRIES.find((c) => c.code === code);
}

/** Search countries by name or any alias */
export function searchCountries(query: string): CountryEntry[] {
  const q = query.toLowerCase().trim();
  if (!q) {return CURATED_COUNTRIES;}
  return CURATED_COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.searchAliases?.some((alias) => alias.includes(q)),
  );
}

async function fetchCountryHeadlines(
  country: CountryEntry,
  normalizedCode: string,
): Promise<CountryIntelligence['topHeadlines']> {
  try {
    const { items } = await fetchAllNews('full', 'en');
    const aliases = [country.name, ...(country.searchAliases ?? [])].map((value) => value.toLowerCase());
    const hubNames = STRATEGIC_HUBS
      .filter((hub) => hub.countryCode === normalizedCode)
      .flatMap((hub) => [hub.name, ...(hub.aliases ?? [])])
      .map((name) => name.toLowerCase());
    const terms = [...aliases, ...hubNames];

    return items
      .filter((item) => {
        const title = item.title.toLowerCase();
        const location = (item.locationName ?? '').toLowerCase();
        return terms.some((term) => title.includes(term) || location.includes(term));
      })
      .slice(0, 8)
      .map((item) => ({
        source: item.source,
        title: item.title,
        link: item.link,
        pubDate: item.pubDate,
        isAlert: item.isAlert,
        locationName: item.locationName,
        threat: item.threat,
      }));
  } catch (fallbackError) {
    console.error('[countryService] fetchCountryHeadlines failed:', fallbackError);
    return [];
  }
}

function toEscalationTrend(trend: string | undefined): EscalationTrend {
  const normalized = (trend ?? '').toUpperCase();
  if (normalized === 'TREND_DIRECTION_RISING') {
    return 'rising';
  }
  if (normalized === 'TREND_DIRECTION_FALLING') {
    return 'falling';
  }
  return 'stable';
}

function toInstabilityTrend(trend: EscalationTrend | undefined): CountryIntelligence['instabilityTrend'] {
  if (trend === 'rising' || trend === 'escalating') {
    return 'rising';
  }
  if (trend === 'falling' || trend === 'de-escalating') {
    return 'falling';
  }
  return 'stable';
}

function buildSignalsFromHeadlines(headlines: CountryIntelligence['topHeadlines']): CountrySignals {
  let conflictEvents = 0;
  let protests = 0;
  let militaryAir = 0;
  let militarySea = 0;
  let outages = 0;
  let earthquakes = 0;

  for (const item of headlines) {
    const text = `${item.title} ${item.locationName ?? ''}`.toLowerCase();
    if (/\b(protest|riot|demonstration)\b/.test(text)) {
      protests += 1;
    }
    if (/\b(strike|attack|clash|conflict|shelling|battle)\b/.test(text)) {
      conflictEvents += 1;
    }
    if (/\b(airstrike|fighter|jet|drone|aviation)\b/.test(text)) {
      militaryAir += 1;
    }
    if (/\b(navy|warship|vessel|fleet|maritime)\b/.test(text)) {
      militarySea += 1;
    }
    if (/\b(outage|blackout|internet down|power cut)\b/.test(text)) {
      outages += 1;
    }
    if (/\b(earthquake|seismic)\b/.test(text)) {
      earthquakes += 1;
    }
  }

  return {
    conflictEvents,
    protests,
    militaryAir,
    militarySea,
    outages,
    earthquakes,
    displaced: 0,
    activeStrikes: conflictEvents,
    gpsJammingZones: 0,
  };
}
