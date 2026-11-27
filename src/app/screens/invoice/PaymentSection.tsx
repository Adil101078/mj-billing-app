import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useSetCashReceivedTotal, useUpdateInvoiceStatus } from "@/lib/hooks";
import { parseDecimalInput } from "@/lib/invoice/calculations";
import { cn } from "@/lib/utils";
import { decimalInputProps, onlyDecimal } from "../../components/number-input";
import { formatRupees } from "../home/format";

/**
 * Payment only: correct the total received (pre-filled), and mark paid/unpaid.
 * Saving sets the total; it does not add a payment on top.
 */
export function PaymentSection({ invoice }: { invoice: any }) {
  const { toast } = useToast();
  const setTotal = useSetCashReceivedTotal();
  const updateStatus = useUpdateInvoiceStatus();

  const saved = Number(invoice.cashReceived || 0);
  const [value, setValue] = useState(String(saved));
  const [error, setError] = useState<string | null>(null);

  // Show the latest saved figure after a save or refresh
  useEffect(() => {
    setValue(String(saved));
    setError(null);
  }, [saved, invoice._id]);

  const entered = parseDecimalInput(value);
  const balance = invoice.total - entered;
  const changed = entered !== saved;

  const save = async () => {
    setError(null);
    try {
      await setTotal.mutateAsync({ id: invoice._id, cashReceived: entered });
      toast({ title: "Payment updated", description: `Total received ${formatRupees(entered)}` });
    } catch (e: any) {
      setError(e?.message || "Couldn't update the payment");
    }
  };

  const toggleStatus = async () => {
    const next = invoice.status === "paid" ? "unpaid" : "paid";
    try {
      await updateStatus.mutateAsync({ id: invoice._id, status: next });
      toast({ title: next === "paid" ? "Marked as paid" : "Marked as unpaid" });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Couldn't update the status", variant: "destructive" });
    }
  };

  return (
    <section aria-labelledby="payment-heading" className="space-y-3 rounded-2xl border bg-card p-4">
      <h2 id="payment-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Payment
      </h2>
      <div className="space-y-1.5">
        <Label htmlFor="total-received">Total received</Label>
        <div className="flex gap-2">
          <Input
            id="total-received"
            {...decimalInputProps}
            value={value}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setValue(onlyDecimal(e.target.value))}
            className="h-12 text-lg tabular-nums"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "total-received-error" : undefined}
          />
          <Button className="h-12 px-5" onClick={save} disabled={!changed || setTotal.isPending}>
            {setTotal.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
        {error && (
          <p id="total-received-error" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Balance due</span>
        <span className={cn("text-base font-semibold tabular-nums", balance > 0 && "text-destructive")}>
          {formatRupees(Math.max(balance, 0))}
        </span>
      </div>
      <Button variant="outline" className="h-12 w-full" onClick={toggleStatus} disabled={updateStatus.isPending}>
        {invoice.status === "paid" ? "Mark as unpaid" : "Mark as paid"}
      </Button>
    </section>
  );
}
