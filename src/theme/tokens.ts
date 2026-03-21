import { colors } from './colors';
import { typography } from './typography';
import { spacing, radius } from './spacing';
import { shadows } from './shadows';

export const COLORS = {
  bgPrimary: colors.void,
  bgSecondary: colors.obsidian,
  bgTertiary: colors.graphite,
  bgCard: colors.obsidian,
  bgElevated: colors.graphite,

  border: colors.ash,
  borderDim: colors.carbon,

  textPrimary: colors.textPrimary,
  textSecondary: colors.textSecondary,
  textDim: colors.textMuted,
  textMuted: colors.textMuted,

  accentPrimary: colors.plasma,
  accentBlue: colors.info,
  accentGreen: colors.low,
  accentOrange: colors.high,
  accentYellow: colors.medium,
  accentPurple: colors.techPulse,
  accentCyan: colors.plasma,

  threatCritical: colors.critical,
  threatHigh: colors.high,
  threatMedium: colors.medium,
  threatLow: colors.low,
  threatInfo: colors.info,

  positive: colors.low,
  positiveLight: '#4ADE80',

  online: colors.liveGreen,
  warning: colors.medium,
  error: colors.critical,
  offline: colors.smoke,

  overlay: 'rgba(0,0,0,0.6)',
  scrim: 'rgba(0,0,0,0.85)',
} as const;

export type ColorToken = keyof typeof COLORS;

export const TYPOGRAPHY = {
  xs: typography.micro.fontSize,
  sm: typography.bodyS.fontSize,
  base: typography.bodyM.fontSize,
  md: typography.bodyL.fontSize,
  lg: typography.headlineL.fontSize,
  xl: typography.displayL.fontSize,
  '2xl': typography.dataL.fontSize,
  '3xl': typography.dataXL.fontSize,

  tight: 1.2,
  normal: 1.4,
  relaxed: 1.6,

  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,

  fonts: typography,
} as const;

export const SPACING = {
  xs: spacing.xs,
  sm: spacing.sm,
  md: spacing.md,
  base: spacing.lg,
  lg: spacing.xl,
  xl: spacing.xxl,
  '2xl': spacing.xxxl,
  '3xl': spacing.page,
  '4xl': spacing.page + spacing.md,
} as const;

export const RADIUS = {
  sm: radius.xs,
  md: radius.sm,
  lg: radius.md,
  xl: radius.lg,
  full: radius.full,
} as const;

export const SHADOWS = {
  sm: shadows.card,
  md: shadows.panel,
  lg: shadows.modal,
} as const;
