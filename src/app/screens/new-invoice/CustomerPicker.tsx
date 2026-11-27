import { useCallback, useEffect, useState } from "react";
import { Check, UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCustomers } from "@/lib/hooks";
import { TitleBar } from "../../shell/TitleBar";
import { useBackHandler } from "../../shell/useAndroidBackButton";
import { ListRow } from "../../components/ListRow";
import { NewCustomerSheet } from "./NewCustomerSheet";

/** Full-screen customer search, with "New customer" at the top. */
export function CustomerPicker({
  open,
  selectedId,
  onClose,
  onPick,
}: {
  open: boolean;
  selectedId: string;
  onClose: () => void;
  onPick: (customer: any) => void;
}) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, isLoading } = useCustomers({ search: search || undefined, limit: 50 });
  const customers: any[] = data?.customers ?? [];

  const close = useCallback(() => onClose(), [onClose]);
  useBackHandler(open && !adding, close);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)]">
      <TitleBar title="Choose customer" back={close} />
      <div className="border-b px-4 py-3">
        <Input
          autoFocus
          type="search"
          enterKeyHint="search"
          placeholder="Search by name or phone"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="h-12 text-base"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
        <ListRow
          leading={
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
              <UserPlus className="h-5 w-5" />
            </span>
          }
          title={<span className="text-primary">New customer</span>}
          onClick={() => setAdding(true)}
        />
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : customers.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            {search ? `No customers match "${search}".` : "No customers yet."}
          </p>
        ) : (
          <ul className="divide-y border-t">
            {customers.map((customer) => (
              <li key={customer._id}>
                <ListRow
                  leading={
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted font-semibold">
                      {(customer.name || "?").charAt(0).toUpperCase()}
                    </span>
                  }
                  title={customer.name}
                  subtitle={customer.phone}
                  trailing={customer._id === selectedId ? <Check className="h-5 w-5 text-primary" /> : undefined}
                  onClick={() => onPick(customer)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <NewCustomerSheet
        open={adding}
        onOpenChange={setAdding}
        onCreated={(customer) => {
          setAdding(false);
          onPick(customer);
        }}
      />
    </div>
  );
}
