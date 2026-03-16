/**
 * Shared screen header component.
 * Replaces the web app's header bar (variant name + live indicator + search button).
 */

import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { getVariantTheme } from '@/theme/variant';
import { VARIANT_META } from '@/config/variants';

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  onSearchPress?: () => void;
  showLiveIndicator?: boolean;
  right?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  onSearchPress,
  showLiveIndicator = false,
  right,
}: ScreenHeaderProps) {
  const insets  = useSafeAreaInsets();
  const variant = useSettingsStore((s) => s.variant);
  const theme   = getVariantTheme(variant);
  const meta    = VARIANT_META[variant];

  const displayTitle = title ?? meta.label;

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.sm }]}>
      <View style={styles.left}>
        <Text style={[styles.title, { color: theme.accent }]} numberOfLines={1}>
          {displayTitle}
        </Text>
        {subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        )}
      </View>
      <View style={styles.right}>
        {showLiveIndicator && (
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        )}
        {onSearchPress && (
          <TouchableOpacity onPress={onSearchPress} style={styles.iconButton} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.searchIcon}>🔍</Text>
          </TouchableOpacity>
        )}
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  left: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  title: {
    fontSize: TYPOGRAPHY.xl,
    fontWeight: TYPOGRAPHY.bold,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    marginTop: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.accentGreen + '50',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accentGreen,
  },
  liveText: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.accentGreen,
    letterSpacing: 0.5,
  },
  iconButton: {
    padding: SPACING.xs,
  },
  searchIcon: {
    fontSize: 16,
  },
});
