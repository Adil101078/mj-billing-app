import { ArrowDownRight, ArrowUpRight, Coins } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketRates, useMcxRates } from "@/lib/hooks";
import type { MarketRate, McxQuote } from "@/lib/api";
import { cn } from "@/lib/utils";

const formatRate = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatChange = (amount: number) =>
  `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${formatRate(Math.abs(amount))}`;

const formatTime = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
    : null;

// MCX quotes gold per 10 g and silver per kg
const MCX_UNIT: Record<McxQuote["symbol"], string> = {
  gold: "per 10 g",
  silver: "per kg",
};

const RATE_NAME_CHIP =
  "inline-block max-w-full truncate rounded-md border border-primary/30 bg-primary/15 px-2 py-0.5 text-sm font-semibold tracking-wide text-foreground sm:text-base";

// Each source is hidden on its own when its API fails; the card goes when both do
export function MarketRatesCard() {
  const shop = useMarketRates();
  const mcx = useMcxRates();

  const rates = shop.data?.rates ?? [];
  const quotes = mcx.data?.quotes ?? [];
  const showRates = !shop.isError && (shop.isLoading || rates.length > 0);
  const showMcx = !mcx.isError && (mcx.isLoading || quotes.length > 0);

  if (!showRates && !showMcx) return null;

  const checkedAt = formatTime(shop.data?.fetchedAt);

  return (
    <Card className="min-w-0" data-testid="card-market-rates">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-primary" />
            Today's gold rates
          </CardTitle>
          {showRates && checkedAt && (
            <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {shop.data?.stale
                ? `Couldn't refresh. Showing rates from ${checkedAt}.`
                : `Checked at ${checkedAt}`}
            </p>
          )}
        </div>
        {showRates && shop.isFetching && !shop.isLoading && (
          <span
            className="mt-2 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-primary"
            aria-label="Updating"
          />
        )}
      </CardHeader>
      <CardContent className="space-y-5 p-4 pt-2 sm:p-6 sm:pt-2">
        {showRates &&
          (shop.isLoading ? (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 w-full" />
              ))}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {rates.map((rate) => (
                <RateTile key={rate.id || rate.name} rate={rate} />
              ))}
            </ul>
          ))}

        {showMcx && (
          <McxSection
            quotes={quotes}
            isLoading={mcx.isLoading}
            receivedAt={mcx.data?.receivedAt}
            stale={Boolean(mcx.data?.stale)}
            divided={showRates}
          />
        )}
      </CardContent>
    </Card>
  );
}

function ChangeText({ change, suffix }: { change: number; suffix?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums",
        change > 0
          ? "text-green-700 dark:text-green-500"
          : change < 0
            ? "text-destructive"
            : "text-muted-foreground"
      )}
    >
      {change > 0 ? (
        <ArrowUpRight className="h-3.5 w-3.5" />
      ) : change < 0 ? (
        <ArrowDownRight className="h-3.5 w-3.5" />
      ) : null}
      {formatChange(change)}
      {suffix && <span className="font-normal text-muted-foreground">{suffix}</span>}
    </span>
  );
}

function Sparkline({ points, rising }: { points: { amount: number }[]; rising: boolean }) {
  return (
    <div
      className={cn(
        "mt-2 h-10",
        rising ? "text-green-700 dark:text-green-500" : "text-destructive"
      )}
      aria-hidden="true"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line
            type="monotone"
            dataKey="amount"
            stroke="currentColor"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function RateTile({ rate }: { rate: MarketRate }) {
  const up = rate.trend === "up";
  const updated = formatTime(rate.updatedAt);

  return (
    <li
      className="min-w-0 rounded-lg border bg-muted/30 p-3 sm:p-4"
      data-testid={`market-rate-${rate.id}`}
    >
      <p className={RATE_NAME_CHIP} title={rate.name}>
        {rate.name}
      </p>
      <p className="mt-2 flex items-center gap-1 text-lg font-bold tabular-nums sm:text-2xl">
        <span className="truncate">{formatRate(rate.amount)}</span>
        {up ? (
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-green-700 dark:text-green-500"
            aria-label="Last move up"
          />
        ) : (
          <ArrowDownRight className="h-4 w-4 shrink-0 text-destructive" aria-label="Last move down" />
        )}
      </p>
      {rate.change !== null && <ChangeText change={rate.change} suffix=" today" />}
      {rate.note && (
        <p className="mt-0.5 truncate text-xs text-muted-foreground" title={rate.note}>
          {rate.note}
        </p>
      )}
      {rate.history.length > 1 && (
        <Sparkline points={rate.history} rising={(rate.change ?? 0) >= 0} />
      )}
      <p className="mt-2 truncate text-xs tabular-nums text-muted-foreground">
        H {formatRate(rate.high)} · L {formatRate(rate.low)}
      </p>
      {updated && <p className="truncate text-xs text-muted-foreground">Set at {updated}</p>}
    </li>
  );
}

function McxSection({
  quotes,
  isLoading,
  receivedAt: receivedAtIso,
  stale,
  divided,
}: {
  quotes: McxQuote[];
  isLoading: boolean;
  receivedAt: string | null | undefined;
  stale: boolean;
  divided: boolean;
}) {
  const receivedAt = formatTime(receivedAtIso);

  return (
    <section aria-labelledby="mcx-heading" className={cn(divided && "border-t pt-4")}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 id="mcx-heading" className="flex items-center gap-2 text-sm font-semibold">
          {!stale && quotes.length > 0 && (
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-600" aria-hidden="true" />
          )}
          MCX live
        </h3>
        {receivedAt && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {stale
              ? `No update since ${receivedAt}. The market may be closed.`
              : `Updated ${receivedAt}`}
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {quotes.map((quote) => (
            <McxTile key={quote.symbol} quote={quote} />
          ))}
        </ul>
      )}
    </section>
  );
}

function McxTile({ quote }: { quote: McxQuote }) {
  return (
    <li
      className="min-w-0 rounded-lg border bg-muted/30 p-3 sm:p-4"
      data-testid={`mcx-rate-${quote.symbol}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className={RATE_NAME_CHIP}>{quote.name}</p>
        <span className="text-xs text-muted-foreground">{MCX_UNIT[quote.symbol]}</span>
      </div>
      <p className="mt-2 truncate text-lg font-bold tabular-nums sm:text-2xl">
        {formatRate(quote.price)}
      </p>
      <ChangeText change={quote.change} suffix=" vs prev. close" />
      <p className="mt-2 truncate text-xs tabular-nums text-muted-foreground">
        Bid {formatRate(quote.bid)} · Ask {formatRate(quote.ask)}
      </p>
      <p className="truncate text-xs tabular-nums text-muted-foreground">
        H {formatRate(quote.high)} · L {formatRate(quote.low)}
      </p>
    </li>
  );
}
