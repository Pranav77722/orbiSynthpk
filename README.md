# Orbisynth — Mobile Android App

A production-grade React Native Android application built from the intelligence and data architecture of [Orbisynth](https://github.com/koala73/worldmonitor).

## Features

| Feature | Status |
|---|---|
| News feed (categorised, dedup, velocity) | ✅ |
| Country intelligence (risk scores, signals, timelines) | ✅ |
| Interactive map (layers, markers, clustering) | ✅ |
| AI world brief / country briefs | ✅ |
| Strategic risk ranking | ✅ |
| Active hotspot tracker | ✅ |
| Market data (equities, commodities, crypto) | ✅ |
| Breaking news alert banner | ✅ |
| Variant system (full / tech / finance / happy) | ✅ |
| 14 language localisations | ✅ |
| Offline / stale-data fallback | ✅ |
| Encrypted local storage for API keys | ✅ |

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
cd mobile-app
npm install
```

### 2. Configure Google Maps

Open `android/app/src/main/AndroidManifest.xml` and replace:

```xml
android:value="YOUR_GOOGLE_MAPS_API_KEY"
```

With your key from [Google Cloud Console](https://console.cloud.google.com/) (enable **Maps SDK for Android**).

### 3. (Optional) Configure AI providers

Obtain one or more AI provider keys for intelligent briefs:

| Provider | Where to get it |
|---|---|
| Groq | https://console.groq.com |
| OpenRouter | https://openrouter.ai/keys |
| Ollama (local) | Run `ollama serve` on your local network |

Enter keys in **Settings → AI Provider Keys** after first launch.  
Without keys, briefs use extractive summarisation (always works, no network needed).

### 4. Start Metro bundler

```bash
npx react-native start
```

### 5. Build and run on device / emulator

```bash
# Debug build
npx react-native run-android

# Or target a specific device
npx react-native run-android --deviceId <id>
```

---

## Release Build

```bash
cd android
./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release-unsigned.apk
```

> **Sign your APK** before distribution. Update `android/app/build.gradle` `signingConfigs.release` with your production keystore.

---

## API Backend

The mobile app consumes the **existing live Vercel API** at `https://worldmonitor.app` by default.

You can override this in **Settings → API Base URL** to point at a self-hosted instance.

No additional backend is needed for the mobile app to function.

---

## Project Structure

```
mobile-app/
├── App.tsx                     # Root component
├── index.js                    # RN entry point
├── android/                    # Android project files
└── src/
    ├── api/                    # Axios client
    ├── app/                    # AppProviders, bootstrap
    ├── components/             # Shared UI components
    │   ├── cards/              # NewsCard, MarketRow, CountryRiskRow
    │   └── ui/                 # Card, ScreenHeader, BreakingNewsBanner
    ├── config/                 # Constants, variants, alert keywords
    ├── hooks/                  # TanStack Query hooks
    ├── i18n/                   # react-i18next setup + 14 locales
    ├── navigation/             # RootNavigator (tabs + stacks)
    ├── persistence/            # MMKV storage layer
    ├── screens/
    │   ├── Countries/          # Country list
    │   ├── CountryDetail/      # Country intel, AI brief, signals
    │   ├── Feed/               # News feed + article detail
    │   ├── Home/               # Dashboard
    │   ├── Intelligence/       # World brief, hotspots, risk table
    │   ├── Map/                # Interactive map with layers
    │   └── Settings/           # All user preferences
    ├── services/               # Domain services (news, country, AI, market, map)
    ├── store/                  # Zustand stores (settings, news, map)
    ├── theme/                  # Design tokens, variant themes
    ├── types/                  # TypeScript domain types
    └── utils/                  # Threat classifier, helpers
```

---

## Navigation Structure

```
Bottom Tabs
├── Home         → HomeStack (dashboard → country detail → news detail)
├── Map          → MapStack  (map → country detail → news detail)
├── Feed         → FeedStack (feed → news detail)
├── Countries    → CountriesStack (list → country detail → news detail)
├── Intelligence → IntelligenceStack (world brief / hotspots → country detail)
└── Settings     → SettingsStack
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `MMKV: JSI not available` | Enable Hermes in `gradle.properties`: `hermesEnabled=true` |
| Map not showing | Add Google Maps API key to `AndroidManifest.xml` |
| `Could not find com.facebook.react:react-android` | Run `npm install` then rebuild |
| Metro bundler can't resolve `@/` paths | Verify `babel.config.js` has `babel-plugin-module-resolver` |
| Build fails with NDK error | Set `ndkVersion=25.1.8937393` in `android/build.gradle` |

---

## Environment Variables

No `.env` file is required. All configuration is done at runtime via:
- **Settings screen** (API URL, AI keys, toggles)
- **MMKV encrypted storage** (API keys stored securely on-device)

---

## Licence

MIT (same as the original Orbisynth project).
