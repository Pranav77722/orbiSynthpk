export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

export const formatScore = (value: number, precision = 0): string =>
  value.toFixed(precision);

export const formatCompact = (value: number): string =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

export const formatPercent = (value: number, precision = 0): string =>
  `${(value * 100).toFixed(precision)}%`;
