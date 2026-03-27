import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import type { NewsItem } from '@/types';
import { GlassCard, type CardSeverity } from './GlassCard';
import { ThreatBadge, type ThreatBadgeLevel } from './ThreatBadge';
import { SourceLabel } from './SourceLabel';
import { formatRelativeTime } from '@/utils/timeUtils';
import { useSettingsStore } from '@/store/settingsStore';

interface ArticleCardProps {
  item: NewsItem;
  onPress: (item: NewsItem) => void;
  onJumpToMap?: (item: NewsItem) => void;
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

export function ArticleCard({ item, onPress, onJumpToMap }: ArticleCardProps) {
  const severity = toSeverity(item);
  const badgeLevel = toBadgeLevel(item);
  const showPropagandaRiskBadges = useSettingsStore((s) => s.showPropagandaRiskBadges);
  const showPropagandaBadge = showPropagandaRiskBadges && item.propagandaRisk === 'high';
  const hasGeo = Number.isFinite(item.lat) && Number.isFinite(item.lon);

  return (
    <GlassCard severity={severity} style={styles.card}>
      <TouchableOpacity onPress={() => onPress(item)} activeOpacity={0.92} style={styles.inner}>
        <View style={styles.topRow}>
          <SourceLabel source={item.source} tier={item.tier} />
          <Text style={styles.time}>{formatRelativeTime(item.pubDate)}</Text>
        </View>
        <Text style={styles.title} numberOfLines={3}>
          {item.title}
        </Text>
        {(badgeLevel || showPropagandaBadge) ? (
          <View style={styles.bottomRow}>
            {badgeLevel ? <ThreatBadge level={badgeLevel} /> : null}
            {showPropagandaBadge ? <ThreatBadge level="propaganda" /> : null}
          </View>
        ) : null}
        {hasGeo && onJumpToMap ? (
          <View style={styles.jumpRow}>
            <TouchableOpacity
              onPress={() => onJumpToMap(item)}
              style={styles.jumpBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.jumpText}>Jump to map</Text>
            </TouchableOpacity>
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
  jumpRow: {
    marginTop: 8,
    flexDirection: 'row',
  },
  jumpBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.plasmaMid,
    backgroundColor: colors.plasmaFaint,
  },
  jumpText: {
    ...typography.labelS,
    color: colors.plasma,
  },
});
