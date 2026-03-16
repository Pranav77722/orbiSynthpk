/**
 * Centralized HTTP client for World Monitor Mobile.
 * Replaces direct fetch() calls and the web app's Vercel Edge Function proxying.
 *
 * Architecture:
 * - Axios instance with baseURL from user settings
 * - Request timeout + retry logic
 * - Typed error handling
 * - Bearer token injection (WORLDMONITOR_API_KEY)
 * - Stale-fallback pattern via response interceptors
 *
 * All domain services import from this module, not from axios directly.
 */

import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { storage } from '@/persistence/storage';
import { STORAGE_KEYS } from '@/config';

const REQUEST_TIMEOUT_MS  = 15_000; // 15s
const MAX_RETRIES         = 2;
const RETRY_DELAY_BASE_MS = 1000;

// ── Create the shared Axios instance ──────────────────────────────────────

function createApiClient(): AxiosInstance {
  const baseURL = storage.getString(STORAGE_KEYS.apiBaseUrl) ?? 'https://worldmonitor.app';

  const client = axios.create({
    baseURL,
    timeout: REQUEST_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  // Inject API key header when configured
  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const apiKey = storage.getString(STORAGE_KEYS.apiKey) ?? '';
    if (apiKey) {
      config.headers['X-API-Key'] = apiKey;
    }
    return config;
  });

  return client;
}

export let apiClient: AxiosInstance = createApiClient();

/**
 * Rebuild the API client when the base URL changes (called from SettingsStore).
 * Existing query hooks automatically pick up the new baseURL on next refetch.
 */
export function rebuildApiClient(): void {
  apiClient = createApiClient();
}

// ── Retry helper ──────────────────────────────────────────────────────────

async function withRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isRetryable(err) || attempt === retries) break;
      await delay(RETRY_DELAY_BASE_MS * (attempt + 1));
    }
  }
  throw lastError;
}

function isRetryable(err: unknown): boolean {
  if (err instanceof AxiosError) {
    // Retry on network errors or 5xx
    const status = err.response?.status ?? 0;
    return !err.response || status >= 500;
  }
  return false;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Public request helpers ─────────────────────────────────────────────────

export async function apiGet<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  return withRetry(async () => {
    const resp = await apiClient.get<T>(path, config);
    return resp.data;
  });
}

export async function apiPost<T>(path: string, data: unknown, config?: AxiosRequestConfig): Promise<T> {
  return withRetry(async () => {
    const resp = await apiClient.post<T>(path, data, config);
    return resp.data;
  });
}

// ── Typed error wrapper ────────────────────────────────────────────────────

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number | null,
    public readonly endpoint: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }

  get isNetworkError(): boolean {
    return this.statusCode === null;
  }

  get isServerError(): boolean {
    return (this.statusCode ?? 0) >= 500;
  }

  get isAuthError(): boolean {
    return this.statusCode === 401 || this.statusCode === 403;
  }
}

export function toApiError(err: unknown, endpoint: string): ApiRequestError {
  if (err instanceof AxiosError) {
    const status = err.response?.status ?? null;
    const message = err.response?.data?.message ?? err.message;
    return new ApiRequestError(message, status, endpoint);
  }
  return new ApiRequestError(String(err), null, endpoint);
}
