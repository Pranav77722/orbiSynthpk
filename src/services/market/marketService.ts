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
  generatedAt: string;
}

interface ApiCryptoResponse {
  quotes: Array<{
    name: string;
    symbol: string;
    price: number;
    change: number;
    sparkline?: number[];
  }>;
}

interface ApiQuoteListResponse {
  quotes: ApiQuoteItem[];
}

interface StooqQuote {
  symbol: string;
  close: number | null;
  changePct: number | null;
}

const MARKET_REQUEST_TIMEOUT_MS = 3_500;
const MARKET_FALLBACK_CACHE_TTL_MS = 3 * 60 * 1000;

let marketFallbackCache: {
  snapshot: ApiMarketResponse;
  createdAt: number;
} | null = null;

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (error) {
    console.error('[marketService] fetchWithTimeout failed:', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ── Service functions ──────────────────────────────────────────────────────

export async function fetchMarketSnapshot(): Promise<ApiMarketResponse> {
  try {
    const marketSymbols = MARKET_SYMBOLS
      .map((item) => item.symbol)
      .filter((symbol) => !COMMODITY_SYMBOLS.has(symbol));
    const commoditySymbols = MARKET_SYMBOLS
      .map((item) => item.symbol)
      .filter((symbol) => COMMODITY_SYMBOLS.has(symbol));

    const [market, commodities] = await Promise.all([
      apiGet<ApiQuoteListResponse>(`/api/market/v1/list-market-quotes?symbols=${encodeURIComponent(marketSymbols.join(','))}`),
      apiGet<ApiQuoteListResponse>(`/api/market/v1/list-commodity-quotes?symbols=${encodeURIComponent(commoditySymbols.join(','))}`),
    ]);

    return {
      equities: market.quotes,
      commodities: commodities.quotes,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[marketService] fetchMarketSnapshot failed, using fallback:', error);
    return buildFallbackSnapshot();
  }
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
  try {
    const ids = CRYPTO_SYMBOLS
      .map((item) => CRYPTO_ID_BY_SYMBOL[item.symbol])
      .filter(Boolean)
      .join(',');
    const data = await apiGet<ApiCryptoResponse>(`/api/market/v1/list-crypto-quotes?ids=${encodeURIComponent(ids)}`);
    return data.quotes.map((c) => ({
      name: c.name,
      symbol: c.symbol,
      price: c.price,
      change: c.change,
      sparkline: c.sparkline,
    }));
  } catch (error) {
    console.error('[marketService] fetchCrypto failed, using fallback:', error);
    const fallback = await fetchFallbackCrypto();
    if (fallback.length > 0) {
      return fallback;
    }

    return CRYPTO_SYMBOLS.map((item) => ({
      name: item.name,
      symbol: item.symbol,
      price: 0,
      change: 0,
      sparkline: [],
    }));
  }
}

async function fetchStooqQuote(symbol: string): Promise<StooqQuote | null> {
  const response = await fetchWithTimeout(
    `https://stooq.com/q/l/?s=${encodeURIComponent(symbol)}&i=d`,
    MARKET_REQUEST_TIMEOUT_MS,
  );
  if (!response || !response.ok) {
    return null;
  }

  const text = await response.text();
  const line = text.split('\n')[0]?.trim();
  if (!line) {
    return null;
  }

  const columns = line.split(',');
  if (columns.length < 7) {
    return null;
  }

  const open = Number(columns[3]);
  const close = Number(columns[6]);
  if (Number.isNaN(close) || close <= 0) {
    return null;
  }

  let changePct: number | null = null;
  if (!Number.isNaN(open) && open > 0) {
    changePct = ((close - open) / open) * 100;
  }

  return {
    symbol,
    close,
    changePct,
  };
}

async function fetchFallbackEquities(): Promise<MarketData[]> {
  const symbolMap: Record<string, string> = {
    SPY: 'spy.us',
    QQQ: 'qqq.us',
    DIA: 'dia.us',
    VIX: 'vix',
    DXY: 'usdx.f',
    Gold: 'gc.f',
    WTI: 'cl.f',
    '10Y': 'tnx',
  };

  const results: MarketData[] = [];
  for (const item of MARKET_SYMBOLS) {
    const stooqSymbol = symbolMap[item.display] ?? symbolMap[item.symbol] ?? '';
    if (!stooqSymbol) {
      continue;
    }
    const quote = await fetchStooqQuote(stooqSymbol);
    if (!quote) {
      continue;
    }
    results.push({
      symbol: item.symbol,
      name: item.name,
      display: item.display,
      price: quote.close,
      change: quote.changePct,
      sparkline: [],
    });
  }

  return results;
}

async function fetchFallbackCrypto(): Promise<CryptoData[]> {
  const stooqMap: Record<string, string> = {
    BTC: 'btc.v',
    ETH: 'eth.v',
    SOL: 'sol.v',
  };

  const stooqData: CryptoData[] = [];
  for (const item of CRYPTO_SYMBOLS) {
    const symbol = stooqMap[item.symbol];
    if (!symbol) {
      continue;
    }
    const quote = await fetchStooqQuote(symbol);
    if (!quote) {
      continue;
    }
    stooqData.push({
      name: item.name,
      symbol: item.symbol,
      price: quote.close ?? 0,
      change: quote.changePct ?? 0,
      sparkline: [],
    });
  }

  if (stooqData.length > 0) {
    return stooqData;
  }

  try {
    const coingeckoResp = await fetchWithTimeout(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,tether&vs_currencies=usd&include_24hr_change=true',
      MARKET_REQUEST_TIMEOUT_MS,
    );
    if (!coingeckoResp || !coingeckoResp.ok) {
      return [];
    }
    const payload = await coingeckoResp.json() as Record<string, { usd?: number; usd_24h_change?: number }>;

    const map = [
      { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
      { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
      { id: 'solana', symbol: 'SOL', name: 'Solana' },
      { id: 'tether', symbol: 'USDT', name: 'Tether' },
    ];

    const cgMapped: Array<CryptoData | null> = map
      .map((entry) => {
        const coin = payload[entry.id];
        if (!coin || typeof coin.usd !== 'number') {
          return null;
        }
        return {
          name: entry.name,
          symbol: entry.symbol,
          price: coin.usd,
          change: coin.usd_24h_change ?? 0,
          sparkline: [],
        } satisfies CryptoData;
      });

    return cgMapped.filter((item): item is CryptoData => item != null);
  } catch (error) {
    console.error('[marketService] fetchFallbackCrypto failed:', error);
    return [];
  }
}

async function buildFallbackSnapshot(): Promise<ApiMarketResponse> {
  const now = Date.now();
  if (marketFallbackCache && now - marketFallbackCache.createdAt < MARKET_FALLBACK_CACHE_TTL_MS) {
    return marketFallbackCache.snapshot;
  }

  const [equities, crypto] = await Promise.all([
    fetchFallbackEquities(),
    fetchFallbackCrypto(),
  ]);

  const commodities = equities.filter((item) => item.symbol === 'GC=F' || item.symbol === 'CL=F');

  const snapshot = {
    equities,
    commodities,
    generatedAt: new Date().toISOString(),
  };
  marketFallbackCache = {
    snapshot,
    createdAt: now,
  };
  return snapshot;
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

const COMMODITY_SYMBOLS = new Set(['GC=F', 'CL=F']);

export const CRYPTO_SYMBOLS = [
  { symbol: 'BTC',  name: 'Bitcoin',  display: 'BTC' },
  { symbol: 'ETH',  name: 'Ethereum', display: 'ETH' },
  { symbol: 'SOL',  name: 'Solana',   display: 'SOL' },
  { symbol: 'USDT', name: 'Tether',   display: 'USDT' },
];

const CRYPTO_ID_BY_SYMBOL: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  SOL: 'solana',
  USDT: 'tether',
};
