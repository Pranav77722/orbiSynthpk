import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ToastAndroid, Platform, Alert,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { queryClient } from '@/app/AppProviders';
import { useSettingsStore } from '@/store/settingsStore';
import { useMapStore } from '@/store/mapStore';
import { useNewsStore } from '@/store/newsStore';
import { getVariantConfig, VARIANT_KEYS } from '@/config/variants';
import type { AppVariant } from '@/types';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS, useAppTheme } from '@/theme';

function showMessage(message: string): void {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
    return;
  }
  Alert.alert('Orbisynth', message);
}

interface VariantSwitcherProps {
  value: AppVariant;
  onChange?: (variant: AppVariant) => void;
}

export function VariantSwitcher({ value, onChange }: VariantSwitcherProps) {
  const setVariant = useSettingsStore((s) => s.setVariant);
  const variantConfig = useSettingsStore((s) => s.variantConfig);
  const clearLayerOverrides = useMapStore((s) => s.clearLayerOverrides);
  const resetNewsForVariant = useNewsStore((s) => s.resetForVariantChange);
  const { setAccentColor } = useAppTheme();

  const handleSwitch = React.useCallback((nextVariant: AppVariant) => {
    if (nextVariant === value) {
      return;
    }

    setVariant(nextVariant);
    clearLayerOverrides();
    resetNewsForVariant();
    setAccentColor(getVariantConfig(nextVariant).accentColor);
    queryClient.removeQueries({ queryKey: ['news'] });
    queryClient.invalidateQueries({ queryKey: ['news'] });

    const config = getVariantConfig(nextVariant);
    showMessage(`Switched to ${config.displayName} mode — reloading feeds...`);
    onChange?.(nextVariant);
  }, [clearLayerOverrides, onChange, resetNewsForVariant, setAccentColor, setVariant, value]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)}>
        <View style={[styles.focusStrip, { borderColor: variantConfig.accentColor, backgroundColor: `${variantConfig.accentColor}20` }]}>
          <Text style={[styles.focusText, { color: variantConfig.accentColor }]}>
            Focus: {variantConfig.aiPromptFocus}
          </Text>
        </View>
      </Animated.View>
      {VARIANT_KEYS.map((variant) => {
        const config = getVariantConfig(variant);
        const active = value === variant;
        const activeStyle = active
          ? {
              borderWidth: 2,
              borderColor: config.accentColor,
              backgroundColor: `${config.accentColor}26`,
            }
          : null;
        const activeLabelStyle = active ? { color: config.accentColor } : null;
        return (
          <Animated.View
            key={variant}
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(160)}
          >
            <TouchableOpacity
              style={[
                styles.pill,
                activeStyle,
              ]}
              onPress={() => handleSwitch(variant)}
              activeOpacity={0.85}
            >
              <Text style={styles.emoji}>{config.emoji}</Text>
              <Text style={[styles.label, activeLabelStyle]}>
                {config.displayName}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.md,
    gap: SPACING.sm,
  },
  focusStrip: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.sm,
    maxWidth: 320,
    justifyContent: 'center',
  },
  focusText: {
    fontSize: TYPOGRAPHY.xs,
    fontWeight: TYPOGRAPHY.medium,
  },
  pill: {
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgElevated,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.base,
  },
  emoji: {
    fontSize: TYPOGRAPHY.base,
  },
  label: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.medium,
    letterSpacing: 0.2,
  },
});
