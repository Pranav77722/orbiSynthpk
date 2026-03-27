import type { TimeWindow } from '@/types';

const WINDOW_TO_MS: Record<TimeWindow, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '48h': 48 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  all: Number.POSITIVE_INFINITY,
};

export const timeWindowToMs = (window: TimeWindow): number => WINDOW_TO_MS[window];

export const inWindow = (timestamp: number, window: TimeWindow, now = Date.now()): boolean =>
  now - timestamp <= timeWindowToMs(window);

export const minutesAgo = (timestamp: number, now = Date.now()): number =>
  Math.floor((now - timestamp) / (60 * 1000));

export const hoursAgo = (timestamp: number, now = Date.now()): number =>
  Math.floor((now - timestamp) / (60 * 60 * 1000));

function toEpochMsFromNumber(value: number): number {
  // Treat small values as seconds (Unix epoch sec); large as milliseconds.
  return value < 1_000_000_000_000 ? value * 1000 : value;
}

export const parseTimestamp = (value: string | number | Date | null | undefined): number | null => {
  if (value == null) {
    return null;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return null;
    }
    return toEpochMsFromNumber(value);
  }

  const raw = value.trim();
  if (!raw) {
    return null;
  }

  // Numeric strings (epoch seconds or milliseconds)
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const numeric = Number(raw);
    if (!Number.isFinite(numeric)) {
      return null;
    }
    return toEpochMsFromNumber(numeric);
  }

  // Handles ISO-8601, RFC-2822, and browser-recognized date strings
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const formatRelativeTime = (
  value: string | number | Date | null | undefined,
  now = Date.now(),
): string => {
  const timestamp = parseTimestamp(value);
  if (!Number.isFinite(timestamp) || timestamp == null || timestamp >= now) {
    return 'Just now';
  }

  const diffMs = now - timestamp;
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) {
    return 'Just now';
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days}d ago`;
  }
  const date = new Date(timestamp);
  const includeYear = date.getFullYear() !== new Date(now).getFullYear();
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
};
