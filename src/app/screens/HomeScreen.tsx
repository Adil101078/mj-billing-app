import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowDownRight, ArrowUpRight, ChevronDown, FileText, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { RateHistoryCard } from "@/components/rate-history-card";
import { useCustomers, useDashboardStats } from "@/lib/hooks";
import { PRESETS, buildPeriod, buildSalesChartRows, shortDate, type Preset } from "@/lib/dashboard-period";
import { cn } from "@/lib/utils";
import { AppShell } from "../shell/AppShell";
import { useToday } from "../shell/useToday";
import { PullToRefresh } from "../components/PullToRefresh";
import { ListRow } from "../components/ListRow";
import { invoicePath } from "../routes";
import { invoiceStatusLabel } from "./invoice/status";
import { RatesSection } from "./home/RatesSection";
import { PeriodSheet, type CustomRange } from "./home/PeriodSheet";
import { formatCompactRupees, formatRupees } from "./home/format";

const TONE_CLASS = {
  paid: "text-green-700 dark:text-green-500",
  due: "text-destructive",
  muted: "text-muted-foreground",
} as const;

export function HomeScreen() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [preset, setPreset] = useState<Preset>("today");
  const [custom, setCustom] = useState<CustomRange | undefined>();
  const [periodOpen, setPeriodOpen] = useState(false);

  // Recompute "Today" when the date changes while the app stays open
  const today = useToday();
  const period = useMemo(
    () => buildPeriod(preset, custom),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preset, custom?.from.getTime(), custom?.to.getTime(), today]
  );

  const { data, isLoading } = useDashboardStats(period.params);
  const { data: customersData, isLoading: customersLoading } = useCustomers({ limit: 1 });

  const current = data?.period ?? { sales: 0, invoices: 0, cashReceived: 0, balance: 0, unpaidInvoices: 0 };
  const previous = data?.previousPeriod;
  const change =
    previous && previous.sales > 0 ? ((current.sales - previous.sales) / previous.sales) * 100 : null;
  const latest: any[] = (data?.periodInvoices ?? data?.recentInvoices ?? []).slice(0, 5);
  const chartRows = useMemo(() => buildSalesChartRows(data?.trend || [], period), [data?.trend, period]);

  const periodLabel =
    preset === "custom"
      ? period.days === 1
        ? shortDate(period.from)
        : period.rangeText
      : PRESETS.find((p) => p.id === preset)?.label ?? "Today";

  return (
    <AppShell title="MJ Jewellers">
      <PullToRefresh onRefresh={() => queryClient.refetchQueries({ type: "active" })}>
        <div className="space-y-6 pb-4">
          <RatesSection />

          {/* Sales for the chosen period (default: today) */}
          <section aria-labelledby="sales-heading" className="rounded-2xl border border-primary/30 bg-primary/[0.07] p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="sales-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Sales
              </h2>
              <button
                type="button"
                onClick={() => setPeriodOpen(true)}
                className="flex h-9 items-center gap-1 rounded-full border bg-background px-3 text-sm font-medium active:bg-muted"
              >
                <span className="max-w-[11rem] truncate">{periodLabel}</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
            {isLoading ? (
              <Skeleton className="mt-3 h-10 w-44" />
            ) : (
              <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight">{formatRupees(current.sales)}</p>
            )}
            {!isLoading && (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span>
                  {current.invoices === 0
                    ? "No bills yet."
                    : `From ${current.invoices} ${current.invoices === 1 ? "bill" : "bills"}`}
                </span>
                {change !== null && (
                  <span
                    className={cn(
                      "flex items-center gap-0.5 font-medium",
                      change >= 0 ? "text-green-700 dark:text-green-500" : "text-destructive"
                    )}
                  >
                    {change >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                    {Math.abs(change).toFixed(0)}% vs {period.previousLabel}
                  </span>
                )}
              </div>
            )}
          </section>

          {/* Figures for the same period */}
          <div className="grid grid-cols-2 gap-2">
            <Figure
              icon={FileText}
              label="Invoices"
              value={isLoading ? null : String(current.invoices)}
              note={`${current.unpaidInvoices} with balance due`}
              onClick={() => setLocation("/invoices")}
            />
            <Figure icon={Wallet} label="Cash collected" value={isLoading ? null : formatRupees(current.cashReceived)} />
            <Figure
              icon={AlertCircle}
              label="Outstanding"
              value={isLoading ? null : formatRupees(current.balance)}
              valueClass={current.balance > 0 ? "text-destructive" : undefined}
              note={`All time ${formatRupees(data?.overview?.totalBalance || 0)}`}
              onClick={() => setLocation("/invoices")}
            />
            <Figure
              icon={Users}
              label="Customers"
              value={customersLoading ? null : String(customersData?.pagination?.total || 0)}
              onClick={() => setLocation("/customers")}
            />
          </div>

          {/* Sales chart */}
          <section aria-labelledby="chart-heading" className="rounded-2xl border bg-card p-3">
            <h2 id="chart-heading" className="px-1 text-sm font-semibold">
              {period.groupBy === "month" ? "Monthly sales" : "Daily sales"}
            </h2>
            {isLoading ? (
              <Skeleton className="mt-2 h-44 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={190}>
                <BarChart data={chartRows} margin={{ top: 12, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    minTickGap={12}
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    width={44}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={formatCompactRupees}
                  />
                  <Tooltip cursor={{ fill: "hsl(var(--muted))", opacity: 0.6 }} content={<SalesTooltip />} />
                  <Bar dataKey="sales" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </section>

          {/* Latest invoices */}
          <section aria-labelledby="latest-heading" className="overflow-hidden rounded-2xl border bg-card">
            <div className="flex items-center justify-between px-4 pt-3">
              <h2 id="latest-heading" className="text-sm font-semibold">
                Latest invoices
              </h2>
              <button type="button" onClick={() => setLocation("/invoices")} className="h-9 text-sm font-medium text-primary">
                See all
              </button>
            </div>
            {isLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : latest.length === 0 ? (
              <p className="px-4 pb-4 pt-2 text-sm text-muted-foreground">No invoices in this period.</p>
            ) : (
              <ul className="divide-y">
                {latest.map((invoice) => {
                  const status = invoiceStatusLabel(invoice);
                  return (
                    <li key={invoice._id}>
                      <ListRow
                        title={invoice.customerName}
                        trailing={formatRupees(invoice.total)}
                        subtitle={`${invoice.invoiceNumber} · ${shortDate(new Date(invoice.invoiceDate))}`}
                        trailingSub={<span className={cn("font-medium", TONE_CLASS[status.tone])}>{status.text}</span>}
                        onClick={() => setLocation(invoicePath(invoice._id))}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <RateHistoryCard />
        </div>
      </PullToRefresh>

      <PeriodSheet
        open={periodOpen}
        onOpenChange={setPeriodOpen}
        preset={preset}
        custom={custom}
        onChange={(nextPreset, nextCustom) => {
          setPreset(nextPreset);
          setCustom(nextCustom);
        }}
      />
    </AppShell>
  );
}

function Figure({
  icon: Icon,
  label,
  value,
  note,
  valueClass,
  onClick,
}: {
  icon: typeof FileText;
  label: string;
  value: string | null;
  note?: string;
  valueClass?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="truncate">{label}</span>
        <Icon className="h-4 w-4 shrink-0" />
      </span>
      {value === null ? (
        <Skeleton className="mt-1.5 h-6 w-20" />
      ) : (
        <span className={cn("mt-1 block truncate text-xl font-bold tabular-nums", valueClass)}>{value}</span>
      )}
      {note && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{note}</span>}
    </>
  );
  const classes = "block w-full rounded-2xl border bg-card p-3 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(classes, "active:bg-muted")}>
      {body}
    </button>
  ) : (
    <div className={classes}>{body}</div>
  );
}

function SalesTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{d.fullLabel}</p>
      <p className="mt-1 tabular-nums">{formatRupees(d.sales)}</p>
      <p className="text-xs text-muted-foreground">
        {d.invoices} {d.invoices === 1 ? "invoice" : "invoices"}
      </p>
    </div>
  );
}
