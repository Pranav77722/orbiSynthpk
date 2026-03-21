import { COLORS } from '@/theme';
import type { ThreatLevel } from '@/types';

export const threatColor = (level: ThreatLevel): string => {
  switch (level) {
    case 'critical':
      return COLORS.threatCritical;
    case 'high':
      return COLORS.threatHigh;
    case 'medium':
      return COLORS.threatMedium;
    case 'low':
      return COLORS.threatLow;
    default:
      return COLORS.threatInfo;
  }
};

export const sourceTierColor = (tier: number): string => {
  switch (tier) {
    case 1:
      return COLORS.accentCyan;
    case 2:
      return COLORS.threatLow;
    case 3:
      return COLORS.textSecondary;
    default:
      return COLORS.textMuted;
  }
};
