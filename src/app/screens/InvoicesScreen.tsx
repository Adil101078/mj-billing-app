import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useInfiniteQuery } from "@tanstack/react-query";
import { FileText, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { invoiceAPI } from "@/lib/api";
import { shortDate } from "@/lib/dashboard-period";
import { cn } from "@/lib/utils";
import { AppShell } from "../shell/AppShell";
import { TitleBarAction } from "../shell/TitleBar";
import { PullToRefresh } from "../components/PullToRefresh";
import { ListRow } from "../components/ListRow";
import { invoicePath } from "../routes";
import { filterToStatusParam, invoiceStatusLabel, type InvoiceFilter } from "./invoice/status";
import { formatRupees } from "./home/format";

const FILTERS: { id: InvoiceFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "due", label: "Due" },
  { id: "paid", label: "Paid" },
];

const TONE_CLASS = {
  paid: "text-green-700 dark:text-green-500",
  due: "text-destructive",
  muted: "text-muted-foreground",
} as const;

const PAGE_SIZE = 20;

export function InvoicesScreen() {
  const [, setLocation] = useLocation();
  const [filter, setFilter] = useState<InvoiceFilter>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  // Search after typing pauses
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const status = filterToStatusParam(filter);
  const query = useInfiniteQuery({
    queryKey: ["invoices", "app-list", { status, search }],
    queryFn: ({ pageParam }) =>
      invoiceAPI.getAll({ status, search: search || undefined, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last: any) =>
      last?.pagination && last.pagination.page < last.pagination.pages ? last.pagination.page + 1 : undefined,
  });

  const invoices: any[] = query.data?.pages.flatMap((page: any) => page.invoices ?? []) ?? [];

  // Load the next page when the end of the list comes into view
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && query.hasNextPage && !query.isFetchingNextPage) {
        query.fetchNextPage();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchText("");
  };

  return (
    <AppShell
      title="Invoices"
      flush
      actions={
        <TitleBarAction label={searchOpen ? "Close search" : "Search"} onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}>
          {searchOpen ? <X className="h-6 w-6" /> : <Search className="h-6 w-6" />}
        </TitleBarAction>
      }
    >
      <div className="sticky top-0 z-20 space-y-3 border-b bg-background px-4 py-3">
        {searchOpen && (
          <Input
            autoFocus
            type="search"
            enterKeyHint="search"
            placeholder="Invoice number or customer"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="h-12 text-base"
          />
        )}
        <div role="radiogroup" aria-label="Show" className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "h-9 rounded-full border px-4 text-sm font-medium",
                filter === f.id ? "border-primary bg-primary/15 text-foreground" : "text-muted-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <PullToRefresh onRefresh={() => query.refetch()}>
        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Couldn't load invoices. Pull down to try again.</p>
        ) : invoices.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-muted-foreground">
            <FileText className="h-8 w-8" />
            <p className="text-sm">{search ? `No invoices match "${search}".` : "No invoices here yet."}</p>
          </div>
        ) : (
          <ul className="divide-y">
            {invoices.map((invoice) => {
              const label = invoiceStatusLabel(invoice);
              return (
                <li key={invoice._id}>
                  <ListRow
                    title={invoice.invoiceNumber}
                    trailing={formatRupees(invoice.total)}
                    subtitle={`${invoice.customerName} · ${shortDate(new Date(invoice.invoiceDate))}`}
                    trailingSub={<span className={cn("font-medium", TONE_CLASS[label.tone])}>{label.text}</span>}
                    onClick={() => setLocation(invoicePath(invoice._id))}
                  />
                </li>
              );
            })}
          </ul>
        )}
        <div ref={sentinel} className="h-8" />
        {query.isFetchingNextPage && <p className="pb-4 text-center text-sm text-muted-foreground">Loading more…</p>}
      </PullToRefresh>
    </AppShell>
  );
}
