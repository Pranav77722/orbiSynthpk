/**
 * Reusable card container.
 * The web app's Panel class (extending HTMLElement) becomes a React Native card component.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  type ViewStyle,
} from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING } from '@/theme';
import { GlassCard, type CardSeverity } from './GlassCard';
import { SectionHeader } from './SectionHeader';

interface CardProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  onPress?: () => void;
  onHeaderPress?: () => void;
  loading?: boolean;
  error?: string | null;
  badge?: string;
  badgeColor?: string;
  style?: ViewStyle;
  headerRight?: React.ReactNode;
  accentColor?: string;
  severity?: CardSeverity;
}

export function Card({
  title,
  subtitle,
  children,
  onPress,
  onHeaderPress,
  loading,
  error,
  badge,
  badgeColor: _badgeColor = COLORS.accentPrimary,
  style,
  headerRight,
  accentColor,
  severity,
}: CardProps) {
  return (
    <GlassCard
      severity={severity}
      style={[styles.card, style]}
      onPress={onPress}
      active={Boolean(onPress)}
    >
      {(title || badge || headerRight) && (
        <TouchableOpacity onPress={onHeaderPress} activeOpacity={onHeaderPress ? 0.8 : 1} disabled={!onHeaderPress}>
          <SectionHeader
            title={title ?? ''}
            accentColor={accentColor}
            count={badge ? Number(badge) || undefined : undefined}
            right={headerRight}
          />
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </TouchableOpacity>
      )}
      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator color={COLORS.textSecondary} size="small" />
        </View>
      ) : error ? (
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        children
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.md,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    paddingHorizontal: SPACING.base,
    marginTop: -SPACING.xs,
    marginBottom: SPACING.sm,
  },
  centerContent: {
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  errorText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.error,
    textAlign: 'center',
  },
});
