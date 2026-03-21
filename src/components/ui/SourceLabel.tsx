import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';

interface SourceLabelProps {
  source: string;
  tier?: number;
  stateAffiliated?: boolean;
}

function tierColor(tier?: number): string {
  if (tier === 1) {
    return colors.plasma;
  }
  if (tier === 2) {
    return colors.low;
  }
  if (tier === 3) {
    return colors.textMuted;
  }
  if (tier === 4) {
    return colors.smoke;
  }
  return colors.textMuted;
}

export function SourceLabel({ source, tier, stateAffiliated = false }: SourceLabelProps) {
  const dotColor = stateAffiliated ? colors.critical : tierColor(tier);
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={styles.text} numberOfLines={1}>{source}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  text: {
    ...typography.micro,
    color: colors.textMuted,
    flexShrink: 1,
  },
});
