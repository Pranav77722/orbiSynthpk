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

import React, { useCallback, useEffect, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Text, TextInput,
  Switch, TouchableOpacity, Alert, StatusBar,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import {
  COLORS, SPACING, TYPOGRAPHY, RADIUS,
  colors, spacing, typography, radius,
} from '@/theme';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { GlassCard } from '@/components/ui/GlassCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { VariantSwitcher } from '@/components/shared/VariantSwitcher';
import { useSettingsStore } from '@/store/settingsStore';
import { queryClient } from '@/app/AppProviders';
import { APP_VERSION } from '@/config';
import { getDefaultMapLayers } from '@/config/variants';

// ── Re-usable field components ──────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return (
    <View style={styles.sectionLabelWrap}>
      <SectionHeader title={label} accentColor={colors.plasma} />
    </View>
  );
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
    backgroundColor: colors.void,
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

// ── Main screen ────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets     = useSafeAreaInsets();
  const { i18n } = useTranslation();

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

  const refreshDataQueries = useCallback(async () => {
    await Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: ['news'] }),
      queryClient.invalidateQueries({ queryKey: ['country'] }),
      queryClient.invalidateQueries({ queryKey: ['market'] }),
      queryClient.invalidateQueries({ queryKey: ['map'] }),
    ]);
  }, []);

  const commitWorldMonitorKey = useCallback(async () => {
    setSecret('worldmonitorApiKey', secrets.worldmonitorApiKey.trim());
    await refreshDataQueries();
  }, [refreshDataQueries, secrets.worldmonitorApiKey, setSecret]);

  function confirmReset() {
    Alert.alert(
      'Reset Settings',
              'This will clear all preferences and API keys. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            setVariant('full');
            setApiBaseUrl('https://www.worldmonitor.app');
            useSettingsStore.getState().setMapLayers(getDefaultMapLayers('full'));
            setEnableAiSummaries(false);
            setEnableAlertBanner(true);
            setEnableMarketData(true);
            setEnableSatelliteMap(false);
            setSecret('groqApiKey', '');
            setSecret('openrouterApiKey', '');
            setSecret('nvidiaApiKeyPrimary', '');
            setSecret('nvidiaApiKeySecondary', '');
            setSecret('ollamaApiUrl', '');
            setSecret('ollamaModel', 'llama3');
            setSecret('finnhubApiKey', '');
            setSecret('worldmonitorApiKey', '');
            queryClient.removeQueries({ queryKey: ['news'] });
            queryClient.removeQueries({ queryKey: ['country'] });
            queryClient.removeQueries({ queryKey: ['market'] });
            queryClient.removeQueries({ queryKey: ['map'] });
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
  const languageCode = typeof i18n.language === 'string' ? i18n.language : 'en';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.root}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bgSecondary} />
        <ScreenHeader title="Settings" />

        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Variant */}
          <SectionLabel label="Product Profile" />
          <GlassCard style={styles.section}>
            <View style={styles.variantDescription}>
              <Text style={styles.variantDesc}>
                Choose a variant to filter panels, map layers, feeds, and AI focus.
              </Text>
            </View>
            <VariantSwitcher value={variant} />
          </GlassCard>

          {/* API Configuration */}
          <SectionLabel label="API Configuration" />
          <GlassCard style={styles.section}>
            <View style={fieldStyles.secretContainer}>
              <Text style={fieldStyles.secretLabel}>API Base URL</Text>
              <View style={fieldStyles.secretRow}>
                <TextInput
                  style={fieldStyles.input}
                  value={localApiUrl}
                  onChangeText={setLocalApiUrl}
                  onBlur={commitApiUrl}
                  placeholder="https://www.worldmonitor.app"
                  placeholderTextColor={COLORS.textDim}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>
              <Text style={styles.hint}>
                Default: https://www.worldmonitor.app.
              </Text>
            </View>
            <SecretInput
              label="WorldMonitor API Key (optional)"
              placeholder="wm_..."
              value={secrets.worldmonitorApiKey ?? ''}
              onChangeText={(value) => setSecret('worldmonitorApiKey', value)}
            />
            <TouchableOpacity style={styles.keySaveBtn} onPress={commitWorldMonitorKey} activeOpacity={0.85}>
              <Text style={styles.keySaveLabel}>Save & Reload</Text>
            </TouchableOpacity>
            <Text style={styles.hint}>
              Keep this empty for normal app use. Add a key only for protected environments.
            </Text>
          </GlassCard>

          {/* AI Provider Keys */}
          <SectionLabel label="AI Provider Keys" />
          <GlassCard style={styles.section}>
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
              label="NVIDIA API Key (Primary)"
              placeholder="nvapi-..."
              value={secrets.nvidiaApiKeyPrimary ?? ''}
              onChangeText={(v) => setSecret('nvidiaApiKeyPrimary', v)}
            />
            <SecretInput
              label="NVIDIA API Key (Secondary)"
              placeholder="nvapi-..."
              value={secrets.nvidiaApiKeySecondary ?? ''}
              onChangeText={(v) => setSecret('nvidiaApiKeySecondary', v)}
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
              Without API keys, AI briefs use extractive summarization. NVIDIA keys are attempted in order (primary then secondary). Keys are stored in encrypted local storage and never transmitted to worldmonitor.app.
            </Text>
          </GlassCard>

          {/* Feature toggles */}
          <SectionLabel label="Features" />
          <GlassCard style={styles.section}>
            <FieldRow label="AI Summaries & Briefs">
              <Switch
                value={enableAiSummaries}
                onValueChange={setEnableAiSummaries}
                thumbColor={enableAiSummaries ? colors.info : colors.textMuted}
                trackColor={{ true: colors.infoMid, false: colors.graphite }}
              />
            </FieldRow>
            <FieldRow label="Alert Banner">
              <Switch
                value={enableAlertBanner}
                onValueChange={setEnableAlertBanner}
                thumbColor={enableAlertBanner ? colors.info : colors.textMuted}
                trackColor={{ true: colors.infoMid, false: colors.graphite }}
              />
            </FieldRow>
            <FieldRow label="Market Data">
              <Switch
                value={enableMarketData}
                onValueChange={setEnableMarketData}
                thumbColor={enableMarketData ? colors.info : colors.textMuted}
                trackColor={{ true: colors.infoMid, false: colors.graphite }}
              />
            </FieldRow>
            <FieldRow label="Satellite Map Layer">
              <Switch
                value={enableSatelliteMap}
                onValueChange={setEnableSatelliteMap}
                thumbColor={enableSatelliteMap ? colors.info : colors.textMuted}
                trackColor={{ true: colors.infoMid, false: colors.graphite }}
              />
            </FieldRow>
          </GlassCard>

          {/* Language */}
          <SectionLabel label="Language" />
          <GlassCard style={styles.section}>
            <View style={styles.langGrid}>
              {languages.map((lang) => {
                const active = languageCode.startsWith(lang.code);
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.langChip, active && { borderColor: colors.infoMid, backgroundColor: colors.infoFaint }]}
                    onPress={() => i18n.changeLanguage(lang.code)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.langLabel, active && { color: colors.info }]}>{lang.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </GlassCard>

          {/* Advanced */}
          <SectionLabel label="Advanced" />
          <GlassCard style={styles.section}>
            <TouchableOpacity style={styles.dangerRow} onPress={confirmReset}>
              <Text style={styles.dangerText}>Reset All Settings</Text>
            </TouchableOpacity>
          </GlassCard>

          {/* Version info */}
          <Text style={styles.version}>{`Orbisynth · v${APP_VERSION}`}</Text>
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
    backgroundColor: colors.void,
  },
  sectionLabelWrap: {
    marginTop: spacing.sm,
  },
  section: {
    marginHorizontal: SPACING.base,
    marginBottom: spacing.sm,
  },
  keySaveBtn: {
    marginHorizontal: SPACING.base,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.infoMid,
    backgroundColor: colors.infoFaint,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  keySaveLabel: {
    ...typography.labelM,
    color: colors.info,
  },
  hint: {
    ...typography.micro,
    color: colors.textMuted,
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    lineHeight: TYPOGRAPHY.xs * 1.4,
    fontStyle: 'italic',
  },
  variantDescription: {
    paddingHorizontal: SPACING.base,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  variantDesc: {
    ...typography.bodyS,
    color: colors.textSecondary,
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
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.ash,
    backgroundColor: colors.graphite,
  },
  langLabel: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  dangerRow: {
    paddingHorizontal: SPACING.base,
    paddingVertical: SPACING.md,
  },
  dangerText: {
    ...typography.labelM,
    color: colors.critical,
  },
  version: {
    textAlign: 'center',
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    ...typography.micro,
    color: colors.textMuted,
  },
});
