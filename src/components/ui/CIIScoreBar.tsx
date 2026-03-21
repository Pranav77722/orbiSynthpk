import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors, radius, spacing, typography } from '@/theme';
import type { EscalationTrend } from '@/types';

interface CIIScoreBarProps {
  code: string;
  name: string;
  score: number;
  trend?: EscalationTrend;
}

function scoreColor(score: number): string {
  if (score >= 80) {
    return colors.critical;
  }
  if (score >= 65) {
    return colors.high;
  }
  if (score >= 45) {
    return colors.medium;
  }
  if (score >= 25) {
    return colors.low;
  }
  return colors.info;
}

function trendArrow(trend?: EscalationTrend): string {
  if (trend === 'escalating' || trend === 'rising') {
    return '↑';
  }
  if (trend === 'de-escalating' || trend === 'falling') {
    return '↓';
  }
  return '→';
}

export function CIIScoreBar({ code, name, score, trend }: CIIScoreBarProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const c = scoreColor(clamped);

  return (
    <View style={styles.row}>
      <LinearGradient
        colors={[colors.graphite, colors.obsidian]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.isoBox}
      >
        <Text style={styles.isoText}>{code}</Text>
      </LinearGradient>
        <View style={styles.mid}>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFillWrap, { width: `${clamped}%` }]}>
              <LinearGradient
                colors={[c, `${c}00`]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.barFill}
              />
            </View>
          </View>
        </View>
      <View style={styles.right}>
        <Text style={[styles.score, { color: c }]}>{clamped.toFixed(0)}</Text>
        <Text style={[styles.trend, { color: c }]}>{trendArrow(trend)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  isoBox: {
    width: 42,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  isoText: {
    ...typography.dataS,
    color: colors.textSecondary,
  },
  mid: {
    flex: 1,
  },
  name: {
    ...typography.headlineM,
    color: colors.textPrimary,
  },
  barTrack: {
    width: '100%',
    height: 3,
    backgroundColor: colors.ash,
    borderRadius: radius.full,
    marginTop: 6,
    overflow: 'hidden',
  },
  barFillWrap: {
    height: 3,
  },
  barFill: {
    height: 3,
    width: '100%',
  },
  right: {
    marginLeft: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  score: {
    ...typography.dataL,
  },
  trend: {
    ...typography.dataS,
  },
});
