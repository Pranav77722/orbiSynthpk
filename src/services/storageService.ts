import { MMKV } from 'react-native-mmkv';
import type { CachedPayload, EndpointCircuitStatus } from '@/types';

const storage = new MMKV({ id: 'orbisynth-service-storage' });

const circuitKey = (endpoint: string): string => `circuit:${endpoint}`;
const cacheKey = (key: string): string => `cache:${key}`;

const parseJSON = <T>(value: string | undefined): T | null => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

export const readCircuitStatus = (endpoint: string): EndpointCircuitStatus | null =>
  parseJSON<EndpointCircuitStatus>(storage.getString(circuitKey(endpoint)));

export const writeCircuitStatus = (endpoint: string, status: EndpointCircuitStatus): void => {
  storage.set(circuitKey(endpoint), JSON.stringify(status));
};

export const clearCircuitStatus = (endpoint: string): void => {
  storage.delete(circuitKey(endpoint));
};

export const clearAllCircuitStatuses = (): void => {
  const keys = storage.getAllKeys();
  for (const key of keys) {
    if (key.startsWith('circuit:')) {
      storage.delete(key);
    }
  }
};

export const readCachedPayload = <T>(key: string): CachedPayload<T> | null =>
  parseJSON<CachedPayload<T>>(storage.getString(cacheKey(key)));

export const writeCachedPayload = <T>(key: string, payload: CachedPayload<T>): void => {
  storage.set(cacheKey(key), JSON.stringify(payload));
};

export const removeCachedPayload = (key: string): void => {
  storage.delete(cacheKey(key));
};
