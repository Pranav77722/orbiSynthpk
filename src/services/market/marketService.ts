/**
 * Market data service.
 * Calls the existing Vercel /api/market endpoints.
 * Replaces the web app's market/index.ts which called Finnhub/Yahoo directly
 * from the browser — moved behind the proxy to avoid CORS and key exposure.
 */

import { apiGet } from '@/api/client';
import type { MarketData, CryptoData } from '@/types';

// ── Response types (mirrors proto MarketService) ───────────────────────────

interface ApiQuoteItem {
  symbol: string;
  name: string;
  display: string;
  price: number | null;
  change: number | null;
  sparkline?: number[];
}

interface ApiMarketResponse {
  equities: ApiQuoteItem[];
  commodities: ApiQuoteItem[];
  crypto: ApiQuoteItem[];
  generatedAt: string;
}

interface ApiCryptoResponse {
  coins: Array<{
    name: string;
    symbol: string;
    price: number;
    change24h: number;
    sparkline?: number[];
  }>;
}

// ── Service functions ──────────────────────────────────────────────────────

export async function fetchMarketSnapshot(): Promise<ApiMarketResponse> {
  return apiGet<ApiMarketResponse>('/api/market/v1/snapshot');
}

export async function fetchEquities(): Promise<MarketData[]> {
  const snapshot = await fetchMarketSnapshot();
  return snapshot.equities.map((item) => ({
    symbol: item.symbol,
    name: item.name,
    display: item.display,
    price: item.price,
    change: item.change,
    sparkline: item.sparkline,
  }));
}

export async function fetchCommodities(): Promise<MarketData[]> {
  const snapshot = await fetchMarketSnapshot();
  return snapshot.commodities.map((item) => ({
    symbol: item.symbol,
    name: item.name,
    display: item.display,
    price: item.price,
    change: item.change,
    sparkline: item.sparkline,
  }));
}

export async function fetchCrypto(): Promise<CryptoData[]> {
  const data = await apiGet<ApiCryptoResponse>('/api/market/v1/crypto');
  return data.coins.map((c) => ({
    name: c.name,
    symbol: c.symbol,
    price: c.price,
    change: c.change24h,
    sparkline: c.sparkline,
  }));
}

// Ticker symbols displayed on the markets screen (matches web app's MARKET_SYMBOLS)
export const MARKET_SYMBOLS = [
  { symbol: 'SPY',  name: 'S&P 500',     display: 'SPY' },
  { symbol: 'QQQ',  name: 'NASDAQ 100',  display: 'QQQ' },
  { symbol: 'DIA',  name: 'Dow Jones',   display: 'DIA' },
  { symbol: 'VIX',  name: 'Volatility',  display: 'VIX' },
  { symbol: 'GC=F', name: 'Gold',        display: 'Gold' },
  { symbol: 'CL=F', name: 'WTI Crude',   display: 'WTI' },
  { symbol: 'DX-Y', name: 'US Dollar',   display: 'DXY' },
  { symbol: 'TNX',  name: '10Y Treasury',display: '10Y' },
];

export const CRYPTO_SYMBOLS = [
  { symbol: 'BTC',  name: 'Bitcoin',  display: 'BTC' },
  { symbol: 'ETH',  name: 'Ethereum', display: 'ETH' },
  { symbol: 'SOL',  name: 'Solana',   display: 'SOL' },
  { symbol: 'USDT', name: 'Tether',   display: 'USDT' },
];
