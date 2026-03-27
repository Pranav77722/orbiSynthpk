/**
 * Shared screen header component.
 * Replaces the web app's header bar (variant name + live indicator + search button).
 */

import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing } from '@/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { useVariantTheme } from '@/theme/variant';
import { getVariantConfig } from '@/config/variants';
import { LiveIndicator } from './LiveIndicator';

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
  const theme   = useVariantTheme(variant);
  const variantConfig = getVariantConfig(variant);
  const displayTitle = title ?? variantConfig.displayName;
  const displayEmoji = variantConfig.emoji;

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.container}>
        <View style={styles.left}>
          <Text style={styles.variantEmoji}>{displayEmoji}</Text>
          <View style={styles.titleBlock}>
            <Text style={[styles.title, { color: theme.accent }]} numberOfLines={1}>
              {displayTitle}
            </Text>
            <View style={[styles.titleUnderline, { backgroundColor: theme.accent }]} />
            {subtitle && (
              <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
            )}
          </View>
        </View>
        <View style={styles.right}>
          {showLiveIndicator && <LiveIndicator />}
          {onSearchPress && (
            <TouchableOpacity onPress={onSearchPress} style={styles.iconButton} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.searchIcon}>🔍</Text>
            </TouchableOpacity>
          )}
          {right}
        </View>
      </View>
      <LinearGradient
        colors={['rgba(15,244,198,0.12)', 'rgba(15,244,198,0)', 'rgba(15,244,198,0.04)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.bottomGlow}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.navBackground,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.navBorder,
  },
  left: {
    flex: 1,
    marginRight: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  variantEmoji: {
    fontSize: 24,
  },
  titleBlock: {
    flexShrink: 1,
  },
  title: {
    ...typography.displayL,
  },
  subtitle: {
    ...typography.micro,
    color: colors.navInactive,
    marginTop: 2,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  titleUnderline: {
    marginTop: 2,
    height: 2,
    width: 26,
    borderRadius: 999,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconButton: {
    padding: spacing.xs,
  },
  searchIcon: {
    fontSize: 20,
    color: colors.textSecondary,
  },
  bottomGlow: {
    height: 1,
  },
});
