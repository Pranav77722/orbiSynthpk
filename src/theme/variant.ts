/**
 * Variant-aware theme helper.
 * Returns accent color overrides for the active variant.
 */

import type { AppVariant } from '@/types';
import { COLORS } from './tokens';

export interface VariantTheme {
  accent: string;
  tabBarActive: string;
  headerBg: string;
}

const VARIANT_THEMES: Record<AppVariant, VariantTheme> = {
  full:    { accent: COLORS.accentPrimary, tabBarActive: COLORS.accentPrimary, headerBg: COLORS.bgSecondary },
  tech:    { accent: COLORS.accentBlue,   tabBarActive: COLORS.accentBlue,   headerBg: COLORS.bgSecondary },
  finance: { accent: COLORS.accentGreen,  tabBarActive: COLORS.accentGreen,  headerBg: COLORS.bgSecondary },
  happy:   { accent: COLORS.accentPurple, tabBarActive: COLORS.accentPurple, headerBg: COLORS.bgSecondary },
};

export function getVariantTheme(variant: AppVariant): VariantTheme {
  return VARIANT_THEMES[variant];
}
