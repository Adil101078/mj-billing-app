import { useState } from "react";
import { ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BillTotals } from "@/lib/invoice/calculations";
import { cn } from "@/lib/utils";
import { formatRupees } from "../home/format";

const money2 = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(n || 0);

/** Always-visible total with Save; ⌃ expands the breakdown. */
export function TotalBar({
  totals,
  discount,
  saving,
  onSave,
}: {
  totals: BillTotals;
  discount: number;
  saving: boolean;
  onSave: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      {expanded && (
        <dl className="space-y-1 border-b px-4 py-3 text-sm">
          <Line label="Subtotal" value={money2(totals.subtotal)} />
          <Line label={`CGST ${totals.cgstRate}%`} value={money2(totals.cgst)} />
          <Line label={`SGST ${totals.sgstRate}%`} value={money2(totals.sgst)} />
          {discount > 0 && <Line label="Discount" value={`− ${money2(discount)}`} />}
          {totals.oldGoldAmount > 0 && <Line label="Old gold" value={`− ${money2(totals.oldGoldAmount)}`} />}
          {totals.roundOff !== 0 && <Line label="Round off" value={money2(totals.roundOff)} />}
          <Line label="Cash received" value={money2(totals.cashReceived)} />
          <Line
            label="Balance"
            value={formatRupees(totals.balance)}
            valueClass={totals.balance > 0 ? "font-semibold text-destructive" : "font-semibold"}
          />
        </dl>
      )}
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-label={expanded ? "Hide breakdown" : "Show breakdown"}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">Total</span>
            <span className="block truncate text-2xl font-bold tabular-nums">{formatRupees(totals.total)}</span>
          </span>
          <ChevronUp className={cn("h-5 w-5 shrink-0 text-muted-foreground transition-transform", !expanded && "rotate-180")} />
        </button>
        <Button className="h-12 px-8 text-base" onClick={onSave} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}

function Line({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums", valueClass)}>{value}</dd>
    </div>
  );
}
