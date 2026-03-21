import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';

export type SignalType =
  | 'protests'
  | 'mil. air'
  | 'mil. sea'
  | 'outages'
  | 'conflicts'
  | 'displaced'
  | 'fires'
  | 'cyber';

interface SignalChipProps {
  type: SignalType;
  count: number;
}

function signalColors(type: SignalType): { bg: string; border: string; fg: string } {
  switch (type) {
    case 'protests':
      return { bg: colors.mediumFaint, border: colors.mediumMid, fg: colors.medium };
    case 'mil. air':
    case 'mil. sea':
      return { bg: colors.infoFaint, border: colors.infoMid, fg: colors.info };
    case 'outages':
    case 'displaced':
    case 'fires':
      return { bg: colors.highFaint, border: colors.highMid, fg: colors.high };
    case 'conflicts':
      return { bg: colors.criticalFaint, border: colors.criticalMid, fg: colors.critical };
    case 'cyber':
      return { bg: 'rgba(167,139,250,0.12)', border: 'rgba(167,139,250,0.30)', fg: colors.techPulse };
    default:
      return { bg: colors.infoFaint, border: colors.infoMid, fg: colors.info };
  }
}

export function SignalChip({ type, count }: SignalChipProps) {
  const c = signalColors(type);
  return (
    <View style={[styles.container, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[styles.count, { color: c.fg }]}>{count}</Text>
      <Text style={[styles.type, { color: c.fg }]}>{type}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginRight: 6,
    marginBottom: 6,
  },
  count: {
    ...typography.dataS,
  },
  type: {
    ...typography.labelS,
    opacity: 0.8,
  },
});
