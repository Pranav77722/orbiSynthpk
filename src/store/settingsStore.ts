/**
 * App settings store.
 * Replaces the web app's settings-manager.ts + localStorage runtime config.
 * Persisted via MMKV.
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { STORAGE_KEYS, DEFAULT_API_BASE_URL, DEFAULT_VARIANT } from '@/config';
import { getObject, setObject, getString, setString, getSecret, setSecret, getBool, setBool } from '@/persistence';
import { getDefaultMapLayers, getVariantConfig, isVariantKey } from '@/config/variants';
import type { AppVariant, MapLayers, VariantConfig } from '@/types';

export interface ApiSecrets {
  groqApiKey: string;
  openrouterApiKey: string;
  nvidiaApiKeyPrimary: string;
  nvidiaApiKeySecondary: string;
  ollamaApiUrl: string;
  ollamaModel: string;
  finnhubApiKey: string;
  worldmonitorApiKey: string;
}

export interface AppSettingsState {
  // Core
  variant: AppVariant;
  variantConfig: VariantConfig;
  apiBaseUrl: string;
  language: string;
  theme: 'dark' | 'light';

  // Map
  mapLayers: MapLayers;

  // AI/API secrets
  secrets: ApiSecrets;

  // Feature toggles
  enableAiSummaries: boolean;
  enableBreakingNewsAlerts: boolean;
  enableBackgroundRefresh: boolean;
  showPropagandaRiskBadges: boolean;
  enableAlertBanner: boolean;
  enableMarketData: boolean;
  enableSatelliteMap: boolean;

  // Actions
  setVariant: (v: AppVariant) => void;
  setApiBaseUrl: (url: string) => void;
  setLanguage: (lang: string) => void;
  setTheme: (t: 'dark' | 'light') => void;
  setMapLayer: (layer: keyof MapLayers, enabled: boolean) => void;
  setMapLayers: (layers: MapLayers) => void;
  resetMapLayersToVariantDefaults: () => void;
  setSecret: (key: keyof ApiSecrets, value: string) => void;
  setEnableAiSummaries: (v: boolean) => void;
  setEnableBreakingNewsAlerts: (v: boolean) => void;
  setEnableBackgroundRefresh: (v: boolean) => void;
  setShowPropagandaRiskBadges: (v: boolean) => void;
  setEnableAlertBanner: (v: boolean) => void;
  setEnableMarketData: (v: boolean) => void;
  setEnableSatelliteMap: (v: boolean) => void;
}

function loadSecrets(): ApiSecrets {
  return {
    groqApiKey:          getSecret(STORAGE_KEYS.groqApiKey),
    openrouterApiKey:    getSecret(STORAGE_KEYS.openrouterApiKey),
    nvidiaApiKeyPrimary: getSecret(STORAGE_KEYS.nvidiaApiKeyPrimary),
    nvidiaApiKeySecondary: getSecret(STORAGE_KEYS.nvidiaApiKeySecondary),
    ollamaApiUrl:        getSecret(STORAGE_KEYS.ollamaApiUrl),
    ollamaModel:         getSecret(STORAGE_KEYS.ollamaModel),
    finnhubApiKey:       getSecret('wm-finnhub-api-key'),
    worldmonitorApiKey:  getSecret(STORAGE_KEYS.apiKey),
  };
}

const rawStoredVariant = getString(STORAGE_KEYS.variant);
const storedVariant: AppVariant = isVariantKey(rawStoredVariant) ? rawStoredVariant : DEFAULT_VARIANT;
if (!isVariantKey(rawStoredVariant) && rawStoredVariant) {
  setString(STORAGE_KEYS.variant, storedVariant);
}
const storedLayers  = getObject<MapLayers>(STORAGE_KEYS.mapLayers, getDefaultMapLayers(storedVariant));

export const useSettingsStore = create<AppSettingsState>()(
  subscribeWithSelector((set, get) => ({
    variant:    storedVariant,
    variantConfig: getVariantConfig(storedVariant),
    apiBaseUrl: getString(STORAGE_KEYS.apiBaseUrl) || DEFAULT_API_BASE_URL,
    language:   getString(STORAGE_KEYS.language) || 'en',
    theme:      (getString(STORAGE_KEYS.theme) || 'dark') as 'dark' | 'light',
    mapLayers:  storedLayers,
    secrets:    loadSecrets(),
    enableAiSummaries:          getBool('wm-enable-ai-summaries', true),
    enableBreakingNewsAlerts:   getBool('wm-enable-breaking-alerts', true),
    enableBackgroundRefresh:    getBool('wm-enable-bg-refresh', true),
    showPropagandaRiskBadges:   getBool('wm-propaganda-badges', true),
    enableAlertBanner:          getBool('wm-enable-alert-banner', true),
    enableMarketData:           getBool('wm-enable-market-data', true),
    enableSatelliteMap:         getBool('wm-enable-satellite-map', false),

    setVariant: (v) => {
      setString(STORAGE_KEYS.variant, v);
      // Reset map layers to new variant defaults
      const newLayers = getDefaultMapLayers(v);
      setObject(STORAGE_KEYS.mapLayers, newLayers);
      set({ variant: v, variantConfig: getVariantConfig(v), mapLayers: newLayers });
    },

    setApiBaseUrl: (url) => {
      setString(STORAGE_KEYS.apiBaseUrl, url);
      set({ apiBaseUrl: url });
    },

    setLanguage: (lang) => {
      setString(STORAGE_KEYS.language, lang);
      set({ language: lang });
    },

    setTheme: (t) => {
      setString(STORAGE_KEYS.theme, t);
      set({ theme: t });
    },

    setMapLayer: (layer, enabled) => {
      const updated = { ...get().mapLayers, [layer]: enabled };
      setObject(STORAGE_KEYS.mapLayers, updated);
      set({ mapLayers: updated });
    },

    setMapLayers: (layers) => {
      setObject(STORAGE_KEYS.mapLayers, layers);
      set({ mapLayers: layers });
    },

    resetMapLayersToVariantDefaults: () => {
      const defaults = getDefaultMapLayers(get().variant);
      setObject(STORAGE_KEYS.mapLayers, defaults);
      set({ mapLayers: defaults });
    },

    setSecret: (key, value) => {
      const keyMap: Record<keyof ApiSecrets, string> = {
        groqApiKey:         STORAGE_KEYS.groqApiKey,
        openrouterApiKey:   STORAGE_KEYS.openrouterApiKey,
        nvidiaApiKeyPrimary: STORAGE_KEYS.nvidiaApiKeyPrimary,
        nvidiaApiKeySecondary: STORAGE_KEYS.nvidiaApiKeySecondary,
        ollamaApiUrl:       STORAGE_KEYS.ollamaApiUrl,
        ollamaModel:        STORAGE_KEYS.ollamaModel,
        finnhubApiKey:      'wm-finnhub-api-key',
        worldmonitorApiKey: STORAGE_KEYS.apiKey,
      };
      setSecret(keyMap[key], value);
      set((s) => ({ secrets: { ...s.secrets, [key]: value } }));
    },

    setEnableAiSummaries: (v) => {
      setBool('wm-enable-ai-summaries', v);
      set({ enableAiSummaries: v });
    },
    setEnableBreakingNewsAlerts: (v) => {
      setBool('wm-enable-breaking-alerts', v);
      set({ enableBreakingNewsAlerts: v });
    },
    setEnableBackgroundRefresh: (v) => {
      setBool('wm-enable-bg-refresh', v);
      set({ enableBackgroundRefresh: v });
    },
    setShowPropagandaRiskBadges: (v) => {
      setBool('wm-propaganda-badges', v);
      set({ showPropagandaRiskBadges: v });
    },
    setEnableAlertBanner: (v) => {
      setBool('wm-enable-alert-banner', v);
      set({ enableAlertBanner: v });
    },
    setEnableMarketData: (v) => {
      setBool('wm-enable-market-data', v);
      set({ enableMarketData: v });
    },
    setEnableSatelliteMap: (v) => {
      setBool('wm-enable-satellite-map', v);
      set({ enableSatelliteMap: v });
    },
  })),
);
