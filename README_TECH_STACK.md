# Orbisynth Tech Stack

This document lists the current technology stack used by the Orbisynth mobile app.

## Core Platform

- React Native 0.76.9
- React 18.3.1
- TypeScript 5.0.4
- Node.js >= 18
- Android-first native build setup (Gradle + Kotlin)

## Mobile App Architecture

- Navigation: @react-navigation/native, @react-navigation/native-stack, @react-navigation/bottom-tabs
- State management: zustand
- Async server state + caching: @tanstack/react-query, @tanstack/react-query-persist-client
- Networking: axios
- Internationalization: i18next, react-i18next
- Date/time utilities: date-fns

## Mapping and Geospatial

- Map engine: @maplibre/maplibre-react-native
- Additional mapping package in repo: react-native-maps
- Map data strategy: layered sources with clustered markers and polygon overlays

## UI and Interaction

- Bottom sheets: @gorhom/bottom-sheet
- Gestures: react-native-gesture-handler
- Safe areas: react-native-safe-area-context
- Native-like animations: react-native-reanimated
- SVG support: react-native-svg, react-native-svg-transformer
- Icons: react-native-vector-icons
- Haptics: react-native-haptic-feedback
- Gradients: react-native-linear-gradient
- Drag-and-drop lists: react-native-draggable-flatlist
- Markdown rendering: react-native-markdown-display
- Web content: react-native-webview
- Video and media: react-native-video, react-native-youtube-iframe, react-native-view-shot
- Sharing and QR: react-native-share, react-native-qrcode-svg

## Data, Storage, and Background Runtime

- Storage: react-native-mmkv
- Async persistence support: @react-native-async-storage/async-storage
- Background jobs: react-native-background-fetch
- Notifications: @notifee/react-native
- Error monitoring: @sentry/react-native
- Data parsing: fast-xml-parser, papaparse, lodash, immer

## Build Toolchain and Native Tooling

- Metro bundler: @react-native/metro-config
- Babel: @react-native/babel-preset, @babel/core, @babel/preset-env, @babel/preset-typescript
- Path aliases: babel-plugin-module-resolver (alias @ -> src)
- Android Gradle Plugin: 8.5.2
- Kotlin: 1.9.24
- Android SDK levels:
  - minSdkVersion: 24
  - compileSdkVersion: 35
  - targetSdkVersion: 35
- Android NDK: 27.1.12297006

## Testing and Code Quality

- Test framework: jest (preset: react-native)
- E2E smoke tests: custom smoke test under e2e
- Type checking: tsc --noEmit
- Linting: eslint via @react-native/eslint-config

## Project Conventions

- Language: TypeScript-first codebase (.ts/.tsx)
- Module imports: absolute alias via @/
- Folder structure: feature-oriented under src (screens, services, store, hooks, components, theme, types)

## Source of Truth

Stack versions and tooling in this file are based on:

- package.json
- tsconfig.json
- babel.config.js
- metro.config.js
- android/build.gradle
