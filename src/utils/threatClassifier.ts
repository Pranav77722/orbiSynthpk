/**
 * Threat keyword classifier — ported from src/services/threat-classifier.ts.
 * This logic is pure JS (no DOM/browser dependency) so it's fully reusable.
 */

export type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type EventCategory =
  | 'conflict' | 'protest' | 'disaster' | 'diplomatic' | 'economic'
  | 'terrorism' | 'cyber' | 'health' | 'environmental' | 'military'
  | 'crime' | 'infrastructure' | 'tech' | 'general';

export interface ThreatClassification {
  level: ThreatLevel;
  category: EventCategory;
  confidence: number;
  source: 'keyword' | 'ml' | 'llm';
}

export const THREAT_PRIORITY: Record<ThreatLevel, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

export const THREAT_COLORS: Record<ThreatLevel, string> = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#eab308',
  low:      '#22c55e',
  info:     '#3b82f6',
};

// ── Keyword maps (ported verbatim from web app) ───────────────────────────

type KeywordMap = Record<string, EventCategory>;

const CRITICAL_KEYWORDS: KeywordMap = {
  'nuclear strike': 'military', 'nuclear attack': 'military', 'nuclear war': 'military',
  'invasion': 'conflict', 'declaration of war': 'conflict', 'declares war': 'conflict',
  'all-out war': 'conflict', 'full-scale war': 'conflict', 'martial law': 'military',
  'coup': 'military', 'coup attempt': 'military', 'genocide': 'conflict',
  'ethnic cleansing': 'conflict', 'chemical attack': 'terrorism', 'biological attack': 'terrorism',
  'dirty bomb': 'terrorism', 'mass casualty': 'conflict', 'massive strikes': 'military',
  'full-scale invasion': 'conflict', 'nuclear launch': 'military', 'nuclear detonation': 'military',
};

const HIGH_KEYWORDS: KeywordMap = {
  'airstrike': 'military', 'air strike': 'military', 'drone strike': 'military',
  'missile strike': 'military', 'bombing': 'military', 'explosion': 'conflict',
  'terror attack': 'terrorism', 'terrorist attack': 'terrorism', 'car bomb': 'terrorism',
  'hostage': 'terrorism', 'kidnapping': 'crime', 'assassination': 'conflict',
  'warship': 'military', 'aircraft carrier': 'military', 'hypersonic': 'military',
  'missile launch': 'military', 'rocket fire': 'military', 'ceasefire': 'conflict',
  'peace deal': 'diplomatic', 'sanctions': 'economic', 'embargo': 'economic',
  'financial crisis': 'economic', 'market crash': 'economic', 'cyberattack': 'cyber',
  'ransomware': 'cyber', 'data breach': 'cyber', 'critical infrastructure attack': 'infrastructure',
  'tsunami': 'disaster', 'major earthquake': 'disaster', 'volcano eruption': 'disaster',
  'hurricane': 'disaster', 'catastrophic flood': 'disaster',
};

const MEDIUM_KEYWORDS: KeywordMap = {
  'protest': 'protest', 'riot': 'protest', 'demonstration': 'protest',
  'strike': 'protest', 'unrest': 'protest', 'clashes': 'conflict',
  'military exercise': 'military', 'naval exercise': 'military', 'military drills': 'military',
  'diplomatic tension': 'diplomatic', 'expelled diplomat': 'diplomatic', 'trade war': 'economic',
  'inflation': 'economic', 'recession': 'economic', 'power outage': 'infrastructure',
  'earthquake': 'disaster', 'wildfire': 'disaster', 'flood': 'disaster',
  'heatwave': 'environmental', 'climate emergency': 'environmental',
  'hacking': 'cyber', 'cyber incident': 'cyber', 'vulnerability': 'cyber',
};

const LOW_KEYWORDS: KeywordMap = {
  'election': 'diplomatic', 'vote': 'diplomatic', 'parliament': 'diplomatic',
  'meeting': 'diplomatic', 'summit': 'diplomatic', 'talks': 'diplomatic',
  'agreement': 'diplomatic', 'deal': 'diplomatic', 'treaty': 'diplomatic',
  'economic growth': 'economic', 'gdp': 'economic', 'unemployment': 'economic',
  'tech layoffs': 'tech', 'acquisition': 'tech', 'startup': 'tech',
};

function matchesKeyword(title: string, keywords: KeywordMap): { matched: boolean; category: EventCategory | null } {
  const lower = title.toLowerCase();
  for (const [kw, cat] of Object.entries(keywords)) {
    if (lower.includes(kw)) return { matched: true, category: cat };
  }
  return { matched: false, category: null };
}

export function classifyByKeyword(title: string): ThreatClassification | null {
  const critMatch = matchesKeyword(title, CRITICAL_KEYWORDS);
  if (critMatch.matched) {
    return { level: 'critical', category: critMatch.category!, confidence: 0.9, source: 'keyword' };
  }
  const highMatch = matchesKeyword(title, HIGH_KEYWORDS);
  if (highMatch.matched) {
    return { level: 'high', category: highMatch.category!, confidence: 0.8, source: 'keyword' };
  }
  const medMatch = matchesKeyword(title, MEDIUM_KEYWORDS);
  if (medMatch.matched) {
    return { level: 'medium', category: medMatch.category!, confidence: 0.7, source: 'keyword' };
  }
  const lowMatch = matchesKeyword(title, LOW_KEYWORDS);
  if (lowMatch.matched) {
    return { level: 'low', category: lowMatch.category!, confidence: 0.6, source: 'keyword' };
  }
  return null;
}
