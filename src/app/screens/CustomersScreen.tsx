import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Plus, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { customerAPI } from "@/lib/api";
import { AppShell } from "../shell/AppShell";
import { PullToRefresh } from "../components/PullToRefresh";
import { ListRow } from "../components/ListRow";
import { Fab } from "../components/Fab";
import { APP_ROUTES, customerPath } from "../routes";

const PAGE_SIZE = 30;

export function CustomersScreen() {
  const [, setLocation] = useLocation();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const query = useInfiniteQuery({
    queryKey: ["customers", "app-list", { search }],
    queryFn: ({ pageParam }) => customerAPI.getAll({ search: search || undefined, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last: any) =>
      last?.pagination && last.pagination.page < last.pagination.pages ? last.pagination.page + 1 : undefined,
  });
  const customers: any[] = query.data?.pages.flatMap((page: any) => page.customers ?? []) ?? [];

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]);

  return (
    <AppShell title="Customers" flush>
      <div className="sticky top-0 z-20 border-b bg-background px-4 py-3">
        <Input
          type="search"
          enterKeyHint="search"
          placeholder="Search by name or phone"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="h-12 text-base"
        />
      </div>

      <PullToRefresh onRefresh={() => query.refetch()}>
        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Couldn't load customers. Pull down to try again.</p>
        ) : customers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-muted-foreground">
            <Users className="h-8 w-8" />
            <p className="text-sm">{search ? `No customers match "${search}".` : "No customers yet."}</p>
          </div>
        ) : (
          <ul className="divide-y pb-24">
            {customers.map((customer) => (
              <li key={customer._id}>
                <ListRow
                  leading={
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">
                      {(customer.name || "?").charAt(0).toUpperCase()}
                    </span>
                  }
                  title={customer.name}
                  subtitle={customer.phone}
                  chevron
                  onClick={() => setLocation(customerPath(customer._id))}
                />
              </li>
            ))}
          </ul>
        )}
        <div ref={sentinel} className="h-8" />
        {query.isFetchingNextPage && <p className="pb-4 text-center text-sm text-muted-foreground">Loading more…</p>}
      </PullToRefresh>

      <Fab label="Add customer" onClick={() => setLocation(APP_ROUTES.customerNew)}>
        <Plus className="h-7 w-7" />
      </Fab>
    </AppShell>
  );
}
