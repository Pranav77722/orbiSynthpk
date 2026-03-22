/**
 * Global search modal.
 *
 * Replaces the web app's command-palette / search bar (keyboard shortcut Ctrl+K
 * on desktop). On mobile, triggered by tapping the search icon in ScreenHeader.
 *
 * Searches across:
 *  - Countries (name match from CURATED_COUNTRIES list)
 *  - News headlines (from newsStore cached items)
 *
 * Navigation:
 *  - Country result → navigates to CountryDetail in the current stack
 *  - News result    → navigates to NewsDetail in the current stack
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  Modal, View, TextInput, FlatList, Text, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/theme';
import { searchCountries } from '@/services/country/countryService';
import { useNewsStore } from '@/store/newsStore';
import type { HomeStackParamList, RootStackParamList } from '@/navigation/RootNavigator';

type SearchNav = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface SearchResult {
  type: 'country' | 'news';
  id: string;
  title: string;
  source?: string;
  subtitle?: string;
}

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
}

export function SearchModal({ visible, onClose }: SearchModalProps) {
  const navigation = useNavigation<SearchNav>();
  const [query, setQuery] = useState('');
  const cachedItems = useNewsStore((s) => s.cachedItems);

  const results: SearchResult[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      return [];
    }

    const countryResults: SearchResult[] = searchCountries(q)
      .slice(0, 5)
      .map((c) => ({ type: 'country' as const, id: c.code, title: c.name, subtitle: c.code }));

    const newsResults: SearchResult[] = cachedItems
      .filter((n) => n.title.toLowerCase().includes(q))
      .slice(0, 8)
      .map((n) => ({
        type: 'news' as const,
        id: n.link,
        title: n.title,
        source: n.source,
        subtitle: n.source,
      }));

    return [...countryResults, ...newsResults];
  }, [query, cachedItems]);

  const onSelect = useCallback((result: SearchResult) => {
    onClose();
    setQuery('');
    if (result.type === 'country') {
      navigation.navigate('CountryDetail', { countryCode: result.id });
    } else {
      navigation.navigate('NewsDetail', {
        link: result.id,
        title: result.title,
        source: result.source,
      });
    }
  }, [navigation, onClose]);

  function handleClose() {
    setQuery('');
    onClose();
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />

        <View style={styles.sheet}>
          {/* Search input */}
          <View style={styles.inputRow}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.input}
              value={query}
              onChangeText={setQuery}
              placeholder="Search countries, news..."
              placeholderTextColor={COLORS.textDim}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
                <Text style={styles.clearText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Results */}
          <FlatList
            data={results}
            keyExtractor={(r) => r.type + r.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultRow}
                onPress={() => onSelect(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.resultIcon}>
                  {item.type === 'country' ? '🌍' : '📰'}
                </Text>
                <View style={styles.resultText}>
                  <Text style={styles.resultTitle} numberOfLines={1}>{item.title}</Text>
                  {item.subtitle && (
                    <Text style={styles.resultSub} numberOfLines={1}>{item.subtitle}</Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              query.length >= 2 ? (
                <Text style={styles.empty}>No results for "{query}"</Text>
              ) : (
                <Text style={styles.empty}>Type at least 2 characters to search</Text>
              )
            }
            style={styles.list}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: COLORS.bgSecondary,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '70%',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: TYPOGRAPHY.base,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.md,
  },
  clearBtn: {
    padding: SPACING.sm,
  },
  clearText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
  },
  list: {
    flexGrow: 0,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
    gap: SPACING.md,
  },
  resultIcon: {
    fontSize: 18,
  },
  resultText: {
    flex: 1,
  },
  resultTitle: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  resultSub: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    marginTop: 2,
  },
  empty: {
    padding: SPACING.xl,
    textAlign: 'center',
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
    fontStyle: 'italic',
  },
});
