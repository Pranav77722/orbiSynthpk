import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { colors, spacing, typography } from '@/theme';
import { useAppStateStore } from '@/store/appStateStore';
import type { TabParamList } from '@/navigation/RootNavigator';

type TabNav = BottomTabNavigationProp<TabParamList>;

export function ApiKeyBanner() {
  const apiKeyMissing = useAppStateStore((s) => s.apiKeyMissing);
  const navigation = useNavigation<TabNav>();

  if (!apiKeyMissing) {
    return null;
  }

  return (
    <TouchableOpacity
      style={styles.banner}
      onPress={() => navigation.navigate('Settings')}
      activeOpacity={0.86}
    >
      <Text style={styles.icon}>🔑</Text>
      <View style={styles.textWrap}>
        <Text style={styles.title}>WorldMonitor API key required</Text>
        <Text style={styles.subtitle}>Tap to open Settings and enter your key.</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.high,
    backgroundColor: colors.highFaint,
    gap: spacing.sm,
  },
  icon: {
    fontSize: 18,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    ...typography.labelM,
    color: colors.high,
  },
  subtitle: {
    ...typography.micro,
    color: colors.textSecondary,
    marginTop: 2,
  },
  chevron: {
    fontSize: 20,
    color: colors.high,
  },
});
