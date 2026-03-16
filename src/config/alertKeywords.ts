/**
 * Alert keywords for breaking news detection.
 * Ported from src/config/feeds.ts ALERT_KEYWORDS.
 */

export const ALERT_KEYWORDS: string[] = [
  'breaking', 'urgent', 'flash', 'alert', 'emergency', 'developing',
  'just in', 'breaking news', 'latest', 'update',
  'attack', 'explosion', 'airstrike', 'missile', 'strike',
  'killed', 'dead', 'casualties', 'wounded',
  'coup', 'invasion', 'war declared', 'ceasefire violated',
  'nuclear', 'chemical weapon', 'biological weapon',
  'tsunami', 'earthquake magnitude', 'major quake',
  'cyberattack', 'ransomware attack', 'data breach',
];

export const ALERT_EXCLUSIONS: string[] = [
  'drill', 'exercise', 'simulation', 'test', 'practice',
  'anniversary', 'memorial', 'historical', 'archive',
  'fiction', 'movie', 'series', 'game',
];
