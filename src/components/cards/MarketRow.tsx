/**
 * Market data row component.
 * Used in the markets card on the Home screen and the Markets detail screen.
 */

import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY, SPACING } from '@/theme';
import type { MarketData } from '@/types';

interface MarketRowProps {
  item: MarketData;
}

function MarketRowComponent({ item }: MarketRowProps) {
  const isPositive = (item.change ?? 0) >= 0;
  const changeColor = isPositive ? COLORS.accentGreen : COLORS.accentPrimary;
  const changePrefix = isPositive ? '+' : '';

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={styles.symbol} numberOfLines={1}>{item.symbol}</Text>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.price}>
          {item.price != null ? `$${item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '–'}
        </Text>
        <Text style={[styles.change, { color: changeColor }]}>
          {item.change != null ? `${changePrefix}${item.change.toFixed(2)}%` : '–'}
        </Text>
      </View>
    </View>
  );
}

export const MarketRow = memo(MarketRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
  },
  left: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  symbol: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.semibold,
    color: COLORS.textPrimary,
  },
  name: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.medium,
    color: COLORS.textPrimary,
  },
  change: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.medium,
    marginTop: 2,
  },
});
