import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';

interface SectionHeaderProps {
  title: string;
  accentColor?: string;
  count?: number;
  right?: React.ReactNode;
}

export function SectionHeader({
  title,
  accentColor = colors.plasma,
  count,
  right,
}: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.accent, { backgroundColor: accentColor }]} />
      <Text style={styles.title}>{title}</Text>
      <View style={styles.right}>
        {typeof count === 'number' ? (
          <View style={styles.countBadge}>
            <Text style={[styles.countText, { color: accentColor }]}>{count}</Text>
          </View>
        ) : null}
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: 2,
  },
  accent: {
    width: 3,
    height: 16,
    borderRadius: 999,
    marginRight: 10,
  },
  title: {
    ...typography.labelL,
    color: colors.navActive,
    flex: 1,
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  countBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.obsidian,
    borderWidth: 1,
    borderColor: colors.ash,
  },
  countText: {
    ...typography.dataXS,
  },
});
