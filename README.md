# Orbisynth — Mobile Android App

A production-grade React Native Android app built from the intelligence architecture of [Orbisynth / WorldMonitor](https://github.com/koala73/worldmonitor).

This README is aligned to the **current mobile codebase** (release `v1.0.0`) and includes a detailed feature status + TODO roadmap.

## Feature Status (Audit Snapshot)

**Legend:** `✅ IMPLEMENTED` · `🟡 PARTIAL` · `❌ MISSING`

| Domain | Status | Current State |
|---|---|---|
| Core architecture & variants | 🟡 PARTIAL | 5 runtime variants (`full`, `tech`, `finance`, `commodity`, `happy`) with variant-aware defaults, but several variant panels remain placeholders. |
| News/feed pipeline | 🟡 PARTIAL | Feed digest, category tabs, fallback RSS parsing, keyword threat classification, and geo-location are implemented; source-tier metadata and large-source parity are not fully wired. |
| Article reader | ✅ IMPLEMENTED | In-app WebView reader with native header, tab-bar-hidden route, loading/error handling, share/open-external actions, and injected cleanup scripts. |
| Map system | 🟡 PARTIAL | Layer registry contains **53 layers** and grouped layer toggles, but map rendering currently shows a smaller implemented subset of overlays. |
| Country intelligence | ✅ IMPLEMENTED | Country list, strategic risk ranking, country detail, AI brief section, and signal/economic summary cards are implemented. |
| AI synthesis | 🟡 PARTIAL | Provider chain works (`Ollama → Groq → OpenRouter → extractive`) with variant-aware prompts; advanced outputs (forecast/posture workflows) are not fully surfaced end-to-end. |
| Intelligence algorithms | 🟡 PARTIAL | CII weighting + conflict floors, Welford anomaly detection, convergence detection, and signal aggregation exist; some modules are not fully persisted/visualized. |
| Settings, i18n, persistence | 🟡 PARTIAL | Strong settings surface + 14 locales + MMKV persistence are implemented; some toggles are stored but not fully consumed by UI logic. |
| Deep linking & background ops | 🟡 PARTIAL | Android manifest includes `orbisynth://` intent filter and app-resume refresh exists; React Navigation linking and push/background fetch wiring are incomplete. |
| Release hardening | 🟡 PARTIAL | Build/release scripts are in place; production signing/security hardening items remain. |

## Completed TODO List (Done / Implemented)

- [x] React Native Android app shell with typed navigation stacks + tabs.
- [x] Five-variant runtime system with configurable panels/layers/feed categories/AI prompts.
- [x] Variant switcher in Settings, with persisted variant + map-layer defaults.
- [x] Intelligence panel drag-and-drop reorder with per-variant persistence.
- [x] Feed screen with category tabs, pull-to-refresh, and list virtualization.
- [x] News ingest path: backend digest + direct RSS fallback parser.
- [x] Keyword threat classification + geo-location enrichment in feed pipeline.
- [x] In-app article reader redesign (custom header, cleaner rendering, robust error states).
- [x] Country list + country detail + strategic risk workflows.
- [x] AI world brief and country brief generation with provider fallback chain.
- [x] CII scoring implementation (40/20/20/20 weighting + conflict floors).
- [x] Welford anomaly detector and convergence detector service modules.
- [x] Map screen with MapLibre raster base + grouped layer toggle panel.
- [x] 14-language localization infrastructure and runtime language switching.
- [x] MMKV persistence layers (standard, cache, encrypted secrets store).
- [x] Release build command and baseline Android release packaging.

## Remaining TODO List (Prioritized Backlog)

| Priority | Current Status | TODO | Why It Matters |
|---|---|---|---|
| P1 | 🟡 PARTIAL | Render full map-layer parity (registry has 53, map renders a smaller subset). | Closes largest visible capability gap on core screen. |
| P1 | 🟡 PARTIAL | Fix heavy-variant RSS fallback behavior (`full/tech/finance` light-mode empty categories). | Prevents "no content" behavior when backend feed API is unavailable. |
| P1 | 🟡 PARTIAL | Add React Navigation linking config for `orbisynth://...`. | Makes existing Android deep-link intent filter functional end-to-end. |
| P1 | 🟡 PARTIAL | Wire push notifications/background-fetch runtime (`@notifee/react-native`, `react-native-background-fetch`). | Enables real breaking-alert delivery and background updates. |
| P1 | 🟡 PARTIAL | Replace fixed MMKV encryption key with Android Keystore-derived key. | Required for production-grade secret storage hardening. |
| P1 | 🟡 PARTIAL | Implement regional preset camera shortcuts (8 presets already defined in `src/data/regionPresets.ts`) in `MapScreen`. | Converts existing data/config into a high-value map UX feature quickly. |
| P2 | 🟡 PARTIAL | Replace placeholder intelligence panels (`"Panel coming next in migration"` / weather placeholder) with real panels or hide by variant. | Removes incomplete UX and increases trust in panel system. |
| P2 | 🟡 PARTIAL | Wire stored toggles that are not fully consumed (`enableBreakingNewsAlerts`, `showPropagandaRiskBadges`, `enableSatelliteMap`, `enableMarketData`). | Aligns settings behavior with user expectations. |
| P2 | 🟡 PARTIAL | Persist anomaly detector state across app restarts (currently in-memory buckets). | Preserves statistical baselines and reduces false resets. |
| P2 | 🟡 PARTIAL | Surface focal-point/military-surge/proximity-correlation outputs in UI cards/panels. | Activates already-written analysis logic for users. |
| P2 | 🟡 PARTIAL | Implement or remove `liveVideo` panel references from variant configs. | Cleans configuration/runtime mismatch. |
| P2 | 🟡 PARTIAL | Expand feed source model/tiering metadata usage across UI + services. | Improves source quality transparency and analyst context. |
| P3 | 🟡 PARTIAL | Add automated tests (unit/integration/e2e) beyond current minimal baseline. | Improves release safety and regression control. |
| P3 | 🟡 PARTIAL | Complete release hardening (final signing config, key restrictions, optional crash reporting init). | Needed for robust production distribution. |

### Scope Clarification (What this backlog intentionally excludes)

These TODOs are restricted to features that are realistically implementable within this mobile Orbisynth repository (React Native app + existing WorldMonitor APIs).  
Out-of-scope items from broader parity audits are intentionally excluded from this list, including:

- backend-only capabilities requiring new server ingestion pipelines not present here;
- web/desktop-only UI architecture expectations (e.g., original panel-grid/Tauri/PWA behavior);
- hardware/data integrations that require external proprietary feeds or infra not currently connected to this app.

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | 18+ |
| JDK | 17 (OpenJDK recommended) |
| Android Studio / SDK | API 34 (Android 14) |
| Android NDK | 25.1.8937393 |
| Gradle | Managed by wrapper |

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. (Optional) Configure AI providers

Obtain one or more provider keys for richer AI briefs:

| Provider | Where to get it |
|---|---|
| Groq | https://console.groq.com |
| OpenRouter | https://openrouter.ai/keys |
| Ollama (local) | Run `ollama serve` on your local network |

Set keys in **Settings → AI Provider Keys**.  
Without keys, the app uses extractive summarization fallback.

### 3. Start Metro

```bash
npx react-native start
```

### 4. Run on Android

```bash
# Debug build
npx react-native run-android

# Specific device
npx react-native run-android --deviceId <id>
```

### 5. Notes on map keys

Current map rendering uses `@maplibre/maplibre-react-native` with OSM raster tiles.  
`googleMapsApiKey` manifest placeholder still exists in Android config and can be set later for compatibility needs.

---

## Release Build

```bash
npm run build:android
# Outputs under: android/app/build/outputs/apk/release/
```

> **Before production distribution:** configure a real release signing config in `android/app/build.gradle` (current release build uses debug signing).

---

## API Backend

Default API base URL:

`https://www.worldmonitor.app`

You can override this in **Settings → API Base URL** for self-hosted deployments.

---

## Project Structure

```
.
├── App.tsx
├── index.js
├── android/
└── src/
    ├── api/
    ├── app/
    ├── components/
    │   ├── cards/
    │   └── ui/
    ├── config/
    ├── data/
    ├── hooks/
    ├── i18n/                  # 14 locales
    ├── navigation/
    ├── persistence/
    ├── screens/
    │   ├── Countries/
    │   ├── CountryDetail/
    │   ├── Feed/
    │   ├── Home/
    │   ├── Intelligence/
    │   ├── Map/
    │   └── Settings/
    ├── services/
    ├── store/
    ├── theme/
    ├── types/
    └── utils/
```

---

## Navigation Structure

```
Bottom Tabs
├── Home         → HomeStack
├── Map          → MapStack
├── Feed         → FeedStack
├── Countries    → CountriesStack
├── Intelligence → IntelligenceStack
└── Settings     → SettingsStack

Root Stack
└── NewsDetail   → Full-screen article reader (tab bar hidden)
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `MMKV: JSI not available` | Ensure Hermes is enabled (`android/gradle.properties`: `hermesEnabled=true`). |
| Map tiles fail to load | Check internet access; map uses online OSM raster tiles. |
| `Could not find com.facebook.react:react-android` | Run `npm install` and rebuild. |
| Metro cannot resolve `@/` imports | Check `babel.config.js` has module-resolver alias config. |
| NDK mismatch/build error | Use `ndkVersion=25.1.8937393` in Android build config. |

---

## Runtime Configuration

No `.env` file is required.

Configuration is managed via:

- **Settings screen** (API base URL, provider keys, feature toggles, language, variant)
- **MMKV persistence** (standard/cache/encrypted stores)

---

## Licence

MIT (same as the original Orbisynth project).
