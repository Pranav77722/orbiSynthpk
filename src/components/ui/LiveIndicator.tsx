import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, typography } from '@/theme';

export function LiveIndicator() {
  return (
    <View style={styles.container}>
      <View style={styles.dot} />
      <Text style={styles.text}>LIVE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: 'rgba(0,230,118,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(0,230,118,0.30)',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.liveGreen,
  },
  text: {
    ...typography.labelS,
    color: colors.liveGreen,
    letterSpacing: 2,
  },
});
