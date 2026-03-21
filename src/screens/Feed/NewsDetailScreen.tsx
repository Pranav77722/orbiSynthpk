/**
 * News detail screen.
 * Opens a news article in a WebView — the only justified WebView use in this app.
 * Rationale: external news articles are arbitrary third-party HTML; rendering them
 * natively would require a full HTML parser + renderer. WebView is the correct
 * mobile pattern for external hyperlinks.
 *
 * All internal app data (feeds, maps, country intel) is native RN.
 */

import React from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { COLORS, SPACING, TYPOGRAPHY } from '@/theme';
import type { FeedStackParamList } from '@/navigation/RootNavigator';

type NewsDetailRoute = RouteProp<FeedStackParamList, 'NewsDetail'>;

export default function NewsDetailScreen() {
  const route  = useRoute<NewsDetailRoute>();
  const nav    = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const insets = useSafeAreaInsets();

  const { link } = route.params;
  const sourceUri = typeof link === 'string' && /^https?:\/\//i.test(link) ? link : null;
  const domainText = React.useMemo(() => {
    if (!sourceUri) {
      return 'Invalid article URL';
    }
    try {
      return new URL(sourceUri).hostname.replace('www.', '');
    } catch {
      return sourceUri;
    }
  }, [sourceUri]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.domain} numberOfLines={1}>
          {domainText}
        </Text>
      </View>
      {sourceUri ? (
        <WebView
          source={{ uri: sourceUri }}
          style={styles.webview}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator color={COLORS.textSecondary} />
            </View>
          )}
        />
      ) : (
        <View style={styles.loading}>
          <Text style={styles.invalidText}>Cannot open this article link.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  backBtn: {
    paddingVertical: SPACING.xs,
  },
  backText: {
    color: COLORS.accentBlue,
    fontSize: TYPOGRAPHY.base,
    fontWeight: TYPOGRAPHY.medium,
  },
  domain: {
    flex: 1,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textDim,
  },
  webview: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  loading: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bgPrimary,
  },
  invalidText: {
    color: COLORS.textDim,
    fontSize: TYPOGRAPHY.sm,
  },
});
