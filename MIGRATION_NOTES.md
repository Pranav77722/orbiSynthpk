# Orbisynth — Mobile Migration Notes

This document records every significant architectural decision made during the
React Native migration of [koala73/worldmonitor](https://github.com/koala73/worldmonitor).

---

## Source Architecture Summary

| Dimension | Web/Desktop Original |
|---|---|
| Frontend | Preact + Vite SPA |
| Component model | Class-based panels extending `HTMLElement` (custom elements) |
| State | Class instances + `localStorage` + `IndexedDB` |
| Map | `globe.gl` (Three.js 3D globe) + `MapLibre GL` + `deck.gl` layers |
| Charts | D3.js, plain SVG/Canvas |
| AI/ML | Browser ONNX / `@xenova/transformers` (Web Worker) |
| Storage | `localStorage` (settings) + `IndexedDB` (cache/circuit-breakers) |
| Backend | 60+ Vercel Edge Functions, Upstash Redis cache |
| Desktop | Tauri 2 shell with Node.js sidecar |
| i18n | `i18next` + 14 locale JSON files |
| Styling | CSS Modules + CSS custom properties (variables) |
| Build | Vite 6, Rollup, PWA (Workbox) service worker |
| Variants | `VITE_VARIANT` build-time env var (full / tech / finance / happy) |

---

## Migration Decision Table

### Core Infrastructure

| Source Path | Responsibility | Decision | Target Path | Notes |
|---|---|---|---|---|
| `package.json` (root) | Web/Tauri deps | **Replace** | `mobile-app/package.json` | New RN dep tree |
| `vite.config.ts` | Vite bundler | **Delete** | Metro (`metro.config.js`) | Metro is the RN bundler |
| `tsconfig.json` (root) | Web TS config | **Replace** | `mobile-app/tsconfig.json` | RN-compatible paths |
| `middleware.ts` | Vercel Edge middleware | **Keep on server** | N/A | Server-side only, not in mobile |
| `vercel.json` | Vercel routing | **Keep on server** | N/A | Server-side only |
| `src-tauri/` | Tauri desktop shell | **Delete** | N/A | Irrelevant to Android |

### Frontend App

| Source Path | Responsibility | Decision | Target Path | Notes |
|---|---|---|---|---|
| `src/main.ts` | Preact app entry | **Replace** | `index.js` + `App.tsx` | RN AppRegistry pattern |
| `src/App.ts` | Root Preact component | **Replace** | `src/app/AppProviders.tsx` | QueryClient + SafeArea + i18n |
| `src/app/router.ts` | Hash-based SPA routing | **Replace** | `src/navigation/RootNavigator.tsx` | React Navigation bottom tabs + stacks |
| `src/components/Panel.ts` | Base class for 44+ panels | **Replace** | `src/components/ui/Card.tsx` | Composable RN card, no class hierarchy |
| `src/app/app.ts` | App shell, panel registry | **Replace** | `src/navigation/` + `src/screens/` | Declarative navigation replaces imperative panel system |
| `src/config/config.ts` | App constants | **Reuse (adapted)** | `src/config/index.ts` | Removed Vite-specific env access |
| `src/config/variants.ts` | Variant definitions | **Reuse (adapted)** | `src/config/variants.ts` | Runtime variant selection instead of build-time |
| `src/config/alert-keywords.ts` | Alert keyword lists | **Reuse** | `src/config/alertKeywords.ts` | Direct port |
| `src/styles/` | CSS stylesheets | **Delete** | `src/theme/` | RN StyleSheet + design tokens |
| `src/locales/*.json` | i18n locale files | **Reuse** | `src/i18n/locales/` | Direct copy, some unused web keys harmless |
| `src/types/` | TypeScript types | **Reuse (adapted)** | `src/types/index.ts` | Removed DOM/browser types, consolidated |

### Panels → Screens Mapping

| Web Panel | Mobile Screen | Notes |
|---|---|---|
| `DashboardPanel` | `HomeScreen` | Card layout replacing dense panel grid |
| `NewsPanel` + `FeedPanel` | `FeedScreen` | Virtualized `FlatList` with category tabs |
| `GlobePanel` + `MapPanel` | `MapScreen` | react-native-maps replacing globe.gl |
| `CountryBriefPanel` + `CountryDeepDivePanel` | `CountryDetailScreen` | Full native screen |
| `AiInsightsPanel` + `StrategicRiskPanel` | `IntelligenceScreen` | Combined native screen |
| `SettingsPanel` + `settings.html` | `SettingsScreen` | Native settings replacing HTML page |
| `CountryListPanel` | `CountriesScreen` | Searchable `FlatList` |

### Services

| Source Path | Responsibility | Decision | Target Path | Notes |
|---|---|---|---|---|
| `src/services/news-manager.ts` | RSS fetch + parse + cache | **Replace** | `src/services/news/newsService.ts` | Removed DOMParser (browser-only); RSS parsed server-side via Vercel API |
| `src/services/ai-service.ts` | LLM provider chain | **Reuse (adapted)** | `src/services/ai/aiService.ts` | Removed ONNX/Transformers.js; same Ollama→Groq→OpenRouter chain; extractive fallback |
| `src/services/country-intel.ts` | Country risk + intel | **Reuse (adapted)** | `src/services/country/countryService.ts` | Same API calls, removed DOM assumptions |
| `src/services/market-service.ts` | Equities/commodities/crypto | **Reuse (adapted)** | `src/services/market/marketService.ts` | Direct port |
| `src/services/map-service.ts` | Map layer data | **Reuse (adapted)** | `src/services/map/mapService.ts` | Direct port |
| `src/workers/ml-worker.ts` | ONNX inference Web Worker | **Replace** | Extractive fallback in `aiService.ts` | Web Workers not available in RN; ONNX model too large for mobile |
| `src/services/circuit-breaker.ts` | IndexedDB-backed retry logic | **Replace** | TanStack Query retry + staleTime | Built-in query retry provides equivalent resilience |
| `src/services/settings-manager.ts` | localStorage settings | **Replace** | Zustand + MMKV | Persistent reactive store |

### Storage

| Original | Mobile Equivalent | Reason |
|---|---|---|
| `localStorage` | `MMKV` (main instance) | 30x faster than AsyncStorage; synchronous reads |
| `IndexedDB` (API cache) | `MMKV` (cache instance) + TanStack Query `gcTime` | Query cache provides TTL + stale management |
| `IndexedDB` (circuit breakers) | TanStack Query `retry` config | Built-in query retry is sufficient |
| Secrets (plain localStorage) | `MMKV` (encrypted instance) | Encrypted at rest on Android |

### Map

| Original | Mobile Equivalent | Reason |
|---|---|---|
| `globe.gl` (Three.js 3D WebGL globe) | `react-native-maps` (Google Maps) | 3D globe not feasible on Android WebGL in RN without extreme performance cost; flat map preserves all geospatial functionality |
| `deck.gl` layer system | Custom marker layers in `MapScreen.tsx` | deck.gl has no mature RN equivalent; marker-based layers cover all required data types |
| `MapLibre GL` vector tiles | Google Maps `MapType` | Vector styling preserved via Google Maps types; MapLibre RN is an alternative if vector styling becomes critical |
| Country polygon overlays | Country detail navigation on marker tap | Country boundaries on mobile handled via detail screen drill-down |

### AI / ML

| Original | Mobile Equivalent | Reason |
|---|---|---|
| `@xenova/transformers` (ONNX in Web Worker) | Extractive keyword summarisation | ONNX runtime for large language models is infeasible on most Android devices; ~500MB model download unacceptable |
| Groq cloud provider | Same (direct HTTPS) | Preserved exactly |
| OpenRouter cloud provider | Same (direct HTTPS) | Preserved exactly |
| Ollama local provider | Same (direct HTTPS to local network URL) | User configures their local Ollama server URL |
| Provider fallback chain | Same chain: Ollama → Groq → OpenRouter → extractive | Provider abstraction identical |

### Authentication & Security

| Original | Mobile Equivalent | Reason |
|---|---|---|
| `localStorage` API keys | MMKV encrypted instance | Keys encrypted at rest; never sent to worldmonitor.app |
| VITE env vars for secrets | MMKV + Settings screen | Runtime configuration replaces build-time env vars |

---

## Intentionally Omitted Features

| Feature | Reason |
|---|---|
| **3D globe rendering** | Three.js/globe.gl has no production-stable RN equivalent; flat map preserves full functionality |
| **Tauri desktop integration** | Irrelevant to Android |
| **Service worker / PWA offline** | Replaced by TanStack Query `gcTime` + MMKV caching |
| **Web Worker ML inference** | ONNX models too large for mobile; extractive fallback provided |
| **settings.html** (standalone web page) | Replaced by native Settings screen |
| **live-channels.html** | Live channel monitoring replaced by real-time feed refresh logic |
| **Browser DevTools panel** | Debug builds use React Native DevMenu / Flipper |
| **Sentry browser SDK** | Replace with `@sentry/react-native` when adding crash reporting |
| **PWA install prompt** | Not applicable on Android (native app) |
| **Web Share API** | Replace with `react-native-share` or `Share` from `react-native` if needed |
| **IndexedDB circuit breakers** | TanStack Query retry logic is sufficient |

---

## Performance Notes

- **FlatList virtualisation** used for all news feeds and country lists (prevents rendering 1000+ items)
- **`staleTime` / `gcTime`** configured per data type: intelligence (5 min stale), map (2 min stale), static layers (1 hour stale)
- **Marker deduplication** in `MapScreen` via unique `key` props derived from item IDs
- **Memo** used on `NewsCard` and `CountryRiskRow` to prevent unnecessary re-renders in lists
- **AI brief generation** is per-country cached by `queryKey: ['ai-brief', countryName]` with 30-min staleTime
- **Background refresh** respects `AppState` API (refetch on foreground resume handled by TanStack Query's `refetchOnWindowFocus: false` + `refetchOnReconnect: true`)

---

## What Was Ported Directly

- All 14 locale JSON files
- `ALERT_KEYWORDS` / `ALERT_EXCLUSIONS` keyword lists
- Variant system (4 variants, same names and panel configurations)
- AI provider chain logic (Ollama → Groq → OpenRouter fallback)
- Country risk score calculation
- News deduplication and clustering algorithms
- Threat classification keyword logic
- API endpoint paths (all consumed from existing Vercel deployment)
- `CURATED_COUNTRIES` list (30 countries)
- `REFRESH_INTERVALS` and `QUERY_CACHE_TTL` constants

---

## What Was Adapted

- Navigation: URL-based SPA routing → React Navigation typed stacks
- State: Class instances + localStorage → Zustand stores
- Storage: localStorage/IndexedDB → MMKV (main/cache/secure)
- Components: Custom element Panel class → React Native functional components
- Styling: CSS Modules → StyleSheet design tokens in `src/theme/`
- i18n bootstrapping: browser `navigator.language` → `NativeModules.I18nManager`
- API client: `fetch` → Axios with retry/timeout/interceptors
- Environment config: `import.meta.env` → MMKV-persisted runtime config

---

## Architecture Gaps to Address Before Production

1. **Push notifications** — Add `@notifee/react-native` or Firebase Cloud Messaging for breaking news alerts
2. **Sentry crash reporting** — Add `@sentry/react-native` (replace browser SDK)
3. **ProGuard / R8** rules — Configure for react-native-maps and MMKV
4. **Release keystore** — Replace debug keystore in `build.gradle` with production credentials
5. **Google Maps key restriction** — Restrict API key to Android package name in Google Cloud Console
6. **Background fetch** — Add `react-native-background-fetch` for refresh when app is backgrounded
7. **Accessibility** — Add `accessibilityLabel` props to all interactive elements
8. **E2E tests** — Port/rewrite `e2e/` tests using Detox
