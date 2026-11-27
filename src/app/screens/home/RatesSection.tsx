import { useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketRates, useMcxRates } from "@/lib/hooks";
import type { MarketRate, McxQuote } from "@/lib/api";
import { cn } from "@/lib/utils";
import { BottomSheet } from "../../components/BottomSheet";
import { changeTone, formatChange, formatRupees, formatTime } from "./format";

/** Today's gold rates (2×2 tiles) and the MCX strip. Each source hides when its API fails. */
export function RatesSection() {
  const shop = useMarketRates();
  const mcx = useMcxRates();
  const [openRate, setOpenRate] = useState<MarketRate | null>(null);

  const rates = shop.data?.rates ?? [];
  const quotes = mcx.data?.quotes ?? [];
  const showRates = !shop.isError && (shop.isLoading || rates.length > 0);
  const showMcx = !mcx.isError && (mcx.isLoading || quotes.length > 0);
  if (!showRates && !showMcx) return null;

  const checkedAt = formatTime(shop.data?.fetchedAt);

  return (
    <section aria-labelledby="rates-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="rates-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Today's gold rates
        </h2>
        {showRates && checkedAt && (
          <span className="text-xs text-muted-foreground">
            {shop.data?.stale ? `Old · ${checkedAt}` : checkedAt}
          </span>
        )}
      </div>

      {showRates &&
        (shop.isLoading ? (
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[76px] rounded-xl" />
            ))}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {rates.map((rate) => (
              <li key={rate.id || rate.name}>
                <RateTile rate={rate} onOpen={() => setOpenRate(rate)} />
              </li>
            ))}
          </ul>
        ))}

      {showMcx &&
        (mcx.isLoading ? (
          <Skeleton className="h-14 rounded-xl" />
        ) : (
          <div className="grid grid-cols-2 divide-x rounded-xl border bg-card">
            {quotes.map((quote) => (
              <McxCell key={quote.symbol} quote={quote} stale={Boolean(mcx.data?.stale)} />
            ))}
          </div>
        ))}

      <RateSheet rate={openRate} onClose={() => setOpenRate(null)} />
    </section>
  );
}

function RateTile({ rate, onOpen }: { rate: MarketRate; onOpen: () => void }) {
  const Arrow = rate.trend === "up" ? ArrowUpRight : ArrowDownRight;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full rounded-xl border border-primary/25 bg-primary/[0.07] p-3 text-left active:bg-primary/15"
    >
      <p className="truncate text-sm font-semibold" title={rate.name}>
        {rate.name}
      </p>
      <p className="mt-1 flex items-center gap-1 text-lg font-bold tabular-nums">
        <span className="truncate">{formatRupees(rate.amount)}</span>
        <Arrow
          className={cn(
            "h-4 w-4 shrink-0",
            rate.trend === "up" ? "text-green-700 dark:text-green-500" : "text-destructive"
          )}
          aria-label={rate.trend === "up" ? "Last move up" : "Last move down"}
        />
      </p>
      {rate.change !== null && (
        <p className={cn("text-xs font-medium tabular-nums", changeTone(rate.change))}>
          {formatChange(rate.change)} today
        </p>
      )}
    </button>
  );
}

function McxCell({ quote, stale }: { quote: McxQuote; stale: boolean }) {
  return (
    <div className="min-w-0 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        {!stale && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-600" aria-hidden="true" />}
        {quote.name}
      </p>
      <p className="truncate font-bold tabular-nums">{formatRupees(quote.price)}</p>
      <p className={cn("text-xs font-medium tabular-nums", changeTone(quote.change))}>{formatChange(quote.change)}</p>
    </div>
  );
}

function RateSheet({ rate, onClose }: { rate: MarketRate | null; onClose: () => void }) {
  const updated = formatTime(rate?.updatedAt);
  return (
    <BottomSheet open={rate !== null} onOpenChange={(open) => !open && onClose()} title={rate?.name ?? ""}>
      {rate && (
        <div className="space-y-4 pb-4">
          <div>
            <p className="text-3xl font-bold tabular-nums">{formatRupees(rate.amount)}</p>
            {rate.change !== null && (
              <p className={cn("text-sm font-medium tabular-nums", changeTone(rate.change))}>
                {formatChange(rate.change)} today
              </p>
            )}
            {rate.note && <p className="mt-1 text-sm text-muted-foreground">{rate.note}</p>}
          </div>
          {rate.history.length > 1 && (
            <div
              className={cn(
                "h-28",
                (rate.change ?? 0) >= 0 ? "text-green-700 dark:text-green-500" : "text-destructive"
              )}
              aria-hidden="true"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rate.history} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                  <YAxis hide domain={["dataMin", "dataMax"]} />
                  <Line type="monotone" dataKey="amount" stroke="currentColor" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="text-muted-foreground">Today's high</dt>
              <dd className="font-semibold tabular-nums">{formatRupees(rate.high)}</dd>
            </div>
            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="text-muted-foreground">Today's low</dt>
              <dd className="font-semibold tabular-nums">{formatRupees(rate.low)}</dd>
            </div>
          </dl>
          {updated && <p className="text-sm text-muted-foreground">Set at {updated}</p>}
        </div>
      )}
    </BottomSheet>
  );
}
