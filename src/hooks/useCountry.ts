/**
 * TanStack Query hooks for country intelligence data.
 */

import { useQuery } from '@tanstack/react-query';
import {
  fetchCountryIntelligence,
  fetchRiskScores,
  fetchCountryStrategicRisks,
} from '@/services/country/countryService';
import { QUERY_CACHE_TTL, REFRESH_INTERVALS } from '@/config';

export const countryKeys = {
  all:       () => ['country'] as const,
  riskScores: () => ['country', 'risk-scores'] as const,
  detail:    (code: string) => ['country', 'detail', code] as const,
  strategic: () => ['country', 'strategic-risks'] as const,
};

export function useRiskScores() {
  return useQuery({
    queryKey: countryKeys.riskScores(),
    queryFn:  fetchRiskScores,
    staleTime: QUERY_CACHE_TTL.intelligence,
    refetchInterval: REFRESH_INTERVALS.intelligence,
    retry: 2,
  });
}

export function useCountryIntelligence(countryCode: string) {
  return useQuery({
    queryKey: countryKeys.detail(countryCode),
    queryFn:  () => fetchCountryIntelligence(countryCode),
    staleTime: QUERY_CACHE_TTL.country,
    refetchInterval: REFRESH_INTERVALS.country,
    retry: 2,
    enabled: Boolean(countryCode),
  });
}

export function useStrategicRisks() {
  return useQuery({
    queryKey: countryKeys.strategic(),
    queryFn:  fetchCountryStrategicRisks,
    staleTime: QUERY_CACHE_TTL.intelligence,
    refetchInterval: REFRESH_INTERVALS.intelligence,
    retry: 2,
  });
}
