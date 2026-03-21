import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { colors, radius, shadows } from '@/theme';

export type CardSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info' | null;

interface GlassCardProps {
  severity?: CardSeverity;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  active?: boolean;
}

function severityGradient(severity?: CardSeverity): [string, string] {
  switch (severity) {
    case 'critical':
      return [colors.critical, 'rgba(255, 23, 68, 0)'];
    case 'high':
      return [colors.high, 'rgba(255, 109, 0, 0)'];
    case 'medium':
      return [colors.medium, 'rgba(255, 214, 0, 0)'];
    case 'low':
      return [colors.low, 'rgba(0, 230, 118, 0)'];
    case 'info':
      return [colors.info, 'rgba(64, 196, 255, 0)'];
    default:
      return ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)'];
  }
}

export function GlassCard({
  severity,
  children,
  style,
  onPress,
  active = false,
}: GlassCardProps) {
  const Wrapper = onPress ? TouchableOpacity : View;
  const wrapperProps = onPress ? { onPress, activeOpacity: 0.9 } : {};
  const borderColors = severityGradient(severity);

  return (
    // @ts-ignore onPress shape varies by wrapper
    <Wrapper style={[styles.outer, active && styles.active, style]} {...wrapperProps}>
      <LinearGradient
        pointerEvents="none"
        colors={borderColors}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.leftGradient}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.025)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.sheen}
      />
      <View style={styles.content}>{children}</View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: colors.obsidian,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
    ...shadows.card,
  },
  active: {
    borderColor: colors.plasmaMid,
  },
  leftGradient: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 2,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  content: {
    flex: 1,
  },
});
