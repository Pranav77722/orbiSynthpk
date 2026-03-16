/**
 * Country risk row — used in the Countries screen list.
 */

import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/theme';

import type { EscalationTrend } from '@/types';

interface CountryRiskRowProps {
  code: string;
  name: string;
  score?: number;
  trend?: EscalationTrend;
  onPress: (code: string) => void;
}

function riskColor(score: number): string {
  if (score >= 70) return COLORS.threatCritical;
  if (score >= 50) return COLORS.threatHigh;
  if (score >= 30) return COLORS.threatMedium;
  return COLORS.threatLow;
}

function trendIcon(trend?: EscalationTrend): string {
  if (trend === 'rising' || trend === 'escalating') return '↑';
  if (trend === 'falling' || trend === 'de-escalating') return '↓';
  return '→';
}

function CountryRiskRowComponent({ code, name, score, trend, onPress }: CountryRiskRowProps) {
  const color = score != null ? riskColor(score) : COLORS.textDim;

  return (
    <TouchableOpacity style={styles.row} onPress={() => onPress(code)} activeOpacity={0.75}>
      <View style={[styles.scoreBar, { backgroundColor: color, width: score != null ? `${score}%` : '0%' as any }]} />
      <View style={styles.flagPlaceholder}>
        <Text style={styles.flagText}>{code}</Text>
      </View>
      <Text style={styles.name} numberOfLines={1}>{name}</Text>
      <View style={styles.right}>
        {score != null && (
          <Text style={[styles.score, { color }]}>{score.toFixed(0)}</Text>
        )}
        <Text style={[styles.trend, { color }]}>{trendIcon(trend)}</Text>
      </View>
    </TouchableOpacity>
  );
}

export const CountryRiskRow = memo(CountryRiskRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
    overflow: 'hidden',
    position: 'relative',
  },
  scoreBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    opacity: 0.07,
  },
  flagPlaceholder: {
    width: 36,
    height: 24,
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  flagText: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
  },
  name: {
    flex: 1,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    fontWeight: TYPOGRAPHY.medium,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  score: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.bold,
    minWidth: 28,
    textAlign: 'right',
  },
  trend: {
    fontSize: TYPOGRAPHY.md,
    fontWeight: TYPOGRAPHY.medium,
  },
});
