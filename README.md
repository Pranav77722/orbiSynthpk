# Orbisynth

Orbisynth is a React Native Android app for monitoring global risk, breaking news, country-level instability, and live intelligence summaries in one mobile interface.

This repository contains the current mobile build, the UI screenshots in `img-app/`, and the release-ready runtime code for the app.

## What the app does

Orbisynth brings together five core views:

- A home dashboard with breaking news, risk counters, and live summaries
- A map view for regional risk visibility and layer-based intelligence overlays
- A feed view for fast scanning of categorized news streams
- A country view for ranked risk lists and country-by-country comparisons
- An intelligence view for synthesized briefings and high-priority signals

The app is built to help users spot escalation patterns quickly, move from headline to geography, and compare risk across regions without switching tools.

## Screenshots

The images below are stored in `img-app/` and are embedded directly into the README so they render on GitHub.

### Map

![Map view](img-app/Screenshot_20260531-010855.png)

The map screen shows regional risk shading, time-window filters, and a layer switcher for switching between intelligence layers.

### Home

![Home screen](img-app/Screenshot_20260531-010915.png)

The home screen combines a breaking-news banner, summary counters, and a curated live news stream.

### Feed

![Feed screen](img-app/Screenshot_20260531-010919.png)

The feed screen is designed for rapid scanning, with topic filters, time filters, and a single scrollable news stream.

### Countries

![Countries screen](img-app/Screenshot_20260531-010922.png)

The countries screen ranks countries by risk and shows trend direction for quick comparison.

### Intelligence

![Intelligence screen](img-app/Screenshot_20260531-010926.png)

The intelligence screen presents a synthesized world brief, top developments, and priority risk signals.

## Key features

- Dark tactical UI with neon accent colors and mobile-first layouts
- Live news and intelligence brief generation
- Country risk ranking and regional risk filtering
- Map overlays for geographic context and escalation awareness
- Bottom-tab navigation for fast movement between major app sections
- Local persistence for settings, language, and feature choices
- Android-focused release flow with signed build support

## Tech stack

- React Native 0.76
- TypeScript
- React Navigation
- MapLibre for map rendering
- MMKV for persistence
- Zustand for application state
- Notifee and background fetch for runtime updates

## Project structure

```text
.
├── App.tsx
├── index.js
├── android/
├── img-app/
└── src/
    ├── api/
    ├── app/
    ├── components/
    ├── config/
    ├── data/
    ├── hooks/
    ├── i18n/
    ├── navigation/
    ├── persistence/
    ├── screens/
    ├── services/
    ├── store/
    ├── theme/
    ├── types/
    └── utils/
```

## Getting started

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | 18+ |
| JDK | 17 |
| Android Studio / SDK | API 34 |
| Android NDK | 25.1.8937393 |

### Install dependencies

```bash
npm install
```

### Start Metro

```bash
npx react-native start
```

### Run on Android

```bash
npx react-native run-android
```

## Build

### Debug or release build

```bash
npm run build:android
```

### Signed release build

1. Copy the signing template:

```bash
cp android/release-signing.template.properties android/release-signing.properties
```

2. Fill in the signing values in `android/release-signing.properties`.

3. Build the signed APK:

```bash
npm run build:android:signed
```

4. Find the APK under `android/app/build/outputs/apk/release/`.

## Configuration

No `.env` file is required.

Settings are managed inside the app for:

- API base URL
- AI provider keys
- Language selection
- Runtime variant selection
- Feature toggles

The default backend API is `https://www.worldmonitor.app`.

## Troubleshooting

| Problem | Fix |
|---|---|
| MMKV JSI errors | Make sure Hermes is enabled in Android config. |
| Map tiles do not load | Check internet access and confirm the map layer is enabled. |
| React Native module resolution fails | Verify the Babel module resolver alias configuration. |
| Android build fails with NDK mismatch | Use NDK `25.1.8937393`. |

## License

MIT.
