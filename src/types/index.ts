import type { VariantKey } from './variant';

export * from './api';
export * from './intelligence';
export * from './map';
export * from './military';
export * from './news';
export * from './signals';
export * from './variant';

export interface MarketData {
  symbol: string;
  name: string;
  display: string;
  price: number | null;
  change: number | null;
  sparkline?: number[];
}

export interface CryptoData {
  name: string;
  symbol: string;
  price: number;
  change: number;
  sparkline?: number[];
}

export type AppVariant = VariantKey;

export interface AppConfig {
  variant: AppVariant;
  apiBaseUrl: string;
  apiKey?: string;
}

export interface Monitor {
  id: string;
  label: string;
  query: string;
  color: string;
}

export interface PanelConfig {
  name: string;
  enabled: boolean;
  priority?: number;
}

export type DataFreshness = 'live' | 'cached' | 'stale' | 'unavailable';

export interface DataState<T> {
  data: T | null;
  freshness: DataFreshness;
  lastUpdated: number | null;
  error?: string;
}
