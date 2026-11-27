// The dashboard's date period (Today / 7 days / 30 days / Custom), shared by the
// website dashboard and the app's Home screen. Moved unchanged from the dashboard page.

export type Preset = "today" | "7d" | "30d" | "custom";

export const PRESETS: { id: Preset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "custom", label: "Custom" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// Local timezone as "+05:30" so the server groups sales by the shop's calendar day
export const tzOffset = () => {
  const mins = -new Date().getTimezoneOffset();
  const sign = mins >= 0 ? "+" : "-";
  const abs = Math.abs(mins);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
};

export interface Period {
  from: Date;
  to: Date;
  days: number;
  groupBy: "day" | "month";
  trendFrom: Date;
  trendTo: Date;
  rangeText: string;
  salesLabel: string;
  previousLabel: string;
  params: {
    from: string;
    to: string;
    trendFrom: string;
    trendTo: string;
    groupBy: "day" | "month";
    tz: string;
  };
}

/** Works out the selected period, the chart window and the labels for it. */
export function buildPeriod(preset: Preset, custom?: { from?: Date; to?: Date }): Period {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);

  let from = today;
  let to = tomorrow;
  if (preset === "7d") from = addDays(today, -6);
  if (preset === "30d") from = addDays(today, -29);
  if (preset === "custom" && custom?.from) {
    from = startOfDay(custom.from);
    to = addDays(startOfDay(custom.to ?? custom.from), 1);
  }
  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS);

  // Chart: a single day gets the last 7 days for context; long ranges go monthly
  const groupBy: "day" | "month" = days > 62 ? "month" : "day";
  const trendFrom =
    days === 1 ? addDays(to, -7) : groupBy === "month" ? new Date(from.getFullYear(), from.getMonth(), 1) : from;
  const trendTo = to;

  const rangeText =
    days === 1
      ? from.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })
      : `${shortDate(from)} – ${addDays(to, -1).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;

  const salesLabel =
    preset === "today"
      ? "Sales today"
      : preset === "7d"
        ? "Sales in the last 7 days"
        : preset === "30d"
          ? "Sales in the last 30 days"
          : days === 1
            ? `Sales on ${shortDate(from)}`
            : "Sales in this period";

  const previousLabel =
    preset === "today"
      ? "yesterday"
      : days === 1
        ? "the day before"
        : `the previous ${days} days`;

  const params = {
    from: from.toISOString(),
    to: to.toISOString(),
    trendFrom: trendFrom.toISOString(),
    trendTo: trendTo.toISOString(),
    groupBy,
    tz: tzOffset(),
  };

  return { from, to, days, groupBy, trendFrom, trendTo, rangeText, salesLabel, previousLabel, params };
}

export interface SalesChartRow {
  key: string;
  label: string;
  fullLabel: string;
  sales: number;
  invoices: number;
}

/** Fills every day (or month) in the chart window, including ones with no sales. */
export function buildSalesChartRows(
  trend: { key: string; sales?: number; invoices?: number }[],
  period: Pick<Period, "groupBy" | "trendFrom" | "trendTo">
): SalesChartRow[] {
  const byKey = new Map<string, any>(trend.map((t) => [t.key, t]));
  const rows: SalesChartRow[] = [];
  if (period.groupBy === "month") {
    for (
      let d = new Date(period.trendFrom);
      d < period.trendTo;
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    ) {
      const key = monthKey(d);
      rows.push({
        key,
        label: d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
        fullLabel: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
        sales: byKey.get(key)?.sales || 0,
        invoices: byKey.get(key)?.invoices || 0,
      });
    }
  } else {
    for (let d = new Date(period.trendFrom); d < period.trendTo; d = addDays(d, 1)) {
      const key = dayKey(d);
      rows.push({
        key,
        label: shortDate(d),
        fullLabel: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long" }),
        sales: byKey.get(key)?.sales || 0,
        invoices: byKey.get(key)?.invoices || 0,
      });
    }
  }
  return rows;
}
