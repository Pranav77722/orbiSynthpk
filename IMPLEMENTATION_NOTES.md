# IMPLEMENTATION_NOTES

## P1-1 Map Layer Full Parity
- `src/screens/Map/MapScreen.tsx`: Added generic layer rendering path for all registry layers not already custom-rendered, preserving variant/toggle visibility.

## P1-2 Heavy-Variant RSS Fallback Behavior
- `src/services/news/newsService.ts`: Added API retry/backoff, MMKV cache fallback, and variant-aware seed digest fallback to avoid empty categories.

## P1-3 React Navigation Deep-Link Linking Config
- `src/navigation/RootNavigator.tsx`: Added linking config with `orbisynth://` prefixes, cold-start `getInitialURL`, and warm-start `subscribe` handlers.
- `src/screens/Feed/FeedScreen.tsx`: Consumed route params for category/alert deep-link routing.

## P1-4 Push Notifications and Background Fetch Runtime Wiring
- `src/services/notifications/notifeeService.ts`: Added breaking-alert channel, event handlers, notification dispatch with deep-link payload.
- `src/services/background/backgroundRefreshService.ts`: Added background-fetch configuration/headless handler and refresh-notify flow.
- `index.js`, `src/app/AppProviders.tsx`: Registered headless/background runtime initialization.

## P1-5 Android Keystore-Derived MMKV Encryption Key
- `android/app/src/main/java/com/orbisynth/security/KeystoreModule.java`: Added native module to derive key material from Android Keystore alias.
- `android/app/src/main/java/com/orbisynth/security/KeystorePackage.java`, `android/app/src/main/java/com/orbisynth/MainApplication.java`: Registered package.
- `src/persistence/storage.ts`: Switched secure MMKV encryption key init to keystore-derived key and persisted alias reference only.

## P1-6 Regional Preset Camera Shortcuts in MapScreen
- `src/screens/Map/MapScreen.tsx`: Added horizontally scrollable region preset overlay and camera fly-to handlers using existing `REGION_PRESETS`.

## P2-7 Intelligence Panel Placeholder Replacement
- `src/screens/Intelligence/IntelligenceScreen.tsx`: Replaced placeholder panels with implemented focal/military/anomaly/proximity content or explicit non-placeholder messaging.

## P2-8 Stored Toggle Full Consumption Wiring
- `src/components/ui/ArticleCard.tsx`, `src/screens/Feed/FeedScreen.tsx`: Wired `showPropagandaRiskBadges`.
- `src/screens/Map/MapScreen.tsx`: Wired `enableSatelliteMap` basemap switch.
- `src/screens/Home/HomeScreen.tsx`, `src/hooks/useMarket.ts`: Wired `enableMarketData` to panel visibility and query enablement.
- `src/services/notifications/notifeeService.ts`, `src/services/background/backgroundRefreshService.ts`: Wired `enableBreakingNewsAlerts`.

## P2-9 Anomaly Detector State Persistence
- `src/services/anomalyDetector.ts`: Added debounced persistence, versioned state schema key, hydration on startup.

## P2-10 Surface Analysis Outputs in UI Cards/Panels
- `src/services/focalPointDetector.ts`, `src/types/intelligence.ts`: Added focal intensity.
- `src/screens/Intelligence/IntelligenceScreen.tsx`: Surfaced focal points, military surge, anomaly list, and proximity-correlation cards.

## P2-11 Live Video Panel Configuration Cleanup
- `src/config/variants/*.ts`, `src/config/variants/index.ts`, `src/types/variant.ts`, `src/screens/Intelligence/IntelligenceScreen.tsx`: Removed non-implemented `liveVideo` references and mismatch points.

## P2-12 Feed Source Model and Tiering Metadata Expansion
- `src/services/news/newsService.ts`, `src/types/news.ts`: Expanded source metadata fields (tier/reliability/bias/propaganda/state-affiliated) through mapping, fallback, and sorting.
- `src/components/ui/ArticleCard.tsx`, `src/components/ui/ThreatBadge.tsx`: Added propaganda badge surface logic.

## P3-13 Automated Test Suite
- `src/services/__tests__/anomalyDetector.test.ts`: Added 8 anomaly detector tests.
- `src/services/__tests__/newsService.fallback.test.ts`: Added fallback-chain tests.
- `src/services/__tests__/newsService.integration.test.ts`: Added feed pipeline integration test.
- `e2e/smoke.test.ts`: Added 3 smoke scenario definitions under current Jest setup.

## P3-14 Release Hardening
- `android/app/build.gradle`: Added env-based release signing config, `minifyEnabled true`, `shrinkResources true`.
- `android/app/src/main/AndroidManifest.xml`: Added key-restriction guidance comment near maps API key.
- `src/app/AppProviders.tsx`: Added production-only Sentry initialization gate (`!__DEV__`).

## Assumptions
- Existing map layer data APIs are incomplete for many layers; generic marker wiring is used to provide toggle/render parity without breaking architecture.
- E2E framework is not installed; smoke tests are represented in Jest-compatible specs to stay within current toolchain.
- Crash reporter DSN is expected from runtime env (`SENTRY_DSN`) and remains disabled in development.
