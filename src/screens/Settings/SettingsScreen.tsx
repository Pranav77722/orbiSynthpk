/**
 * Settings screen — replaces the web app's settings.html (standalone HTML page),
 * the SettingsPanel, and various per-panel configure modals.
 *
 * Sections:
 * - Variant (product profile)
 * - API configuration (base URL, keys for AI providers)
 * - Map settings (default layers, clustering)
 * - Feed settings (refresh interval, max items)
 * - Interface (language, theme, alert banner)
 * - Advanced (reset, version info)
 */

import React, { useState } from 'react';
import {
  View, ScrollView, StyleSheet, Text, TextInput,
  Switch, TouchableOpacity, Alert, StatusBar,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { COLORS, SPACING, TYPOGRAPHY, RADIUS, SHADOWS } from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Card } from '@/components/ui/Card';
import { useSettingsStore } from '@/store/settingsStore';
import { VARIANT_META } from '@/config/variants';
import type { AppVariant } from '@/types';

// ── Re-usable field components ──────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return <Text style={fieldStyles.sectionLabel}>{label.toUpperCase()}</Text>;
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={fieldStyles.row}>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={fieldStyles.control}>{children}</View>
    </View>
  );
}

function SecretInput({
  label, placeholder, value, onChangeText,
}: {
  label: string; placeholder: string; value: string; onChangeText: (v: string) => void;
}) {
  const [show, setShow] = useState(false);

  return (
    <View style={fieldStyles.secretContainer}>
      <Text style={fieldStyles.secretLabel}>{label}</Text>
      <View style={fieldStyles.secretRow}>
        <TextInput
          style={fieldStyles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textDim}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity onPress={() => setShow(!show)} style={fieldStyles.eyeBtn}>
          <Text style={fieldStyles.eyeText}>{show ? '🙈' : '👁'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  sectionLabel: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.textDim,
    letterSpacing: 1,
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
  },
  label: {
    flex: 1,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
  },
  control: {
    flexShrink: 0,
    alignItems: 'flex-end',
  },
  secretContainer: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderDim,
  },
  secretLabel: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    marginBottom: SPACING.xs,
  },
  secretRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.bgTertiary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eyeBtn: {
    padding: SPACING.sm,
  },
  eyeText: {
    fontSize: 16,
  },
});

// ── Variant picker ──────────────────────────────────────────────────────────

function VariantPicker({ value, onChange }: { value: AppVariant; onChange: (v: AppVariant) => void }) {
  const variants: AppVariant[] = ['full', 'tech', 'finance', 'happy'];

  return (
    <View style={variantStyles.grid}>
      {variants.map((v) => {
        const meta = VARIANT_META[v];
        const active = v === value;
        return (
          <TouchableOpacity
            key={v}
            style={[variantStyles.chip, active && { borderColor: meta.accentColor, backgroundColor: meta.accentColor + '20' }]}
            onPress={() => onChange(v)}
            activeOpacity={0.8}
          >
            <Text style={variantStyles.icon}>{meta.icon}</Text>
            <Text style={[variantStyles.label, active && { color: meta.accentColor }]}>
              {meta.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const variantStyles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  chip: {
    flex: 1,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElevated,
    gap: 4,
  },
  icon: {
    fontSize: 22,
  },
  label: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.medium,
    color: COLORS.textSecondary,
  },
});

// ── Main screen ────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets     = useSafeAreaInsets();
  const { t, i18n } = useTranslation();

  const {
    variant, apiBaseUrl, enableAiSummaries, enableAlertBanner,
    enableMarketData, enableSatelliteMap, secrets,
    setVariant, setApiBaseUrl, setSecret,
    setEnableAiSummaries, setEnableAlertBanner,
    setEnableMarketData, setEnableSatelliteMap,
  } = useSettingsStore();

  const [localApiUrl, setLocalApiUrl] = useState(apiBaseUrl);

  function commitApiUrl() {
    if (localApiUrl.trim()) {
      setApiBaseUrl(localApiUrl.trim());
    }
  }

  function confirmReset() {
    Alert.alert(
      'Reset Settings',
      'This will clear all preferences and API keys. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            useSettingsStore.setState({
              variant:           'full',
              apiBaseUrl:        'https://worldmonitor.app',
              enableAiSummaries: false,
              enableAlertBanner: true,
              enableMarketData:  true,
              enableSatelliteMap: false,
              secrets: {
                groqApiKey:         '',
                openrouterApiKey:   '',
                ollamaApiUrl:       '',
                ollamaModel:        'llama3',
                finnhubApiKey:      '',
                worldmonitorApiKey: '',
              },
            });
          },
        },
      ],
    );
  }

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'ar', label: 'العربية' },
    { code: 'de', label: 'Deutsch' },
    { code: 'es', label: 'Español' },
    { code: 'fr', label: 'Français' },
    { code: 'it', label: 'Italiano' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'zh', label: '中文' },
  ];

  const currentLang = languages.find((l) => i18n.language.startsWith(l.code))?.label ?? 'English';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.root, { paddingTop: 0 }]}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
        <ScreenHeader title="Settings" />

        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Variant */}
          <SectionLabel label="Product Profile" />
          <View style={styles.section}>
            <View style={styles.variantDescription}>
              <Text style={styles.variantDesc}>
                Choose a variant to filter panels, map layers, and content focus.
              </Text>
            </View>
            <VariantPicker value={variant} onChange={setVariant} />
          </View>

          {/* API Configuration */}
          <SectionLabel label="API Configuration" />
          <View style={styles.section}>
            <View style={fieldStyles.secretContainer}>
              <Text style={fieldStyles.secretLabel}>API Base URL</Text>
              <View style={fieldStyles.secretRow}>
                <TextInput
                  style={fieldStyles.input}
                  value={localApiUrl}
                  onChangeText={setLocalApiUrl}
                  onBlur={commitApiUrl}
                  placeholder="https://worldmonitor.app"
                  placeholderTextColor={COLORS.textDim}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>
              <Text style={styles.hint}>
                Default: https://worldmonitor.app (live Vercel API). Override for self-hosted instances.
              </Text>
            </View>
          </View>

          {/* AI Provider Keys */}
          <SectionLabel label="AI Provider Keys" />
          <View style={styles.section}>
            <SecretInput
              label="Groq API Key"
              placeholder="gsk_..."
              value={secrets.groqApiKey ?? ''}
              onChangeText={(v) => setSecret('groqApiKey', v)}
            />
            <SecretInput
              label="OpenRouter API Key"
              placeholder="sk-or-..."
              value={secrets.openrouterApiKey ?? ''}
              onChangeText={(v) => setSecret('openrouterApiKey', v)}
            />
            <SecretInput
              label="Ollama URL (local)"
              placeholder="http://192.168.1.x:11434"
              value={secrets.ollamaApiUrl ?? ''}
              onChangeText={(v) => setSecret('ollamaApiUrl', v)}
            />
            <View style={fieldStyles.secretContainer}>
              <Text style={fieldStyles.secretLabel}>Ollama Model</Text>
              <TextInput
                style={fieldStyles.input}
                value={secrets.ollamaModel ?? 'llama3'}
                onChangeText={(v) => setSecret('ollamaModel', v)}
                placeholder="llama3"
                placeholderTextColor={COLORS.textDim}
                autoCapitalize="none"
              />
            </View>
            <Text style={styles.hint}>
              Without API keys, AI briefs use extractive summarization. Keys are stored in encrypted local storage and never transmitted to worldmonitor.app.
            </Text>
          </View>

          {/* Feature toggles */}
          <SectionLabel label="Features" />
          <View style={styles.section}>
            <FieldRow label="AI Summaries & Briefs">
              <Switch
                value={enableAiSummaries}
                onValueChange={setEnableAiSummaries}
                thumbColor={enableAiSummaries ? COLORS.accentBlue : COLORS.textDim}
                trackColor={{ true: COLORS.accentBlue + '55', false: COLORS.bgTertiary }}
              />
            </FieldRow>
            <FieldRow label="Alert Banner">
              <Switch
                value={enableAlertBanner}
                onValueChange={setEnableAlertBanner}
                thumbColor={enableAlertBanner ? COLORS.accentBlue : COLORS.textDim}
                trackColor={{ true: COLORS.accentBlue + '55', false: COLORS.bgTertiary }}
              />
            </FieldRow>
            <FieldRow label="Market Data">
              <Switch
                value={enableMarketData}
                onValueChange={setEnableMarketData}
                thumbColor={enableMarketData ? COLORS.accentBlue : COLORS.textDim}
                trackColor={{ true: COLORS.accentBlue + '55', false: COLORS.bgTertiary }}
              />
            </FieldRow>
            <FieldRow label="Satellite Map Layer">
              <Switch
                value={enableSatelliteMap}
                onValueChange={setEnableSatelliteMap}
                thumbColor={enableSatelliteMap ? COLORS.accentBlue : COLORS.textDim}
                trackColor={{ true: COLORS.accentBlue + '55', false: COLORS.bgTertiary }}
              />
            </FieldRow>
          </View>

          {/* Language */}
          <SectionLabel label="Language" />
          <View style={styles.section}>
            <View style={styles.langGrid}>
              {languages.map((lang) => {
                const active = i18n.language.startsWith(lang.code);
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.langChip, active && { borderColor: COLORS.accentBlue, backgroundColor: COLORS.accentBlue + '20' }]}
                    onPress={() => i18n.changeLanguage(lang.code)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.langLabel, active && { color: COLORS.accentBlue }]}>{lang.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Advanced */}
          <SectionLabel label="Advanced" />
          <View style={styles.section}>
            <TouchableOpacity style={styles.dangerRow} onPress={confirmReset}>
              <Text style={styles.dangerText}>Reset All Settings</Text>
            </TouchableOpacity>
          </View>

          {/* Version info */}
          <Text style={styles.version}>Orbisynth · v1.0.0</Text>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  section: {
    backgroundColor: COLORS.bgSecondary,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  hint: {
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    lineHeight: TYPOGRAPHY.xs * 1.6,
    fontStyle: 'italic',
  },
  variantDescription: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  variantDesc: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  langChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElevated,
  },
  langLabel: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
  },
  dangerRow: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
  },
  dangerText: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.error,
    fontWeight: TYPOGRAPHY.medium,
  },
  version: {
    textAlign: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    fontSize: TYPOGRAPHY.xs,
    color: COLORS.textDim,
  },
});
