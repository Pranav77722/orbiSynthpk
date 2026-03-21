import { DEFAULT_API_BASE_URL, STORAGE_KEYS } from '@/config';
import { storage } from '@/persistence/storage';
import { ApiError } from '@/types';
import type { CachedPayload, EndpointCircuitStatus, GdeltParams } from '@/types';
import {
  clearAllCircuitStatuses,
  clearCircuitStatus,
  readCachedPayload,
  readCircuitStatus,
  writeCachedPayload,
  writeCircuitStatus,
} from '@/services/storageService';

const EDGE_BASE = 'https://api.worldmonitor.app';
const PROXY = 'https://proxy.worldmonitor.app';

const FIVE_MINUTES = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;

const TTL_MS: Record<string, number> = {
  worldBrief: 5 * 60 * 1000,
  rssProxy: 3 * 60 * 1000,
  opensky: 60 * 1000,
  acled: 60 * 60 * 1000,
  earthquakes: 5 * 60 * 1000,
  polymarket: 5 * 60 * 1000,
  fredIndicators: 60 * 60 * 1000,
  nasaFirms: 15 * 60 * 1000,
};

const jsonHeaders = { 'Content-Type': 'application/json' } as const;

export const getWorldMonitorApiKey = (): string =>
  (storage.getString(STORAGE_KEYS.apiKey) ?? '').trim();

export const hasWorldMonitorApiKey = (): boolean => getWorldMonitorApiKey().length > 0;

const createRequestSignal = (
  signal: AbortSignal | null | undefined,
  timeoutMs: number,
): { signal: AbortSignal; clear: () => void } => {
  const controller = new AbortController();
  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', forwardAbort, { once: true });
    }
  }
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    clear: () => {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', forwardAbort);
    },
  };
};

const normalizeBaseUrl = (value: string): string => {
  const normalized = value.trim().replace(/\/+$/, '');
  if (normalized === 'https://worldmonitor.app') {
    return 'https://www.worldmonitor.app';
  }
  return normalized;
};

const getConfiguredBaseUrl = (): string => {
  const configured = storage.getString(STORAGE_KEYS.apiBaseUrl);
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return normalizeBaseUrl(configured);
  }
  return normalizeBaseUrl(DEFAULT_API_BASE_URL);
};

const resolveUrl = (path: string): string => {
  if (path.startsWith('http')) {
    return path;
  }
  const baseUrl = getConfiguredBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
};

const getAuthHeaders = (): Record<string, string> => {
  const apiKey = getWorldMonitorApiKey();
  if (!apiKey) {
    return {};
  }
  return {
    'X-WorldMonitor-Key': apiKey,
    'X-API-Key': apiKey,
    Authorization: `Bearer ${apiKey}`,
  };
};

const getClientHeaders = (): Record<string, string> => ({
  Referer: 'https://www.worldmonitor.app/',
});

const fetchJSON = async <T>(input: RequestInfo, init?: RequestInit): Promise<T> => {
  const headers = new Headers(init?.headers);
  const clientHeaders = getClientHeaders();
  for (const [name, value] of Object.entries(clientHeaders)) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }
  const authHeaders = getAuthHeaders();
  for (const [name, value] of Object.entries(authHeaders)) {
    headers.set(name, value);
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const requestSignal = createRequestSignal(init?.signal, REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(input, {
      ...init,
      headers,
      signal: requestSignal.signal,
    });

    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      if (response.status === 401) {
        message = 'Unauthorized request.';
      }
      const body = await response.text().catch(() => '');
      throw new ApiError(message, String(input), response.status, body);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      const textPreview = (await response.text()).slice(0, 120);
      throw new ApiError(
        `Unexpected response type for ${String(input)}: ${contentType || 'unknown'} (${textPreview})`,
        String(input),
        response.status,
      );
    }

    return (await response.json()) as T;
  } finally {
    requestSignal.clear();
  }
};

const staleify = <T>(payload: CachedPayload<T>): T & { _stale: true; _staledAt: number } => ({
  ...(payload.data as T),
  _stale: true,
  _staledAt: payload.fetchedAt,
});

const ttl = (key: keyof typeof TTL_MS): number => {
  const value = TTL_MS[key];
  if (typeof value !== 'number') {
    throw new Error(`Missing TTL for ${String(key)}`);
  }
  return value;
};

const withCircuitBreaker = async <T>(
  endpointKey: string,
  fetcher: () => Promise<T>,
  fallbackCacheKey: string,
  ttlMs: number,
): Promise<T> => {
  const now = Date.now();
  const circuit = readCircuitStatus(endpointKey);
  const cached = readCachedPayload<T>(fallbackCacheKey);

  if (circuit?.openUntil && circuit.openUntil > now) {
    if (cached) {
      return staleify(cached) as T;
    }
    throw new ApiError(`Circuit open for ${endpointKey}`, endpointKey, 503);
  }

  try {
    const data = await fetcher();
    writeCachedPayload<T>(fallbackCacheKey, {
      data,
      fetchedAt: now,
      ttlMs,
    });
    clearCircuitStatus(endpointKey);
    return data;
  } catch (error) {
    console.error(`[apiClient] ${endpointKey} request failed:`, error);
    const existing = circuit ?? {
      failures: 0,
      windowStartedAt: now,
    };

    const inWindow = now - existing.windowStartedAt <= FIVE_MINUTES;
    const failures = inWindow ? existing.failures + 1 : 1;
    const windowStartedAt = inWindow ? existing.windowStartedAt : now;
    const next: EndpointCircuitStatus = {
      failures,
      windowStartedAt,
      openUntil: failures >= 3 ? now + FIVE_MINUTES : undefined,
    };
    writeCircuitStatus(endpointKey, next);

    if (cached) {
      return staleify(cached) as T;
    }

    throw error;
  }
};

export const api = {
  worldBrief: <T>() =>
    withCircuitBreaker(
      'worldBrief',
      () => fetchJSON<T>(`${EDGE_BASE}/ai/world-brief`),
      'worldBrief',
      ttl('worldBrief'),
    ),

  classifyArticle: <T>(headline: string) =>
    withCircuitBreaker(
      'classifyArticle',
      () =>
        fetchJSON<T>(`${EDGE_BASE}/ai/classify`, {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ headline }),
        }),
      `classifyArticle:${headline}`,
      24 * 60 * 60 * 1000,
    ),

  extractEntities: <T>(text: string) =>
    withCircuitBreaker(
      'extractEntities',
      () =>
        fetchJSON<T>(`${EDGE_BASE}/ai/ner`, {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ text }),
        }),
      `extractEntities:${text.slice(0, 120)}`,
      24 * 60 * 60 * 1000,
    ),

  rssProxy: <T>(feedUrl: string) =>
    withCircuitBreaker(
      'rssProxy',
      () => fetchJSON<T>(`${PROXY}/rss?url=${encodeURIComponent(feedUrl)}`),
      `rss:${feedUrl}`,
      ttl('rssProxy'),
    ),

  gdelt: <T>(params: GdeltParams) =>
    withCircuitBreaker(
      'gdelt',
      () => fetchJSON<T>(`${EDGE_BASE}/gdelt?${new URLSearchParams(params as Record<string, string>)}`),
      `gdelt:${JSON.stringify(params)}`,
      5 * 60 * 1000,
    ),

  acled: <T>() =>
    withCircuitBreaker('acled', () => fetchJSON<T>(`${EDGE_BASE}/acled`), 'acled', ttl('acled')),

  opensky: <T>() =>
    withCircuitBreaker(
      'opensky',
      () => fetchJSON<T>(`${EDGE_BASE}/opensky`),
      'opensky',
      ttl('opensky'),
    ),

  vessels: <T>() =>
    withCircuitBreaker(
      'vessels',
      () => fetchJSON<T>(`${EDGE_BASE}/vessels`),
      'vessels',
      60 * 1000,
    ),

  earthquakes: <T>() =>
    withCircuitBreaker(
      'earthquakes',
      () => fetchJSON<T>(`${EDGE_BASE}/usgs`),
      'earthquakes',
      ttl('earthquakes'),
    ),

  nasaFirms: <T>() =>
    withCircuitBreaker(
      'nasaFirms',
      () => fetchJSON<T>(`${EDGE_BASE}/nasa-firms`),
      'nasaFirms',
      ttl('nasaFirms'),
    ),

  weather: <T>() =>
    withCircuitBreaker(
      'weather',
      () => fetchJSON<T>(`${EDGE_BASE}/weather`),
      'weather',
      15 * 60 * 1000,
    ),

  internetOutages: <T>() =>
    withCircuitBreaker(
      'internetOutages',
      () => fetchJSON<T>(`${EDGE_BASE}/cloudflare-radar`),
      'internetOutages',
      15 * 60 * 1000,
    ),

  polymarket: <T>(tags: string[]) =>
    withCircuitBreaker(
      'polymarket',
      () => fetchJSON<T>(`${EDGE_BASE}/polymarket?tags=${encodeURIComponent(tags.join(','))}`),
      `polymarket:${tags.join(',')}`,
      ttl('polymarket'),
    ),

  fredIndicators: <T>(series: string[]) =>
    withCircuitBreaker(
      'fredIndicators',
      () => fetchJSON<T>(`${EDGE_BASE}/fred?series=${encodeURIComponent(series.join(','))}`),
      `fredIndicators:${series.join(',')}`,
      ttl('fredIndicators'),
    ),

  cyberThreats: <T>() =>
    withCircuitBreaker(
      'cyberThreats',
      () => fetchJSON<T>(`${EDGE_BASE}/cyber-threats`),
      'cyberThreats',
      5 * 60 * 1000,
    ),
};

export const rebuildApiClient = (): void => {
  // Intentionally no-op: fetch-based client resolves per-request.
};

let initializedForSession = false;

export const initializeApiClientSession = (): void => {
  if (initializedForSession) {
    return;
  }
  clearAllCircuitStatuses();
  initializedForSession = true;
};

export const apiGet = async <T>(path: string): Promise<T> => fetchJSON<T>(resolveUrl(path));

export const apiPost = async <T>(path: string, data: unknown): Promise<T> =>
  fetchJSON<T>(resolveUrl(path), {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(data),
  });
