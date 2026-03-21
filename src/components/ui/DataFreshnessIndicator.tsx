/**
 * Data freshness indicator component.
 *
 * Replaces the web app's "live dot" and "stale data" banner logic
 * (originally rendered as CSS classes on panel headers).
 *
 * Shows:
 *  - Green "LIVE" dot  — data fetched within the last 2 minutes
 *  - Yellow "~Xm ago"  — data is stale but available
 *  - Red "OFFLINE"     — last fetch was very old or network is down
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS } from '@/theme';

interface DataFreshnessIndicatorProps {
  lastFetchedAt?: string | null;  // ISO timestamp
  isLoading?: boolean;
  isError?: boolean;
}

function minutesAgo(isoTimestamp: string): number {
  return Math.floor((Date.now() - new Date(isoTimestamp).getTime()) / 60_000);
}

export function DataFreshnessIndicator({
  lastFetchedAt,
  isLoading,
  isError,
}: DataFreshnessIndicatorProps) {
  const [mins, setMins] = useState<number | null>(null);

  useEffect(() => {
    if (!lastFetchedAt) {
      setMins(null);
      return;
    }

    const update = () => setMins(minutesAgo(lastFetchedAt));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [lastFetchedAt]);

  if (isLoading) {
    return (
      <View style={[styles.pill, { backgroundColor: COLORS.bgTertiary }]}>
        <View style={[styles.dot, { backgroundColor: COLORS.textDim }]} />
        <Text style={[styles.label, { color: COLORS.textDim }]}>updating</Text>
      </View>
    );
  }

  if (isError || !lastFetchedAt) {
    return (
      <View style={[styles.pill, { backgroundColor: COLORS.threatCritical + '22' }]}>
        <View style={[styles.dot, { backgroundColor: COLORS.threatCritical }]} />
        <Text style={[styles.label, { color: COLORS.threatCritical }]}>offline</Text>
      </View>
    );
  }

  if (mins === null) {
    return null;
  }

  if (mins <= 2) {
    return (
      <View style={[styles.pill, { backgroundColor: COLORS.accentGreen + '22' }]}>
        <View style={[styles.dot, { backgroundColor: COLORS.accentGreen }]} />
        <Text style={[styles.label, { color: COLORS.accentGreen }]}>live</Text>
      </View>
    );
  }

  const color = mins < 15 ? COLORS.accentYellow : COLORS.accentOrange;
  return (
    <View style={[styles.pill, { backgroundColor: color + '22' }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{mins}m ago</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
