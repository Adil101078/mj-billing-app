import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { MoreVertical, Printer, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useDeleteInvoice, useInvoice, useSettings } from "@/lib/hooks";
import { buildInvoicePrintHtml, numberToWords } from "@/lib/invoice/print-html";
import { printHtmlDocument } from "@/lib/print";
import { cn } from "@/lib/utils";
import { AppShell } from "../shell/AppShell";
import { TitleBarAction } from "../shell/TitleBar";
import { BottomSheet } from "../components/BottomSheet";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { formatShortDate } from "../components/number-input";
import { APP_ROUTES } from "../routes";
import { PaymentSection } from "./invoice/PaymentSection";
import { invoiceStatusLabel } from "./invoice/status";
import { formatRupees } from "./home/format";

const TONE_CLASS = {
  paid: "bg-green-600/15 text-green-700 dark:text-green-500",
  due: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-muted-foreground",
} as const;

const grams = (n?: number) => (n ? `${n.toFixed(3)} g` : "—");
const money2 = (n?: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(n || 0);

export function InvoiceScreen() {
  const { id = "" } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: invoice, isLoading, isError } = useInvoice(id);
  const { data: settings } = useSettings();
  const deleteInvoice = useDeleteInvoice();
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const print = () => {
    if (!invoice || !settings) return;
    printHtmlDocument(buildInvoicePrintHtml(invoice, settings), `Invoice ${invoice.invoiceNumber}`);
  };

  const remove = async () => {
    try {
      await deleteInvoice.mutateAsync(id);
      toast({ title: "Invoice deleted" });
      setConfirmDelete(false);
      setLocation(APP_ROUTES.invoices, { replace: true });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Couldn't delete the invoice", variant: "destructive" });
    }
  };

  const status = invoice ? invoiceStatusLabel(invoice) : null;
  const customer = invoice?.customerId && typeof invoice.customerId === "object" ? invoice.customerId : null;
  const phone = invoice?.customerPhone || customer?.phone;

  return (
    <AppShell
      title={invoice?.invoiceNumber ?? "Invoice"}
      back
      actions={
        invoice && (
          <>
            <TitleBarAction label="Print" onClick={print}>
              <Printer className="h-6 w-6" />
            </TitleBarAction>
            <TitleBarAction label="More" onClick={() => setMoreOpen(true)}>
              <MoreVertical className="h-6 w-6" />
            </TitleBarAction>
          </>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isError || !invoice ? (
        <p className="py-16 text-center text-sm text-muted-foreground">This invoice couldn't be found.</p>
      ) : (
        <div className="space-y-4 pb-4">
          {/* Customer and status */}
          <section className="rounded-2xl border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{invoice.customerName}</p>
                {phone && <p className="text-sm text-muted-foreground">{phone}</p>}
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatShortDate(new Date(invoice.invoiceDate))}
                </p>
              </div>
              {status && (
                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", TONE_CLASS[status.tone])}>
                  {status.text}
                </span>
              )}
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">{formatRupees(invoice.total)}</p>
            <p className="text-sm text-muted-foreground">Rupees {numberToWords(Math.round(invoice.total))}</p>
          </section>

          {/* Items */}
          <section aria-labelledby="items-heading" className="overflow-hidden rounded-2xl border bg-card">
            <h2 id="items-heading" className="px-4 pt-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Items
            </h2>
            <ul className="divide-y">
              {(invoice.items || []).map((item: any, index: number) => (
                <li key={item._id || index} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-medium">{item.description}</p>
                    <p className="shrink-0 font-semibold tabular-nums">{formatRupees(item.amount)}</p>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {[item.itemType, item.pcs ? `${item.pcs} pcs` : null, `Net ${grams(item.netWeight)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Gross {grams(item.grossWeight)} · Less {grams(item.lessWeight)} · Rate{" "}
                    {formatRupees(item.ratePerTenGram)}/10 g · Labour {formatRupees(item.labourChargeRate)}/g
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Bill summary */}
          <section aria-labelledby="summary-heading" className="space-y-1.5 rounded-2xl border bg-card p-4 text-sm">
            <h2 id="summary-heading" className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Bill summary
            </h2>
            <SummaryLine label="Subtotal" value={money2(invoice.subtotal)} />
            <SummaryLine label={`CGST ${invoice.cgstRate || 0}%`} value={money2(invoice.cgstAmount)} />
            <SummaryLine label={`SGST ${invoice.sgstRate || 0}%`} value={money2(invoice.sgstAmount)} />
            {invoice.discount > 0 && <SummaryLine label="Discount" value={`− ${money2(invoice.discount)}`} />}
            {invoice.oldGoldAmount > 0 && (
              <SummaryLine
                label={`Old gold${invoice.oldGoldWeight ? ` (${grams(invoice.oldGoldWeight)})` : ""}`}
                value={`− ${money2(invoice.oldGoldAmount)}`}
              />
            )}
            {invoice.roundOff ? <SummaryLine label="Round off" value={money2(invoice.roundOff)} /> : null}
            <div className="mt-1 border-t pt-2">
              <SummaryLine label="Total" value={formatRupees(invoice.total)} strong />
            </div>
          </section>

          {invoice.status !== "cancelled" && <PaymentSection invoice={invoice} />}
        </div>
      )}

      <BottomSheet open={moreOpen} onOpenChange={setMoreOpen} title="More">
        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            setConfirmDelete(true);
          }}
          className="-mx-4 flex h-14 w-[calc(100%+2rem)] items-center gap-3 px-4 text-left text-destructive active:bg-muted"
        >
          <Trash2 className="h-5 w-5" />
          Delete invoice
        </button>
      </BottomSheet>

      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this invoice?"
        message="This can't be undone."
        confirmLabel="Delete"
        destructive
        busy={deleteInvoice.isPending}
        onConfirm={remove}
      />
    </AppShell>
  );
}

function SummaryLine({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong && "text-base font-semibold")}>
      <span className={strong ? undefined : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
