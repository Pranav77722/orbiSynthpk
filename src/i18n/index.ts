/**
 * i18n setup for React Native.
 * Replaces browser-based i18next-browser-languagedetector with RN-compatible setup.
 * Language detection uses NativeModules.RNDeviceInfo or falls back to 'en'.
 *
 * Web → Mobile:
 *   i18next-browser-languagedetector  →  manual NativeModules language detection
 *   import.meta.env via Vite           →  static JSON imports
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { NativeModules, Platform } from 'react-native';

// Locale JSON files - statically bundled (no dynamic import needed on mobile).
// All 20 locales from the web app are carried over.
import en from './locales/en.json';
import ar from './locales/ar.json';
import de from './locales/de.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import it from './locales/it.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import nl from './locales/nl.json';
import pl from './locales/pl.json';
import pt from './locales/pt.json';
import ru from './locales/ru.json';
import tr from './locales/tr.json';
import zh from './locales/zh.json';

const resources = {
  en: { translation: en },
  ar: { translation: ar },
  de: { translation: de },
  es: { translation: es },
  fr: { translation: fr },
  it: { translation: it },
  ja: { translation: ja },
  ko: { translation: ko },
  nl: { translation: nl },
  pl: { translation: pl },
  pt: { translation: pt },
  ru: { translation: ru },
  tr: { translation: tr },
  zh: { translation: zh },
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

  // Normalize locale: 'en_US' → 'en', 'zh-Hans' → 'zh'
  return locale.split(/[_-]/)[0] ?? 'en';
}

i18n.use(initReactI18next).init({
  resources,
  lng: detectDeviceLanguage(),
  fallbackLng: 'en',
  supportedLngs: Object.keys(resources),
  interpolation: {
    escapeValue: false, // React Native does not XSS risk
  },
  ns: ['translation'],
  defaultNS: 'translation',
});

export default i18n;
export { detectDeviceLanguage };
