/**
 * i18n setup for React Native.
 * Replaces browser-based i18next-browser-languagedetector with RN-compatible setup.
 * Language detection uses NativeModules.RNDeviceInfo or falls back to 'en'.
 *
 * Web → Mobile:
 *   i18next-browser-languagedetector  →  manual NativeModules language detection
 *   import.meta.env via Vite           →  runtime locale loading
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { NativeModules, Platform } from 'react-native';

const SUPPORTED_LANGS = ['en', 'ar', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'ru', 'tr', 'zh'] as const;
type SupportedLang = typeof SUPPORTED_LANGS[number];

const localeLoaders: Record<SupportedLang, () => Promise<Record<string, unknown>>> = {
  en: () => Promise.resolve(require('./locales/en.json') as Record<string, unknown>),
  ar: () => Promise.resolve(require('./locales/ar.json') as Record<string, unknown>),
  de: () => Promise.resolve(require('./locales/de.json') as Record<string, unknown>),
  es: () => Promise.resolve(require('./locales/es.json') as Record<string, unknown>),
  fr: () => Promise.resolve(require('./locales/fr.json') as Record<string, unknown>),
  it: () => Promise.resolve(require('./locales/it.json') as Record<string, unknown>),
  ja: () => Promise.resolve(require('./locales/ja.json') as Record<string, unknown>),
  ko: () => Promise.resolve(require('./locales/ko.json') as Record<string, unknown>),
  nl: () => Promise.resolve(require('./locales/nl.json') as Record<string, unknown>),
  pl: () => Promise.resolve(require('./locales/pl.json') as Record<string, unknown>),
  pt: () => Promise.resolve(require('./locales/pt.json') as Record<string, unknown>),
  ru: () => Promise.resolve(require('./locales/ru.json') as Record<string, unknown>),
  tr: () => Promise.resolve(require('./locales/tr.json') as Record<string, unknown>),
  zh: () => Promise.resolve(require('./locales/zh.json') as Record<string, unknown>),
};

/**
 * Detect device locale from native layer.
 * Returns ISO 639-1 code (e.g. 'en', 'fr') or 'en' as fallback.
 */
function detectDeviceLanguage(): string {
  const locale: string =
    Platform.OS === 'android'
      ? NativeModules.I18nManager?.localeIdentifier ?? 'en'
      : NativeModules.SettingsManager?.settings?.AppleLocale ??
        NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] ??
        'en';

  return locale.split(/[_-]/)[0] ?? 'en';
}

const normalizeLanguage = (value: string): SupportedLang =>
  (SUPPORTED_LANGS as readonly string[]).includes(value) ? (value as SupportedLang) : 'en';

let loadedLanguages = new Set<SupportedLang>();

async function loadLanguageResources(lang: string): Promise<void> {
  const normalized = normalizeLanguage(lang);
  if (loadedLanguages.has(normalized)) {
    return;
  }
  const translation = await localeLoaders[normalized]();
  i18n.addResourceBundle(normalized, 'translation', translation, true, true);
  loadedLanguages.add(normalized);
}

const deviceLanguage = normalizeLanguage(detectDeviceLanguage());

i18n.use(initReactI18next).init({
  resources: {},
  lng: deviceLanguage,
  fallbackLng: 'en',
  supportedLngs: [...SUPPORTED_LANGS],
  interpolation: {
    escapeValue: false,
  },
  ns: ['translation'],
  defaultNS: 'translation',
});

// Load the active language and English fallback as soon as i18n initializes.
Promise.all([
  loadLanguageResources('en'),
  deviceLanguage === 'en' ? Promise.resolve() : loadLanguageResources(deviceLanguage),
]).catch((error) => {
  console.error('[i18n] initial language preload failed:', error);
});

const baseChangeLanguage = i18n.changeLanguage.bind(i18n);
i18n.changeLanguage = async (lng?: string, callback?: (err: Error | null, t: typeof i18n.t) => void) => {
  const target = normalizeLanguage(lng ?? i18n.language ?? 'en');
  await loadLanguageResources(target);
  return baseChangeLanguage(target, callback);
};

export default i18n;
export { detectDeviceLanguage, loadLanguageResources };
