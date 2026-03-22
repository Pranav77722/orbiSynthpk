import type { TimeWindow } from '@/types';

const WINDOW_TO_MS: Record<TimeWindow, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '48h': 48 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
};

export const timeWindowToMs = (window: TimeWindow): number => WINDOW_TO_MS[window];

export const inWindow = (timestamp: number, window: TimeWindow, now = Date.now()): boolean =>
  now - timestamp <= timeWindowToMs(window);

export const minutesAgo = (timestamp: number, now = Date.now()): number =>
  Math.floor((now - timestamp) / (60 * 1000));

export const hoursAgo = (timestamp: number, now = Date.now()): number =>
  Math.floor((now - timestamp) / (60 * 60 * 1000));

export const formatRelativeTime = (isoDate: string, now = Date.now()): string => {
  const timestamp = new Date(isoDate).getTime();
  if (!Number.isFinite(timestamp) || timestamp >= now) {
    return 'just now';
  }

  const diffMs = now - timestamp;
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) {
    return 'just now';
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h`;
  }

  return `${Math.floor(hours / 24)}d`;
};
