import type { EventCategory, ThreatClassification, ThreatLevel } from '@/types';
import { normalizeText } from './textUtils';

export const THREAT_COLORS: Record<ThreatLevel, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  info: '#3b82f6',
};

type KeywordBucket = {
  level: ThreatLevel;
  category: EventCategory;
  keywords: string[];
};

const KEYWORD_BUCKETS: KeywordBucket[] = [
  {
    level: 'critical',
    category: 'conflict',
    keywords: ['war declared', 'invasion', 'airstrike', 'missile strike', 'mass casualty'],
  },
  {
    level: 'high',
    category: 'military',
    keywords: ['troop mobilization', 'carrier group', 'military buildup', 'naval exercise'],
  },
  {
    level: 'high',
    category: 'cyber',
    keywords: ['critical vulnerability', 'state-backed attack', 'ransomware campaign', 'zero day'],
  },
  {
    level: 'medium',
    category: 'protest',
    keywords: ['protest', 'riot', 'demonstration', 'clash'],
  },
  {
    level: 'medium',
    category: 'economic',
    keywords: ['sanctions', 'trade ban', 'debt crisis', 'capital controls'],
  },
  {
    level: 'low',
    category: 'general',
    keywords: ['statement', 'meeting', 'talks', 'summit'],
  },
];

const SCORE_BY_LEVEL: Record<ThreatLevel, number> = {
  critical: 0.9,
  high: 0.75,
  medium: 0.55,
  low: 0.35,
  info: 0.2,
};

export const classifyByKeyword = (headline: string): ThreatClassification => {
  const normalized = normalizeText(headline);
  let best: ThreatClassification = {
    level: 'info',
    category: 'general',
    confidence: SCORE_BY_LEVEL.info,
    source: 'keyword',
    matchedKeywords: [],
  };

  for (const bucket of KEYWORD_BUCKETS) {
    const matchedKeywords = bucket.keywords.filter((keyword) => normalized.includes(keyword));
    if (matchedKeywords.length === 0) {
      continue;
    }

    const confidence = Math.min(0.98, SCORE_BY_LEVEL[bucket.level] + matchedKeywords.length * 0.03);
    if (confidence > best.confidence) {
      best = {
        level: bucket.level,
        category: bucket.category,
        confidence,
        source: 'keyword',
        matchedKeywords,
      };
    }
  }

  return best;
};
