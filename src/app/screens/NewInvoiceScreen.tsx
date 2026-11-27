import { useCallback, useState } from "react";
import { useLocation } from "wouter";
import { ChevronRight, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useCreateInvoice, useSettings } from "@/lib/hooks";
import { newItemDraft, type InvoiceItemDraft, type ProductType } from "@/lib/invoice/calculations";
import { AppShell } from "../shell/AppShell";
import { useBackHandler } from "../shell/useAndroidBackButton";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { NativeDateInput } from "../components/NativeDateInput";
import { invoicePath } from "../routes";
import { formatRupees } from "./home/format";
import { useInvoiceDraft } from "./new-invoice/useInvoiceDraft";
import { ItemSheet } from "./new-invoice/ItemSheet";
import { AdjustmentsSheet } from "./new-invoice/AdjustmentsSheet";
import { CustomerPicker } from "./new-invoice/CustomerPicker";
import { TotalBar } from "./new-invoice/TotalBar";

export function NewInvoiceScreen() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: settings, isLoading } = useSettings();
  const createInvoice = useCreateInvoice();
  const productTypes: ProductType[] = settings?.productTypes || [];

  const draft = useInvoiceDraft({ cgstRate: settings?.cgstRate || 0, sgstRate: settings?.sgstRate || 0 });
  const [customer, setCustomer] = useState<any>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<{ item: InvoiceItemDraft; isNew: boolean } | null>(null);
  const [adjustmentsOpen, setAdjustmentsOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const leave = useCallback(() => window.history.back(), []);
  const askToLeave = useCallback(() => setConfirmLeave(true), []);
  const overlayOpen = pickerOpen || editing !== null || adjustmentsOpen || confirmLeave;
  // Unsaved bill: the phone's Back asks first (open sheets close themselves first)
  useBackHandler(draft.isDirty && !overlayOpen, askToLeave);

  const save = async () => {
    // Without settings the GST rates would fall back to 0%
    if (!settings) {
      toast({
        title: "Can't save yet",
        description: "Tax rates haven't loaded. Check the internet and try again.",
        variant: "destructive",
      });
      return;
    }
    const problem = draft.validate();
    if (problem) {
      toast({ title: "Can't save yet", description: problem, variant: "destructive" });
      return;
    }
    try {
      const result = await createInvoice.mutateAsync(draft.buildPayload());
      toast({ title: "Invoice saved" });
      setLocation(invoicePath(result.invoice._id), { replace: true });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Failed to create invoice", variant: "destructive" });
    }
  };

  const { adjustments } = draft;
  const adjustmentSummary = [
    adjustments.discount ? `Discount ${formatRupees(adjustments.discount)}` : null,
    adjustments.oldGoldAmount ? `Old gold ${formatRupees(adjustments.oldGoldAmount)}` : null,
    adjustments.cashReceived ? `Cash ${formatRupees(adjustments.cashReceived)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <AppShell
      title="New invoice"
      back={draft.isDirty ? askToLeave : leave}
      footer={
        <TotalBar
          totals={draft.totals}
          discount={adjustments.discount}
          saving={createInvoice.isPending}
          onSave={save}
        />
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-5 pb-4">
          <section className="space-y-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border bg-background px-4 py-2 text-left active:bg-muted"
            >
              <span className="text-sm text-muted-foreground">Customer</span>
              <span className="flex min-w-0 items-center gap-1 font-medium">
                <span className="truncate">{customer ? customer.name : "Choose"}</span>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
              </span>
            </button>
            <NativeDateInput
              label="Date"
              value={draft.invoiceDate}
              max={new Date()}
              onChange={draft.setInvoiceDate}
            />
          </section>

          <section aria-labelledby="items-heading" className="overflow-hidden rounded-2xl border bg-card">
            <h2 id="items-heading" className="px-4 pt-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Items
            </h2>
            {draft.items.length > 0 && (
              <ul className="mt-1 divide-y border-y">
                {draft.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setEditing({ item, isNew: false })}
                      className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left active:bg-muted"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{item.description}</span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {item.itemType} · {item.netWeight.toFixed(3)} g
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{formatRupees(item.amount)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setEditing({ item: newItemDraft(), isNew: true })}
              className="flex h-14 w-full items-center gap-2 px-4 font-medium text-primary active:bg-muted"
            >
              <Plus className="h-5 w-5" />
              Add item
            </button>
          </section>

          <button
            type="button"
            onClick={() => setAdjustmentsOpen(true)}
            className="flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border bg-background px-4 py-2 text-left active:bg-muted"
          >
            <span className="min-w-0">
              <span className="block font-medium">Discount, old gold, cash</span>
              {adjustmentSummary && (
                <span className="block truncate text-sm text-muted-foreground">{adjustmentSummary}</span>
              )}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
        </div>
      )}

      <CustomerPicker
        open={pickerOpen}
        selectedId={draft.customerId}
        onClose={() => setPickerOpen(false)}
        onPick={(picked) => {
          setCustomer(picked);
          draft.setCustomerId(picked._id);
          setPickerOpen(false);
        }}
      />

      {editing && (
        <ItemSheet
          key={editing.item.id}
          item={editing.item}
          isNew={editing.isNew}
          productTypes={productTypes}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            draft.upsertItem(item);
            setEditing(null);
          }}
          onDelete={(id) => {
            draft.removeItem(id);
            setEditing(null);
          }}
        />
      )}

      <AdjustmentsSheet
        open={adjustmentsOpen}
        onOpenChange={setAdjustmentsOpen}
        value={adjustments}
        onSave={draft.setAdjustments}
      />

      <ConfirmSheet
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        title="Discard this bill?"
        message="The items you've added will be lost."
        confirmLabel="Discard"
        destructive
        onConfirm={() => {
          setConfirmLeave(false);
          leave();
        }}
      />
    </AppShell>
  );
}
