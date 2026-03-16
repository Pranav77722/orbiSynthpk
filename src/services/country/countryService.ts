/**
 * Country intelligence service.
 * Aggregates country-level intelligence: CII score, top news, signals, AI brief.
 *
 * Calls the existing Vercel endpoints:
 * - GET /api/intelligence/v1/risk-scores → CachedRiskScores
 * - GET /api/intelligence/v1/country?code=XX → country detail
 * - POST /api/news/v1/summarize → AI brief (via summarization chain)
 */

import { apiGet, apiPost } from '@/api/client';
import type { CountryIntelligence, CountrySignals, EconomicIndicator, EscalationTrend, StrategicRisk } from '@/types';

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

export interface ApiCountryDetail {
  code: string;
  name: string;
  instabilityScore: number;
  instabilityTrend: 'rising' | 'stable' | 'falling';
  signals: CountrySignals;
  topHeadlines: Array<{
    source: string;
    title: string;
    link: string;
    publishedAt: number;
    isAlert: boolean;
  }>;
  economicIndicators: Array<{
    label: string;
    value: string | number;
    change?: number;
    source?: string;
  }>;
}

// ── Service functions ──────────────────────────────────────────────────────

export async function fetchRiskScores(): Promise<ApiRiskScores> {
  return apiGet<ApiRiskScores>('/api/intelligence/v1/risk-scores');
}

export async function fetchCountryDetail(countryCode: string): Promise<ApiCountryDetail> {
  return apiGet<ApiCountryDetail>(`/api/intelligence/v1/country?code=${countryCode}`);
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
  const detail = await fetchCountryDetail(countryCode);

  return {
    code: detail.code,
    name: detail.name,
    instabilityScore: detail.instabilityScore,
    instabilityTrend: detail.instabilityTrend,
    signals: detail.signals,
    topHeadlines: detail.topHeadlines.map((h) => ({
      source: h.source,
      title: h.title,
      link: h.link,
      pubDate: new Date(h.publishedAt * 1000).toISOString(),
      isAlert: h.isAlert,
    })),
    economicIndicators: detail.economicIndicators,
  };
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

export function getCountryByCode(code: string): CountryEntry | undefined {
  return CURATED_COUNTRIES.find((c) => c.code === code);
}

/** Search countries by name or any alias */
export function searchCountries(query: string): CountryEntry[] {
  const q = query.toLowerCase().trim();
  if (!q) return CURATED_COUNTRIES;
  return CURATED_COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.searchAliases?.some((alias) => alias.includes(q)),
  );
}
