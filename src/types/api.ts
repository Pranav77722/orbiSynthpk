export type CircuitState = 'closed' | 'open';

export interface CachedPayload<T> {
  data: T;
  fetchedAt: number;
  ttlMs: number;
  stale?: boolean;
  staledAt?: number;
}

export interface EndpointCircuitStatus {
  failures: number;
  windowStartedAt: number;
  openUntil?: number;
}

export interface DataSourceFreshness {
  source: string;
  fetchedAt: number | null;
  status: 'fresh' | 'stale' | 'very_stale' | 'error' | 'disabled';
  errorMessage?: string;
}

export interface ApiErrorPayload {
  message: string;
  statusCode?: number;
  endpoint: string;
}

export class ApiError extends Error {
  readonly statusCode?: number;
  readonly endpoint: string;
  readonly body?: string;

  constructor(message: string, endpoint: string, statusCode?: number, body?: string) {
    super(message);
    this.name = 'ApiError';
    this.endpoint = endpoint;
    this.statusCode = statusCode;
    this.body = body;
  }

  get isUnauthorized(): boolean {
    return this.statusCode === 401;
  }
}

export interface GdeltParams {
  query?: string;
  mode?: 'timelinevol' | 'artlist' | 'tone';
  maxrecords?: string;
  format?: 'json';
  startdatetime?: string;
  enddatetime?: string;
}
