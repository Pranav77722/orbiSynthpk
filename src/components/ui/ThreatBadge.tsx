import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';

export type ThreatBadgeLevel =
  | 'critical'
  | 'high'
  | 'medium'
  | 'low'
  | 'info'
  | 'alert'
  | 'breaking'
  | 'propaganda';

interface ThreatBadgeProps {
  level: ThreatBadgeLevel;
}

type BadgeConfig = {
  bg: string;
  border: string;
  color: string;
  text: string;
  pulsing: boolean;
  pulseDurationMs: number;
};

const BADGE_MAP: Record<ThreatBadgeLevel, BadgeConfig> = {
  critical: {
    bg: colors.criticalFaint,
    border: colors.criticalMid,
    color: colors.critical,
    text: '⚡ CRITICAL',
    pulsing: true,
    pulseDurationMs: 900,
  },
  high: {
    bg: colors.highFaint,
    border: colors.highMid,
    color: colors.high,
    text: '▲ HIGH',
    pulsing: true,
    pulseDurationMs: 1200,
  },
  medium: {
    bg: colors.mediumFaint,
    border: colors.mediumMid,
    color: colors.medium,
    text: '◆ MEDIUM',
    pulsing: false,
    pulseDurationMs: 0,
  },
  low: {
    bg: colors.lowFaint,
    border: colors.lowMid,
    color: colors.low,
    text: '● LOW',
    pulsing: false,
    pulseDurationMs: 0,
  },
  info: {
    bg: colors.infoFaint,
    border: colors.infoMid,
    color: colors.info,
    text: '○ INFO',
    pulsing: false,
    pulseDurationMs: 0,
  },
  alert: {
    bg: colors.highFaint,
    border: colors.highMid,
    color: colors.high,
    text: '⚠ ALERT',
    pulsing: true,
    pulseDurationMs: 1200,
  },
  breaking: {
    bg: colors.criticalFaint,
    border: colors.criticalMid,
    color: colors.critical,
    text: '⚡ BREAKING',
    pulsing: true,
    pulseDurationMs: 850,
  },
  propaganda: {
    bg: colors.highFaint,
    border: colors.highMid,
    color: colors.high,
    text: '◈ PROPAGANDA',
    pulsing: false,
    pulseDurationMs: 0,
  },
};

export function ThreatBadge({ level }: ThreatBadgeProps) {
  const config = BADGE_MAP[level];

  return (
    <View style={[styles.wrap, { backgroundColor: config.bg, borderColor: config.border }]}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={[styles.text, { color: config.color }]}>{config.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderWidth: 1,
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  text: {
    ...typography.labelS,
  },
});
