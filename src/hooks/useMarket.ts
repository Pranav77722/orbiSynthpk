/**
 * TanStack Query hooks for market data.
 */

import { useQuery } from '@tanstack/react-query';
import {
  fetchEquities,
  fetchCommodities,
  fetchCrypto,
} from '@/services/market/marketService';
import { QUERY_CACHE_TTL, REFRESH_INTERVALS } from '@/config';

export const marketKeys = {
  all:         () => ['market'] as const,
  equities:    () => ['market', 'equities'] as const,
  commodities: () => ['market', 'commodities'] as const,
  crypto:      () => ['market', 'crypto'] as const,
};

export function useEquities(enabled = true) {
  return useQuery({
    queryKey: marketKeys.equities(),
    queryFn:  fetchEquities,
    staleTime: QUERY_CACHE_TTL.market,
    refetchInterval: REFRESH_INTERVALS.market,
    retry: 2,
    enabled,
  });
}

export function useCommodities(enabled = true) {
  return useQuery({
    queryKey: marketKeys.commodities(),
    queryFn:  fetchCommodities,
    staleTime: QUERY_CACHE_TTL.market,
    refetchInterval: REFRESH_INTERVALS.market,
    retry: 2,
    enabled,
  });
}

export function useCrypto(enabled = true) {
  return useQuery({
    queryKey: marketKeys.crypto(),
    queryFn:  fetchCrypto,
    staleTime: QUERY_CACHE_TTL.market,
    refetchInterval: REFRESH_INTERVALS.market,
    retry: 2,
    enabled,
  });
}
