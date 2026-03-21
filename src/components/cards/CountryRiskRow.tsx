/**
 * Country risk row — used in the Countries screen list.
 */

import React, { memo } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';

import type { EscalationTrend } from '@/types';
import { CIIScoreBar } from '@/components/ui/CIIScoreBar';

interface CountryRiskRowProps {
  code: string;
  name: string;
  score?: number;
  trend?: EscalationTrend;
  onPress: (code: string) => void;
}

function CountryRiskRowComponent({ code, name, score, trend, onPress }: CountryRiskRowProps) {
  const safeScore = typeof score === 'number' ? score : 0;

  return (
    <TouchableOpacity style={styles.row} onPress={() => onPress(code)} activeOpacity={0.75}>
      <CIIScoreBar code={code} name={name} score={safeScore} trend={trend} />
    </TouchableOpacity>
  );
}

export const CountryRiskRow = memo(CountryRiskRowComponent);

const styles = StyleSheet.create({
  row: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(42,42,62,0.5)',
  },
});
