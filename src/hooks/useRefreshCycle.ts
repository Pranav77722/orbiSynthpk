import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export const useRefreshCycle = (): void => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const timers = [
      setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['news'] });
      }, 60 * 1000),
      setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['map', 'opensky'] });
      }, 90 * 1000),
      setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['map', 'vessels'] });
      }, 120 * 1000),
      setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['country', 'risk-scores'] });
        queryClient.invalidateQueries({ queryKey: ['map', 'hotspots'] });
      }, 300 * 1000),
      setInterval(() => {
        queryClient.invalidateQueries({ queryKey: ['world-brief'] });
      }, 600 * 1000),
    ];

    return () => {
      timers.forEach((timer) => clearInterval(timer));
    };
  }, [queryClient]);
};
