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

const FOREGROUND_REFRESH_COOLDOWN_MS = 60_000;
const FOREGROUND_QUERY_PREFIXES = new Set(['news', 'country', 'market']);

export function useBackgroundRefresh() {
  const queryClient   = useQueryClient();
  const enabled       = useSettingsStore((s) => s.enableBackgroundRefresh);
  const setLastRefresh = useNewsStore((s) => s.setLastRefreshed);
  const appState      = useRef<AppStateStatus>(AppState.currentState);
  const lastForegroundRefresh = useRef(0);

  useEffect(() => {
    if (!enabled) {return;}

    const sub = AppState.addEventListener('change', (nextState) => {
      const wasBackground =
        appState.current === 'background' || appState.current === 'inactive';
      const isNowActive = nextState === 'active';

      if (wasBackground && isNowActive) {
        const now = Date.now();
        if (now - lastForegroundRefresh.current >= FOREGROUND_REFRESH_COOLDOWN_MS) {
          // Keep foreground refresh scoped to core user-facing queries and
          // stale entries only to avoid hammering startup with expensive
          // map/intelligence fallback fetches on every app resume.
          queryClient.invalidateQueries({
            predicate: (query) =>
              query.isStale()
              && Array.isArray(query.queryKey)
              && typeof query.queryKey[0] === 'string'
              && FOREGROUND_QUERY_PREFIXES.has(query.queryKey[0]),
          });
          lastForegroundRefresh.current = now;
          setLastRefresh(new Date(now).toISOString());
        }
      }

      appState.current = nextState;
    });

    return () => sub.remove();
  }, [enabled, queryClient, setLastRefresh]);
}
