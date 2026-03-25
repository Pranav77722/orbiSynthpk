/**
 * Root providers for the World Monitor mobile app.
 * Replaces the browser-based app bootstrap (src/main.ts → App constructor).
 *
 * Provider order:
 * 1. QueryClient (TanStack Query) — server state
 * 2. I18n — already initialized as a side effect of importing '@/i18n'
 * 3. GestureHandlerRootView — required by react-native-gesture-handler
 * 4. SafeAreaProvider — insets management
 */

import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StyleSheet } from 'react-native';
import * as Sentry from '@sentry/react-native';

import '@/i18n';                     // Initialize i18n as a side effect
import { COLORS } from '@/theme';
import { ThemeProvider } from '@/theme/ThemeContext';
import { initializeApiClientSession, rebuildApiClient } from '@/api/client';
import { useSettingsStore } from '@/store/settingsStore';
import { useBackgroundRefresh } from '@/hooks/useBackgroundRefresh';
import { configureBackgroundFetchRuntime } from '@/services/background/backgroundRefreshService';
import { ensureBreakingChannel } from '@/services/notifications/notifeeService';

declare const process: {
  env?: Record<string, string | undefined>;
};

// TanStack Query client configuration.
// Offline stale fallback: keepPreviousData ensures the UI never goes blank
// when a background refetch fails.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000,
      gcTime: 30 * 60 * 1000,       // Keep unused data for 30 min (offline support)
      retry: 2,
      refetchOnWindowFocus: false,    // Mobile doesn't have "window focus"
      refetchOnReconnect: true,       // Refetch when network reconnects
      networkMode: 'always',
    },
  },
});

function ApiClientSync() {
  // Rebuild the Axios client when apiBaseUrl changes in settings.
  useEffect(() => {
    const unsub = useSettingsStore.subscribe(
      (state: ReturnType<typeof useSettingsStore.getState>) => state.apiBaseUrl,
      (_newUrl: string) => {
        rebuildApiClient();
        // Invalidate all queries so they refetch with the new base URL.
        queryClient.invalidateQueries();
      },
    );
    return unsub;
  }, []);
  return null;
}

function BackgroundRefreshActivator() {
  useBackgroundRefresh();
  return null;
}

function ApiClientBoot() {
  useEffect(() => {
    initializeApiClientSession();
    ensureBreakingChannel().catch((error) => {
      console.error('[AppProviders] failed to create notifee channel', error);
    });
    configureBackgroundFetchRuntime().catch((error) => {
      console.error('[AppProviders] failed to configure background fetch', error);
    });
  }, []);
  return null;
}

interface AppProvidersProps {
  children: React.ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  if (!__DEV__) {
    const dsn = process?.env?.SENTRY_DSN;
    if (dsn) {
      Sentry.init({ dsn });
    }
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <ApiClientBoot />
            <ApiClientSync />
            <BackgroundRefreshActivator />
            {children}
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
});
