import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors, spacing, typography } from '@/theme';
import type { MarketData } from '@/types';

interface MarketRowProps {
  item: MarketData;
}

export function MarketRow({ item }: MarketRowProps) {
  const change = item.change ?? 0;
  const isPositive = change > 0;
  const isNegative = change < 0;
  const deltaColor = isPositive ? colors.bullish : isNegative ? colors.bearish : colors.neutral;
  const bgStart = isPositive ? 'rgba(0,230,118,0.00)' : isNegative ? 'rgba(255,23,68,0.00)' : 'rgba(0,0,0,0)';
  const bgEnd = isPositive ? 'rgba(0,230,118,0.03)' : isNegative ? 'rgba(255,23,68,0.03)' : 'rgba(0,0,0,0)';

  return (
    <LinearGradient
      colors={[bgStart, bgEnd]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={styles.row}
    >
      <View>
        <Text style={styles.symbol}>{item.symbol}</Text>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
      </View>
      <View style={styles.spacer} />
      <View style={styles.right}>
        <Text style={styles.price}>
          {item.price != null
            ? `$${item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : '—'}
        </Text>
        <View style={styles.changeRow}>
          <Text style={[styles.arrow, { color: deltaColor }]}>
            {isPositive ? '▲' : isNegative ? '▼' : '•'}
          </Text>
          <Text style={[styles.change, { color: deltaColor }]}>
            {item.change != null ? `${isPositive ? '+' : ''}${item.change.toFixed(2)}%` : '—'}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 0.5,
    borderBottomColor: colors.ash,
  },
  symbol: {
    ...typography.dataM,
    color: colors.textPrimary,
  },
  name: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
    maxWidth: 160,
  },
  spacer: {
    flex: 1,
  },
  right: {
    alignItems: 'flex-end',
  },
  price: {
    ...typography.dataM,
    color: colors.textPrimary,
  },
  changeRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  arrow: {
    fontSize: 10,
  },
  change: {
    ...typography.dataXS,
  },
});
