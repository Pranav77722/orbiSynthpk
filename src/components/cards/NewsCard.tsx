/**
 * News item card.
 * Mobile-native replacement for the web app's newsItem DOM rendering in LiveNewsPanel.
 */

import React, { memo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
} from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '@/theme';
import { THREAT_COLORS } from '@/utils/threatClassifier';
import type { NewsItem } from '@/types';

interface NewsCardProps {
  item: NewsItem;
  onPress: (item: NewsItem) => void;
  showSource?: boolean;
  compact?: boolean;
}

function timeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function NewsCardComponent({ item, onPress, showSource = true, compact = false }: NewsCardProps) {
  const threatColor = item.threat ? THREAT_COLORS[item.threat.level] : null;
  const isAlert = item.isAlert || item.threat?.level === 'critical' || item.threat?.level === 'high';

  return (
    <TouchableOpacity
      style={[styles.container, isAlert && styles.alertContainer]}
      onPress={() => onPress(item)}
      activeOpacity={0.75}
    >
      {threatColor && <View style={[styles.threatBar, { backgroundColor: threatColor }]} />}

      <View style={styles.content}>
        <View style={styles.row}>
          {isAlert && (
            <View style={[styles.alertBadge, { backgroundColor: threatColor ?? COLORS.accentPrimary }]}>
              <Text style={styles.alertBadgeText}>
                {item.threat?.level?.toUpperCase() ?? 'ALERT'}
              </Text>
            </View>
          )}
          {item.monitorColor && (
            <View style={[styles.monitorDot, { backgroundColor: item.monitorColor }]} />
          )}
        </View>

        <Text style={[styles.title, compact && styles.titleCompact]} numberOfLines={compact ? 2 : 3}>
          {item.title}
        </Text>

        {!compact && item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
        ) : null}

        <View style={styles.meta}>
          {showSource && (
            <Text style={styles.source} numberOfLines={1}>
              {item.source}
              {item.locationName ? ` · ${item.locationName}` : ''}
            </Text>
          )}
          <Text style={styles.time}>{timeAgo(item.pubDate)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export const NewsCard = memo(NewsCardComponent);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  alertContainer: {
    borderColor: COLORS.accentPrimary + '50',
    backgroundColor: COLORS.bgCard,
  },
  threatBar: {
    width: 3,
  },
  content: {
    flex: 1,
    padding: SPACING.md,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    flexWrap: 'wrap',
  },
  alertBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: RADIUS.sm,
  },
  alertBadgeText: {
    fontSize: 9,
    fontWeight: TYPOGRAPHY.bold,
    color: '#fff',
    letterSpacing: 0.5,
  },
  monitorDot: {
    width: 6,
    height: 6,
    borderRadius: RADIUS.full,
  },
  title: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    lineHeight: TYPOGRAPHY.sm * TYPOGRAPHY.normal,
    fontWeight: TYPOGRAPHY.medium,
  },
  titleCompact: {
    fontSize: TYPOGRAPHY.sm,
  },
  image: {
    width: '100%',
    height: 120,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.bgTertiary,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  source: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    flex: 1,
    marginRight: SPACING.sm,
  },
  time: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textMuted,
    flexShrink: 0,
  },
});
