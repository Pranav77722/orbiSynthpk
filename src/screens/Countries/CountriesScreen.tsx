/**
 * Countries screen — list of countries sorted by instability/risk score.
 * Replaces the web app's CIIPanel + country search modal.
 *
 * Provides:
 * - Search bar (filter by name/code)
 * - Sorted country list (by risk score)
 * - Visual risk bar per country
 * - Tap → CountryDetail
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View, StyleSheet, FlatList, Text, TextInput,
  ActivityIndicator, StatusBar, TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { CountryRiskRow } from '@/components/cards/CountryRiskRow';
import { useRiskScores } from '@/hooks/useCountry';
import { CURATED_COUNTRIES } from '@/services/country/countryService';

import type { EscalationTrend } from '@/types';

import type { CountriesStackParamList } from '@/navigation/RootNavigator';

type CountriesNavProp = NativeStackNavigationProp<CountriesStackParamList>;

export default function CountriesScreen() {
  const navigation = useNavigation<CountriesNavProp>();
  const insets     = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'risk' | 'name'>('risk');

  const { data: riskScores, isLoading } = useRiskScores();

  const scoreMap = useMemo(() => {
    const map: Record<string, { score: number; trend: EscalationTrend }> = {};
    riskScores?.scores?.forEach((s) => {
      map[s.code] = { score: s.score, trend: s.trend };
    });
    return map;
  }, [riskScores]);

  const filteredCountries = useMemo(() => {
    const q = query.toLowerCase().trim();
    let list = CURATED_COUNTRIES.map((c) => ({
      ...c,
      score: scoreMap[c.code]?.score ?? c.baselineRisk,
      trend: scoreMap[c.code]?.trend ?? 'stable' as const,
    }));

    if (q) {
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q),
      );
    }

    if (sortBy === 'risk') {
      list = list.sort((a, b) => b.score - a.score);
    } else {
      list = list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [query, sortBy, scoreMap]);

  const onPressCountry = useCallback((code: string) => {
    navigation.navigate('CountryDetail', { countryCode: code });
  }, [navigation]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
      <ScreenHeader title="Countries" />

      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchInput}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.input}
            placeholder="Search country..."
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.sortBtn}
          onPress={() => setSortBy((s) => s === 'risk' ? 'name' : 'risk')}
        >
          <Text style={styles.sortText}>{sortBy === 'risk' ? '⚠ Risk' : 'A→Z'}</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !riskScores ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.textSecondary} />
        </View>
      ) : (
        <FlatList
          data={filteredCountries}
          keyExtractor={(c) => c.code}
          renderItem={({ item }) => (
            <CountryRiskRow
              code={item.code}
              name={item.name}
              score={item.score}
              trend={item.trend}
              onPress={onPressCountry}
            />
          )}
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
          initialNumToRender={20}
          maxToRenderPerBatch={15}
          windowSize={5}
          removeClippedSubviews
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No matching countries.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: { fontSize: 14 },
  input: {
    flex: 1,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    padding: 0,
  },
  clearIcon: {
    color: COLORS.textDim,
    fontSize: 14,
    padding: 2,
  },
  sortBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortText: {
    color: COLORS.textSecondary,
    fontSize: TYPOGRAPHY.sm,
    fontWeight: TYPOGRAPHY.medium,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING['2xl'],
  },
  emptyText: {
    color: COLORS.textDim,
    fontSize: TYPOGRAPHY.sm,
  },
});
