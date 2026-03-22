/**
 * In-app article reader.
 *
 * Full-screen WebView reader with:
 * - custom native header (no URL bar)
 * - root-stack presentation (tab bar hidden)
 * - aggressive cookie/banner suppression and site chrome trimming
 * - explicit error handling and fallback actions
 */

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  WebViewHttpErrorEvent,
  WebViewNavigation,
  WebViewProgressEvent,
} from 'react-native-webview/lib/WebViewTypes';

import { COLORS, RADIUS, SPACING, TYPOGRAPHY, colors, typography } from '@/theme';
import type { RootStackParamList } from '@/navigation/RootNavigator';

const INJECTED_JS_BEFORE = `
(function () {
  const safeHide = (el) => {
    if (!el) return;
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('visibility', 'hidden', 'important');
    el.style.setProperty('opacity', '0', 'important');
    el.style.setProperty('pointer-events', 'none', 'important');
    el.setAttribute('aria-hidden', 'true');
  };

  const cookieSelectors = [
    '[class*="cookie"]',
    '[id*="cookie"]',
    '[class*="consent"]',
    '[id*="consent"]',
    '[class*="gdpr"]',
    '[id*="gdpr"]',
    '[class*="privacy"]',
    '[id*="privacy"]',
    '#CybotCookiebotDialog',
    '.optanon-alert-box-wrapper',
    '#onetrust-banner-sdk',
    '.cc-window',
    '#cookie-law-info-bar',
    '.cookiebanner',
    '[data-cookiebanner]',
    '#gdpr-cookie-notice',
    '.cookie-notice',
    '.cookie-policy-banner',
    '.site-cookie-warning',
    '.cookie-agreement',
    '.cookie-notice-container',
    '[class*="CookieBanner"]',
    '[class*="cookieBanner"]'
  ];

  const acceptTexts = [
    'yes, i agree',
    'i agree',
    'accept',
    'accept all',
    'accept cookies',
    'allow all',
    'ok',
    'got it',
    'continue'
  ];

  const dismissCookies = () => {
    const buttons = document.querySelectorAll('button, a[role="button"], input[type="button"], input[type="submit"]');
    buttons.forEach((btn) => {
      const raw = (btn.textContent || btn.value || btn.innerText || '').toLowerCase().trim();
      if (acceptTexts.some((phrase) => raw.includes(phrase))) {
        try { btn.click(); } catch (_) {}
      }
    });

    cookieSelectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el) => safeHide(el));
    });

    const crisisTextNodes = Array.from(document.querySelectorAll('div, section, aside'));
    crisisTextNodes.forEach((node) => {
      const txt = (node.textContent || '').toLowerCase();
      if (txt.includes('this site uses cookies') || txt.includes('cookie policy')) {
        safeHide(node);
      }
    });

    if (document.body) {
      document.body.style.setProperty('overflow', 'auto', 'important');
      document.body.style.setProperty('background-color', '#000000', 'important');
    }
    document.documentElement.style.setProperty('overflow', 'auto', 'important');
    document.documentElement.style.setProperty('background-color', '#000000', 'important');
  };

  dismissCookies();
  setTimeout(dismissCookies, 500);
  setTimeout(dismissCookies, 1500);
  setTimeout(dismissCookies, 3000);

  const observer = new MutationObserver(dismissCookies);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  true;
})();
`;

const INJECTED_JS_AFTER = `
(function () {
  const isInsideArticle = (el) =>
    Boolean(el && el.closest && el.closest('article, main article, [itemprop="articleBody"], .article-body, .post-content, [role="main"]'));

  const hideSelectors = [
    'header',
    'nav',
    '[role="navigation"]',
    '.header',
    '.site-header',
    '.main-header',
    '.top-bar',
    '.navbar',
    '.menu',
    '.global-nav',
    '.masthead',
    'footer',
    '.footer',
    '.site-footer',
    'aside',
    '.sidebar',
    '.share',
    '.social',
    '.newsletter',
    '.subscription',
    '.related',
    '.recommended'
  ];

  const safeHide = (el) => {
    if (!el) return;
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('visibility', 'hidden', 'important');
    el.style.setProperty('opacity', '0', 'important');
    el.style.setProperty('pointer-events', 'none', 'important');
  };

  hideSelectors.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (!isInsideArticle(el)) {
        safeHide(el);
      }
    });
  });

  document.documentElement.style.setProperty('background-color', '#000000', 'important');
  if (document.body) {
    document.body.style.setProperty('background-color', '#000000', 'important');
    document.body.style.setProperty('color', '#F0F0F8', 'important');
  }

  const articleTop = document.querySelector('article, [itemprop="articleBody"], .article-body, .post-content, [role="main"]');
  if (articleTop && articleTop.scrollIntoView) {
    articleTop.scrollIntoView({ block: 'start' });
  } else {
    window.scrollTo(0, 0);
  }

  true;
})();
`;

const HIT_SLOP = { top: 12, right: 8, bottom: 12, left: 8 } as const;

export default function NewsDetailScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'NewsDetail'>>();
  const webViewRef = useRef<WebView>(null);

  const params = route.params;
  const link = params?.link;
  const title = params?.title ?? 'Article';
  const source = params?.source ?? 'News';
  const uri = typeof link === 'string' && /^https?:\/\//i.test(link) ? link : null;

  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(Boolean(uri));
  const [canGoBackInWebView, setCanGoBackInWebView] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(uri ?? '');

  const onNavigationStateChange = useCallback((state: WebViewNavigation) => {
    setCanGoBackInWebView(state.canGoBack);
    setCurrentUrl(state.url);
  }, []);

  const onLoadProgress = useCallback((event: WebViewProgressEvent) => {
    setProgress(event.nativeEvent.progress);
  }, []);

  const onLoadStart = useCallback(() => {
    setIsLoading(true);
    setHasError(false);
  }, []);

  const onLoadEnd = useCallback(() => {
    setIsLoading(false);
    setProgress(1);
    setTimeout(() => setProgress(0), 220);
  }, []);

  const onBackPress = useCallback(() => {
    if (canGoBackInWebView && webViewRef.current) {
      webViewRef.current.goBack();
      return;
    }
    navigation.goBack();
  }, [canGoBackInWebView, navigation]);

  const onSharePress = useCallback(async () => {
    if (!uri) {
      return;
    }
    try {
      await Share.share({
        title,
        message: `${title}\n\n${currentUrl || uri}`,
        url: currentUrl || uri,
      });
    } catch {
      Alert.alert('Share failed', 'Unable to open the share sheet for this article.');
    }
  }, [currentUrl, title, uri]);

  const onOpenExternal = useCallback(async () => {
    const target = currentUrl || uri;
    if (!target) {
      return;
    }
    try {
      await Linking.openURL(target);
    } catch {
      Alert.alert('Open failed', 'Unable to open this article in your browser.');
    }
  }, [currentUrl, uri]);

  const headerSource = useMemo(() => source.toUpperCase(), [source]);
  const progressVisible = isLoading || progress > 0;

  if (!uri) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" backgroundColor={colors.void} />
        <View style={styles.header}>
          <TouchableOpacity onPress={onBackPress} style={styles.headerBtn} hitSlop={HIT_SLOP}>
            <Text style={styles.backChevron}>‹</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerSource}>ARTICLE</Text>
            <Text style={styles.headerHeadline} numberOfLines={1}>Unavailable</Text>
          </View>
          <View style={styles.headerActions} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Cannot open this article link.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.void} />

      <View style={styles.header}>
        <TouchableOpacity onPress={onBackPress} style={styles.headerBtn} hitSlop={HIT_SLOP}>
          <Text style={styles.backChevron}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerSource} numberOfLines={1}>{headerSource}</Text>
          <Text style={styles.headerHeadline} numberOfLines={1}>{title}</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity onPress={onOpenExternal} style={styles.headerBtn} hitSlop={HIT_SLOP}>
            <Text style={styles.actionIcon}>⎋</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onSharePress} style={styles.headerBtn} hitSlop={HIT_SLOP}>
            <Text style={styles.actionIcon}>↑</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.progressTrack}>
        {progressVisible ? (
          <View style={[styles.progressFill, { width: `${Math.max(5, Math.round(progress * 100))}%` }]} />
        ) : null}
      </View>

      {hasError ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Could not load article.</Text>
          <TouchableOpacity style={styles.errorAction} onPress={onOpenExternal}>
            <Text style={styles.errorActionText}>Open in browser</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ uri }}
          style={styles.webview}
          injectedJavaScriptBeforeContentLoaded={INJECTED_JS_BEFORE}
          injectedJavaScript={INJECTED_JS_AFTER}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState={false}
          allowsInlineMediaPlayback
          allowsBackForwardNavigationGestures
          mixedContentMode="always"
          userAgent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
          onLoadStart={onLoadStart}
          onLoadEnd={onLoadEnd}
          onLoadProgress={onLoadProgress}
          onNavigationStateChange={onNavigationStateChange}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          onHttpError={(event: WebViewHttpErrorEvent) => {
            if (event.nativeEvent.statusCode >= 400) {
              setIsLoading(false);
              setHasError(true);
            }
          }}
        />
      )}

      {isLoading && !hasError ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator color={COLORS.textSecondary} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.void,
  },
  header: {
    minHeight: 52,
    backgroundColor: colors.void,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xs,
    gap: SPACING.xs,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
  },
  backChevron: {
    fontSize: 30,
    color: COLORS.accentPrimary,
    lineHeight: 34,
    fontWeight: TYPOGRAPHY.light,
  },
  headerCenter: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
  },
  headerSource: {
    ...typography.labelS,
    color: COLORS.textDim,
    marginBottom: 1,
  },
  headerHeadline: {
    ...typography.bodyS,
    color: COLORS.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIcon: {
    ...typography.bodyM,
    color: COLORS.textSecondary,
  },
  progressTrack: {
    height: 2,
    backgroundColor: colors.obsidian,
    width: '100%',
  },
  progressFill: {
    height: 2,
    backgroundColor: COLORS.accentPrimary,
  },
  webview: {
    flex: 1,
    backgroundColor: colors.void,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.16)',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  errorTitle: {
    ...typography.headlineM,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  errorAction: {
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.accentPrimary,
    backgroundColor: colors.plasmaFaint,
  },
  errorActionText: {
    ...typography.labelM,
    color: COLORS.accentPrimary,
  },
});
