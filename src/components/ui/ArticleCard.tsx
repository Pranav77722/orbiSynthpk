import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import type { NewsItem } from '@/types';
import { GlassCard, type CardSeverity } from './GlassCard';
import { ThreatBadge, type ThreatBadgeLevel } from './ThreatBadge';
import { SourceLabel } from './SourceLabel';

interface ArticleCardProps {
  item: NewsItem;
  onPress: (item: NewsItem) => void;
}

function toSeverity(item: NewsItem): CardSeverity {
  const level = item.threat?.level;
  if (level === 'critical' || level === 'high' || level === 'medium' || level === 'low' || level === 'info') {
    return level;
  }
  if (item.isAlert) {
    return 'high';
  }
  return null;
}

function toBadgeLevel(item: NewsItem): ThreatBadgeLevel | null {
  const level = item.threat?.level;
  if (level === 'critical') {
    return item.isAlert ? 'breaking' : 'critical';
  }
  if (level === 'high') {
    return item.isAlert ? 'alert' : 'high';
  }
  if (level === 'medium' || level === 'low' || level === 'info') {
    return level;
  }
  if (item.isAlert) {
    return 'alert';
  }
  return null;
}

function timeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h`;
  }
  return `${Math.floor(hours / 24)}d`;
}

export function ArticleCard({ item, onPress }: ArticleCardProps) {
  const severity = toSeverity(item);
  const badgeLevel = toBadgeLevel(item);

  return (
    <GlassCard severity={severity} style={styles.card}>
      <TouchableOpacity onPress={() => onPress(item)} activeOpacity={0.92} style={styles.inner}>
        <View style={styles.topRow}>
          <SourceLabel source={item.source} tier={item.tier} />
          <Text style={styles.time}>{timeAgo(item.pubDate)}</Text>
        </View>
        <Text style={styles.title} numberOfLines={3}>
          {item.title}
        </Text>
        {badgeLevel ? (
          <View style={styles.bottomRow}>
            <ThreatBadge level={badgeLevel} />
          </View>
        ) : null}
      </TouchableOpacity>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 4,
  },
  inner: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  time: {
    ...typography.dataXS,
    color: colors.textMuted,
  },
  title: {
    ...typography.headlineM,
    color: colors.textPrimary,
    marginTop: 6,
  },
  bottomRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
