import type { AnomalyAlert, SignalEvent, SignalType } from '@/types';
import { getString, setString } from '@/persistence';

type BucketKey = `${SignalType}:${string}:${number}:${number}`;

interface Observation {
  timestamp: number;
  value: number;
}

interface WelfordBucket {
  n: number;
  mean: number;
  s: number;
  observations: Observation[];
}

const ROLLING_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
const MIN_SAMPLES = 10;

const LOW_THRESHOLD = 1.5;
const MEDIUM_THRESHOLD = 2.0;
const HIGH_THRESHOLD = 3.0;
const STATE_KEY = 'anomaly_detector_state_v1';
const STATE_SCHEMA_VERSION = 1;
const PERSIST_DEBOUNCE_MS = 500;

const buckets = new Map<BucketKey, WelfordBucket>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

const makeKey = (signal: SignalType, region: string, weekday: number, month: number): BucketKey =>
  `${signal}:${region}:${weekday}:${month}`;

const schedulePersist = (): void => {
  if (persistTimer) {
    clearTimeout(persistTimer);
  }
  persistTimer = setTimeout(() => {
    const serialized = {
      schemaVersion: STATE_SCHEMA_VERSION,
      buckets: Array.from(buckets.entries()),
    };
    setString(STATE_KEY, JSON.stringify(serialized));
  }, PERSIST_DEBOUNCE_MS);
};

const hydrateState = (): void => {
  const raw = getString(STATE_KEY, '');
  if (!raw) {
    return;
  }
  try {
    const parsed = JSON.parse(raw) as {
      schemaVersion?: number;
      buckets?: Array<[BucketKey, WelfordBucket]>;
    };
    if (parsed.schemaVersion !== STATE_SCHEMA_VERSION || !Array.isArray(parsed.buckets)) {
      return;
    }
    buckets.clear();
    for (const [key, bucket] of parsed.buckets) {
      buckets.set(key, bucket);
    }
  } catch (error) {
    console.error('[anomalyDetector] failed to hydrate persisted state', error);
  }
};

hydrateState();

const readBucket = (key: BucketKey): WelfordBucket => {
  const existing = buckets.get(key);
  if (existing) {
    return existing;
  }
  const created: WelfordBucket = { n: 0, mean: 0, s: 0, observations: [] };
  buckets.set(key, created);
  return created;
};

const pruneToRollingWindow = (bucket: WelfordBucket, now: number): void => {
  const from = now - ROLLING_WINDOW_MS;
  const kept = bucket.observations.filter((observation) => observation.timestamp >= from);
  bucket.observations = kept;
  bucket.n = 0;
  bucket.mean = 0;
  bucket.s = 0;

  for (const observation of kept) {
    bucket.n += 1;
    const delta = observation.value - bucket.mean;
    bucket.mean += delta / bucket.n;
    bucket.s += delta * (observation.value - bucket.mean);
  }
};

const stddev = (bucket: WelfordBucket): number => {
  if (bucket.n <= 1) {
    return 0;
  }
  return Math.sqrt(bucket.s / (bucket.n - 1));
};

const getSeverity = (zScore: number): AnomalyAlert['severity'] | null => {
  if (zScore >= HIGH_THRESHOLD) {
    return 'critical';
  }
  if (zScore >= MEDIUM_THRESHOLD) {
    return 'medium';
  }
  if (zScore >= LOW_THRESHOLD) {
    return 'low';
  }
  return null;
};

export interface AnomalyInput {
  signal: SignalType;
  region: string;
  timestamp: number;
  observation: number;
}

export const observeSignal = (input: AnomalyInput): AnomalyAlert | null => {
  const date = new Date(input.timestamp);
  const key = makeKey(input.signal, input.region, date.getUTCDay(), date.getUTCMonth());
  const bucket = readBucket(key);

  pruneToRollingWindow(bucket, input.timestamp);

  const meanBefore = bucket.mean;
  const stdBefore = stddev(bucket);
  const canClassify = bucket.n >= MIN_SAMPLES && stdBefore > 0;
  const zScore = canClassify ? (input.observation - meanBefore) / stdBefore : 0;
  const severity = canClassify ? getSeverity(zScore) : null;

  bucket.n += 1;
  const delta = input.observation - bucket.mean;
  bucket.mean += delta / bucket.n;
  bucket.s += delta * (input.observation - bucket.mean);
  bucket.observations.push({ timestamp: input.timestamp, value: input.observation });
  schedulePersist();

  if (!severity) {
    return null;
  }

  return {
    id: `${key}:${input.timestamp}`,
    signal: input.signal,
    region: input.region,
    zScore,
    severity,
    observed: input.observation,
    mean: meanBefore,
    stddev: stdBefore,
    timestamp: input.timestamp,
  };
};

export const observeSignalEvents = (events: SignalEvent[]): AnomalyAlert[] => {
  const alerts: AnomalyAlert[] = [];
  const grouped = new Map<string, SignalEvent[]>();

  for (const event of events) {
    const region = event.region ?? event.countryCode ?? 'global';
    const key = `${event.type}:${region}:${new Date(event.timestamp).toISOString().slice(0, 13)}`;
    const bucket = grouped.get(key) ?? [];
    bucket.push(event);
    grouped.set(key, bucket);
  }

  for (const [groupKey, groupEvents] of grouped.entries()) {
    const [signal, ...rest] = groupKey.split(':');
    const region = rest[0] ?? 'global';
    const observation = groupEvents.reduce((acc, event) => acc + (event.value ?? 1), 0);
    const latestTimestamp = Math.max(...groupEvents.map((event) => event.timestamp));

    const alert = observeSignal({
      signal: signal as SignalType,
      region,
      timestamp: latestTimestamp,
      observation,
    });
    if (alert) {
      alerts.push(alert);
    }
  }

  return alerts;
};

export const resetAnomalyStateForTests = (): void => {
  buckets.clear();
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
};
