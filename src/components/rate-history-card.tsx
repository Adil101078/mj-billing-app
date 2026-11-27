import { useMemo, useState } from "react";
import { History } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketRateDailyRanges } from "@/lib/hooks";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const formatRate = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

// Compact axis ticks: ₹1.29L
const formatLakh = (value: number) =>
  value >= 1_00_000 ? `₹${+(value / 1_00_000).toFixed(2)}L` : `₹${+(value / 1_000).toFixed(0)}k`;

// "2026-11-26" is a calendar day, so build it in local time rather than parsing as UTC
const parseDay = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export function RateHistoryCard() {
  const isMobile = useIsMobile();
  const { data, isLoading, isError } = useMarketRateDailyRanges();
  const items = data?.items ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((item) => item.id === selectedId) ?? items[0];

  const { chartData, highest, lowest } = useMemo(() => {
    const days = selected?.days ?? [];
    const rows = days.map((day) => {
      const date = parseDay(day.date);
      return {
        label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        fullLabel: date.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "long",
        }),
        range: [day.low, day.high],
        high: day.high,
        low: day.low,
      };
    });
    const highest = rows.reduce<(typeof rows)[number] | null>(
      (best, row) => (!best || row.high > best.high ? row : best),
      null
    );
    const lowest = rows.reduce<(typeof rows)[number] | null>(
      (best, row) => (!best || row.low < best.low ? row : best),
      null
    );
    return { chartData: rows, highest, lowest };
  }, [selected]);

  // Hide the whole card when the history API fails or has nothing to show
  if (isError || (!isLoading && chartData.length === 0)) return null;

  return (
    <Card className="min-w-0" data-testid="card-rate-history">
      <CardHeader className="space-y-3 p-4 pb-2 sm:p-6 sm:pb-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Rate history
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Daily high and low over the last {chartData.length || 30} trading days
          </p>
        </div>
        {items.length > 1 && (
          <div
            role="radiogroup"
            aria-label="Rate"
            className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/50 p-1 sm:inline-flex sm:w-auto"
          >
            {items.map((item) => {
              const isSelected = item.id === selected?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "flex h-8 items-center justify-center truncate rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                    isSelected
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        )}
      </CardHeader>
      <CardContent className="p-2 pt-2 sm:p-6 sm:pt-2">
        {isLoading ? (
          <Skeleton className="h-[260px] w-full" />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border text-sm sm:mx-0 mx-2">
              <div className="bg-card px-4 py-3">
                <p className="text-muted-foreground">Highest</p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  {formatRate(highest?.high ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground">{highest?.fullLabel}</p>
              </div>
              <div className="bg-card px-4 py-3">
                <p className="text-muted-foreground">Lowest</p>
                <p className="mt-0.5 font-semibold tabular-nums">{formatRate(lowest?.low ?? 0)}</p>
                <p className="text-xs text-muted-foreground">{lowest?.fullLabel}</p>
              </div>
            </div>
            <div className="mt-4">
              <ResponsiveContainer width="100%" height={isMobile ? 220 : 280}>
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid
                    vertical={false}
                    stroke="hsl(var(--border))"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="label"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={16}
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    width={60}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    domain={[
                      (min: number) => Math.floor((min * 0.995) / 500) * 500,
                      (max: number) => Math.ceil((max * 1.005) / 500) * 500,
                    ]}
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={formatLakh}
                  />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted))", opacity: 0.6 }}
                    content={<RangeTooltip />}
                  />
                  <Bar
                    dataKey="range"
                    fill="hsl(var(--primary))"
                    radius={[3, 3, 3, 3]}
                    maxBarSize={18}
                    minPointSize={2}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function RangeTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{d.fullLabel}</p>
      <p className="mt-1 tabular-nums">High {formatRate(d.high)}</p>
      <p className="tabular-nums">Low {formatRate(d.low)}</p>
    </div>
  );
}
