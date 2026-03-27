# Orbisynth — Mobile Android App

A production-grade React Native Android app built from the intelligence architecture of [Orbisynth / WorldMonitor](https://github.com/koala73/worldmonitor).

This README is aligned to the **current mobile codebase** (release `v1.0.4`) and reflects the completed P1-P3 migration sweep plus the map-render regression fixes.

## Release Highlights (`v1.0.4`)

- Restored map rendering parity with country instability choropleth + conflict-zone polygon overlays.
- Improved conflict marker visibility using severity-based color/radius styling.
- Added resilient sparse-data fallbacks for conflict rendering.
- Hardened map source lifecycle (style readiness + safer source registration/visibility handling).
- Completed deep-link wiring for `orbisynth://...` routes.
- Added background refresh + breaking-news notification runtime wiring.
- Upgraded MMKV secure storage bootstrap to Android Keystore-derived key flow.
- Removed panel/config placeholders and wired key feature toggles into runtime behavior.
- Expanded automated coverage (unit/integration/smoke tests) and bumped versioning to `1.0.4` (`versionCode 4`).

## Feature Status (Current Snapshot)

**Legend:** `✅ IMPLEMENTED` · `🟡 PARTIAL`

| Domain | Status | Current State |
|---|---|---|
| Core architecture & variants | ✅ IMPLEMENTED | 5 runtime variants (`full`, `tech`, `finance`, `commodity`, `happy`) with variant-aware defaults, persisted settings, and panel/layer behavior alignment. |
| News/feed pipeline | ✅ IMPLEMENTED | Digest + RSS fallback pipeline with threat classification, geo enrichment, and expanded source metadata/tiering behavior. |
| Article reader | ✅ IMPLEMENTED | In-app WebView reader with native header, tab-bar-hidden route, loading/error handling, share/open-external actions, and injected cleanup scripts. |
| Map system | ✅ IMPLEMENTED | Registry-backed overlays, choropleth polygons, conflict zones, severity markers, regional presets, and improved source lifecycle stability. |
| Country intelligence | ✅ IMPLEMENTED | Country list, strategic risk ranking, country detail, AI brief section, and signal/economic summary cards are implemented. |
| AI synthesis | 🟡 PARTIAL | Provider chain works (`Ollama → Groq → OpenRouter → extractive`) with surfaced outputs; advanced provider-specific workflows may still vary by environment. |
| Intelligence algorithms | ✅ IMPLEMENTED | CII weighting/conflict floors, anomaly + convergence/focal analyses, and surfaced intelligence outputs are integrated into runtime UI flows. |
| Settings, i18n, persistence | ✅ IMPLEMENTED | 14 locales, comprehensive settings, MMKV persistence, and Android Keystore-backed secure key derivation are wired. |
| Deep linking & background ops | ✅ IMPLEMENTED | React Navigation deep links, Notifee notification runtime, and background refresh wiring are in place. |
| Release hardening | 🟡 PARTIAL | Release configuration hardening is added; final signed production artifact generation still depends on valid keystore env configuration. |

## Completed Migration Items

- [x] Map layer parity and rendering stability updates.
- [x] Heavy-variant feed fallback and resilience improvements.
- [x] React Navigation deep-link integration.
- [x] Notification + background fetch runtime wiring.
- [x] Android Keystore-backed MMKV key hardening.
- [x] Region preset shortcuts in `MapScreen`.
- [x] Intelligence panel placeholder removal and panel completeness updates.
- [x] Runtime consumption of stored feature toggles.
- [x] Anomaly state persistence and algorithm workflow wiring.
- [x] Analysis output surfacing in user-visible panels/cards.
- [x] `liveVideo` config cleanup.
- [x] Feed source metadata/tiering expansion.
- [x] Added automated unit/integration/smoke coverage.
- [x] Android release hardening and `v1.0.4` version bump.

## Remaining Operational Follow-up

- Build and verify a **signed** release APK using valid release keystore environment variables.
- Run final on-device QA pass for map visibility, layer toggles, deep links, and notification flows before distribution.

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

### Production-signed release (recommended)

1. Create `android/release-signing.properties` from template:

```bash
cp android/release-signing.template.properties android/release-signing.properties
```

2. Fill the four values in `android/release-signing.properties`:

- `ORBISYNTH_RELEASE_STORE_FILE`
- `ORBISYNTH_RELEASE_STORE_PASSWORD`
- `ORBISYNTH_RELEASE_KEY_ALIAS`
- `ORBISYNTH_RELEASE_KEY_PASSWORD`

3. Build signed release:

```bash
npm run build:android:signed
```

4. Verify artifact:

```bash
cd android
ls -lh app/build/outputs/apk/release/app-release.apk
sha256sum app/build/outputs/apk/release/app-release.apk
```

`android/app/build.gradle` now reads release signing values from environment variables first, then from `android/release-signing.properties`.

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

MIT.
