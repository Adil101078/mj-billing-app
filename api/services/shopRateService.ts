// Gold rates published by Ritika Keel Bhandar (the same feed their app uses).
// Their server sends no CORS headers, so the browser can't call it directly; we proxy it.
const SHOP_RATES_BASE_URL = (
  process.env.SHOP_RATES_BASE_URL || "https://rkb.shreetrilochan.com"
).replace(/\/+$/, "");

const RATES_TTL_MS = 15 * 1000;
const DAILY_RANGE_TTL_MS = 10 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 8 * 1000;
// How long to keep serving the last good copy while the source is failing
const MAX_STALE_MS = 10 * 60 * 1000;

export interface RatePoint {
  amount: number;
  at: string;
}

export interface ShopRate {
  id: string;
  name: string;
  amount: number;
  high: number;
  low: number;
  trend: "up" | "down";
  note: string;
  updatedAt: string | null;
  // Change since the first rate set today; null when no rate has been set yet today
  change: number | null;
  history: RatePoint[];
}

export interface DailyRange {
  date: string;
  high: number;
  low: number;
}

export interface ShopRateRange {
  id: string;
  name: string;
  days: DailyRange[];
}

export interface CachedResult<T> {
  data: T;
  fetchedAt: string;
  stale: boolean;
}

const toNumber = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// Upstream sends "YYYY-MM-DD HH:mm:ss" in Indian time with no zone
const toIsoIST = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(`${value.trim().replace(" ", "T")}+05:30`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const fetchList = async (path: string): Promise<any[]> => {
  const response = await fetch(`${SHOP_RATES_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Rate source responded with ${response.status} for ${path}`);
  }

  const body: any = await response.json();
  if (!Array.isArray(body?.data)) {
    throw new Error(`Rate source returned an unexpected format for ${path}`);
  }
  return body.data;
};

// Caches a loader's result and falls back to the last good copy when the upstream fails
const cached = <T>(ttlMs: number, loader: () => Promise<T>) => {
  let entry: { data: T; fetchedAt: number } | null = null;
  let inFlight: Promise<T> | null = null;

  return async (): Promise<CachedResult<T>> => {
    if (entry && Date.now() - entry.fetchedAt < ttlMs) {
      return { data: entry.data, fetchedAt: new Date(entry.fetchedAt).toISOString(), stale: false };
    }

    try {
      // Share one upstream call between requests that arrive together
      inFlight ??= loader().finally(() => {
        inFlight = null;
      });
      const data = await inFlight;
      entry = { data, fetchedAt: Date.now() };
      return { data, fetchedAt: new Date(entry.fetchedAt).toISOString(), stale: false };
    } catch (error) {
      if (!entry || Date.now() - entry.fetchedAt > MAX_STALE_MS) throw error;
      console.error("Rate source failed, serving last good copy:", (error as Error).message);
      return { data: entry.data, fetchedAt: new Date(entry.fetchedAt).toISOString(), stale: true };
    }
  };
};

const loadRates = async (): Promise<ShopRate[]> => {
  const [items, historyRows] = await Promise.all([
    fetchList("/home_items"),
    // History only adds the sparkline and daily change, so the rates still show without it
    fetchList("/home_items/history").catch((error) => {
      console.error("Rate history unavailable:", error.message);
      return [] as any[];
    }),
  ]);

  const historyById = new Map<string, RatePoint[]>();
  for (const row of historyRows) {
    const at = toIsoIST(row.recorded_at);
    if (!at) continue;
    const id = String(row.item_id);
    const points = historyById.get(id) ?? [];
    points.push({ amount: toNumber(row.amount), at });
    historyById.set(id, points);
  }

  return items
    .filter((item) => item?.name)
    .map((item) => {
      const id = String(item.id ?? "");
      const history = (historyById.get(id) ?? []).sort((a, b) => a.at.localeCompare(b.at));
      const amount = toNumber(item.amount);
      return {
        id,
        name: String(item.name),
        amount,
        high: toNumber(item.high),
        low: toNumber(item.low),
        trend: item.amount_type === "down" ? "down" : "up",
        note: String(item.extra_text ?? ""),
        updatedAt: toIsoIST(item.last_update),
        change: history.length ? amount - history[0].amount : null,
        history,
      };
    });
};

const loadDailyRanges = async (): Promise<ShopRateRange[]> => {
  const [rangeRows, rates] = await Promise.all([
    fetchList("/home_items/daily-range"),
    getShopRates(),
  ]);

  const byId = new Map<string, DailyRange[]>();
  for (const row of rangeRows) {
    const high = toNumber(row.high);
    const low = toNumber(row.low);
    // Days with no trading (e.g. Sundays) come through as 0 / 0
    if (!row.range_date || (high === 0 && low === 0)) continue;
    const id = String(row.item_id);
    const days = byId.get(id) ?? [];
    days.push({ date: String(row.range_date), high, low });
    byId.set(id, days);
  }

  return rates.data
    .map((rate) => ({
      id: rate.id,
      name: rate.name,
      days: (byId.get(rate.id) ?? []).sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .filter((range) => range.days.length > 0);
};

export const getShopRates = cached(RATES_TTL_MS, loadRates);
export const getShopRateDailyRanges = cached(DAILY_RANGE_TTL_MS, loadDailyRanges);
