/**
 * Background refresh hook.
 *
 * Replaces the web app's service-worker background sync and the periodic
 * setInterval refresh loops scattered across panel constructors.
 *
 * Strategy:
 *  - When the app comes back to the foreground (AppState active), invalidate
 *    all stale queries so they refetch silently.
 *  - Track the last refresh time so the UI can show "X min ago" freshness.
 *  - Respect the user's enableBackgroundRefresh setting.
 *
 * React Native has no window focus events; AppState is the correct equivalent.
 */

import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useSettingsStore } from '@/store/settingsStore';
import { useNewsStore } from '@/store/newsStore';

export function useBackgroundRefresh() {
  const queryClient   = useQueryClient();
  const enabled       = useSettingsStore((s) => s.enableBackgroundRefresh);
  const setLastRefresh = useNewsStore((s) => s.setLastRefreshed);
  const appState      = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    if (!enabled) return;

    const sub = AppState.addEventListener('change', (nextState) => {
      const wasBackground =
        appState.current === 'background' || appState.current === 'inactive';
      const isNowActive = nextState === 'active';

      if (wasBackground && isNowActive) {
        // Invalidate all queries — TanStack Query will only actually refetch
        // those that are beyond their staleTime, so this is safe to call every
        // time the app foregrounds.
        queryClient.invalidateQueries();
        setLastRefresh(new Date().toISOString());
      }

      appState.current = nextState;
    });

    return () => sub.remove();
  }, [enabled, queryClient, setLastRefresh]);
}
