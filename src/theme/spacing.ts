export const spacing = {
  px: 1,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
  page: 48,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const layout = {
  screenPaddingH: spacing.lg,
  cardPaddingH: spacing.md,
  cardPaddingV: spacing.md,
  panelGap: spacing.md,
} as const;
