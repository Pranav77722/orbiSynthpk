/**
 * Breaking news banner.
 * Replaces the web app's BreakingNewsBanner DOM component.
 * Fixed at the top of the home screen when a critical alert is active.
 */

import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, SPACING } from '@/theme';
import type { NewsItem } from '@/types';

interface BreakingNewsBannerProps {
  item: NewsItem;
  onPress: (item: NewsItem) => void;
  onDismiss: () => void;
}

function BreakingNewsBannerComponent({ item, onPress, onDismiss }: BreakingNewsBannerProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <TouchableOpacity style={styles.content} onPress={() => onPress(item)} activeOpacity={0.9}>
        <View style={styles.indicator} />
        <View style={styles.textContainer}>
          <Text style={styles.label}>BREAKING</Text>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.source}>{item.source}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity onPress={onDismiss} style={styles.dismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={styles.dismissText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

export const BreakingNewsBanner = memo(BreakingNewsBannerComponent);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: `${COLORS.threatCritical}99`,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    zIndex: 9999,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.threatCritical,
    marginTop: 5,
    // Pulse animation could be added here with Animated.loop
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.threatCritical,
    letterSpacing: 1,
    marginBottom: 2,
  },
  title: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.semibold,
    color: COLORS.textPrimary,
    lineHeight: TYPOGRAPHY.sm * TYPOGRAPHY.normal,
  },
  source: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  dismiss: {
    paddingLeft: SPACING.base,
    paddingTop: 2,
  },
  dismissText: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.md,
    fontWeight: TYPOGRAPHY.medium,
  },
});
