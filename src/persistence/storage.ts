/**
 * MMKV-backed persistent storage.
 * Replaces browser localStorage + IndexedDB from the web app.
 *
 * Web → Mobile:
 *   localStorage.getItem/setItem  →  storage.getString / storage.set
 *   IndexedDB (snapshots/baselines) → SQLite via react-native-sqlite-storage (optional)
 *                                     or MMKV for smaller payloads
 *
 * This module is the single import point for all persistence operations in the app.
 */

import { MMKV } from 'react-native-mmkv';

// Primary storage instance. All app preferences, settings, and lightweight cache.
export const storage = new MMKV({ id: 'world-monitor-storage' });

// Separate instance for larger serialized objects (e.g. news snapshots, risk cache).
// Keeps the main store fast by avoiding large string deserialization.
export const cacheStorage = new MMKV({ id: 'world-monitor-cache' });

// Separate instance for encrypted secrets (API keys).
// MMKV supports encryption via encryptionKey; key should be generated per device.
// For now we use a fixed salt; a production app would derive this from device keychain.
export const secureStorage = new MMKV({
  id: 'world-monitor-secure',
  encryptionKey: 'wm-secure-v1', // TODO: derive from Android Keystore in production
});

// ── Typed helpers ──────────────────────────────────────────────────────────

export function getString(key: string, defaultValue = ''): string {
  return storage.getString(key) ?? defaultValue;
}

export function setString(key: string, value: string): void {
  storage.set(key, value);
}

export function getObject<T>(key: string, defaultValue: T): T {
  const raw = storage.getString(key);
  if (!raw) {return defaultValue;}
  try {
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

export function setObject<T>(key: string, value: T): void {
  storage.set(key, JSON.stringify(value));
}

export function getBool(key: string, defaultValue = false): boolean {
  return storage.getBoolean(key) ?? defaultValue;
}

export function setBool(key: string, value: boolean): void {
  storage.set(key, value);
}

export function remove(key: string): void {
  storage.delete(key);
}

// ── Cache storage helpers ──────────────────────────────────────────────────

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export function getCached<T>(key: string): CacheEntry<T> | null {
  const raw = cacheStorage.getString(key);
  if (!raw) {return null;}
  try {
    return JSON.parse(raw) as CacheEntry<T>;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, timestamp: Date.now() };
  cacheStorage.set(key, JSON.stringify(entry));
}

export function isCacheStale(entry: CacheEntry<unknown>, ttlMs: number): boolean {
  return Date.now() - entry.timestamp > ttlMs;
}

export function clearCache(): void {
  cacheStorage.clearAll();
}

// ── Secure (secret) helpers ────────────────────────────────────────────────

export function getSecret(key: string): string {
  return secureStorage.getString(key) ?? '';
}

export function setSecret(key: string, value: string): void {
  secureStorage.set(key, value);
}

export function removeSecret(key: string): void {
  secureStorage.delete(key);
}
