import { useQuery } from '@tanstack/react-query';
import { marketRatesAPI } from '../api';

const RATES_REFRESH_MS = 30 * 1000;
const MCX_REFRESH_MS = 5 * 1000;
const DAILY_RANGE_REFRESH_MS = 10 * 60 * 1000;

// Shop rates with today's changes
export function useMarketRates() {
  return useQuery({
    queryKey: ['market-rates'],
    queryFn: () => marketRatesAPI.get(),
    refetchInterval: RATES_REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: RATES_REFRESH_MS,
    retry: 1,
  });
}

// Live GOLD MCX / SILVER MCX
export function useMcxRates() {
  return useQuery({
    queryKey: ['market-rates', 'mcx'],
    queryFn: () => marketRatesAPI.getMcx(),
    refetchInterval: MCX_REFRESH_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: MCX_REFRESH_MS,
    retry: 1,
  });
}

// Daily high/low over the last 30 days
export function useMarketRateDailyRanges() {
  return useQuery({
    queryKey: ['market-rates', 'daily-range'],
    queryFn: () => marketRatesAPI.getDailyRanges(),
    refetchInterval: DAILY_RANGE_REFRESH_MS,
    refetchIntervalInBackground: false,
    staleTime: DAILY_RANGE_REFRESH_MS,
    retry: 1,
  });
}
