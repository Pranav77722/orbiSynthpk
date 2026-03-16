/**
 * Design tokens for World Monitor Mobile.
 * Replaces CSS custom properties (--bg-primary, --text-primary, etc.) from
 * the web app's main.css / base-layer.css with RN StyleSheet-friendly values.
 */

export const COLORS = {
  // Base surface hierarchy
  bgPrimary:   '#0a0b0d',
  bgSecondary: '#111318',
  bgTertiary:  '#1a1d24',
  bgCard:      '#161920',
  bgElevated:  '#1e2129',

  // Borders
  border:      '#2a2d37',
  borderDim:   '#1e2130',

  // Text hierarchy
  textPrimary:   '#e8eaf0',
  textSecondary: '#9ca3af',
  textDim:       '#6b7280',
  textMuted:     '#4b5563',

  // Accent colors
  accentPrimary: '#ef4444',  // red (geopolitical / alert)
  accentBlue:    '#3b82f6',
  accentGreen:   '#22c55e',
  accentOrange:  '#f97316',
  accentYellow:  '#eab308',
  accentPurple:  '#a855f7',
  accentCyan:    '#06b6d4',

  // Threat levels (matches ThreatLevel type)
  threatCritical: '#ef4444',
  threatHigh:     '#f97316',
  threatMedium:   '#eab308',
  threatLow:      '#22c55e',
  threatInfo:     '#3b82f6',

  // Positive (happy variant)
  positive:    '#22c55e',
  positiveLight: '#4ade80',

  // Status
  online:  '#22c55e',
  warning: '#eab308',
  error:   '#ef4444',
  offline: '#6b7280',

  // Transparent overlays
  overlay: 'rgba(0,0,0,0.6)',
  scrim:   'rgba(10,11,13,0.85)',
} as const;

export type ColorToken = keyof typeof COLORS;

export const TYPOGRAPHY = {
  // Font sizes
  xs:   10,
  sm:   12,
  base: 14,
  md:   16,
  lg:   18,
  xl:   20,
  '2xl': 24,
  '3xl': 28,

  // Line heights
  tight:   1.2,
  normal:  1.4,
  relaxed: 1.6,

  // Font weights (RN uses string weights)
  light:     '300' as const,
  regular:   '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
  extrabold: '800' as const,
} as const;

export const SPACING = {
  xs:  4,
  sm:  8,
  md:  12,
  base: 16,
  lg:  20,
  xl:  24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
} as const;

export const RADIUS = {
  sm:  4,
  md:  8,
  lg:  12,
  xl:  16,
  full: 9999,
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
} as const;
