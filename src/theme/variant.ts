/**
 * Variant-aware theme helper.
 * Returns accent color overrides for the active variant.
 */

import type { AppVariant } from '@/types';
import { COLORS } from './tokens';
import { getVariantConfig } from '@/config/variants';
import { useAppTheme } from './ThemeContext';

export interface VariantTheme {
  accent: string;
  tabBarActive: string;
  headerBg: string;
}

export function getVariantTheme(variant: AppVariant): VariantTheme {
  const accent = getVariantConfig(variant).accentColor;
  return {
    accent,
    tabBarActive: accent,
    headerBg: COLORS.bgPrimary,
  };
}

export function useVariantTheme(variant: AppVariant): VariantTheme {
  const { accentColor } = useAppTheme();
  const fallback = getVariantTheme(variant);
  return {
    ...fallback,
    accent: accentColor || fallback.accent,
    tabBarActive: accentColor || fallback.tabBarActive,
  };
}
