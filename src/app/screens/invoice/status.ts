// Small invoice helpers for the app's lists (no React).

export type StatusTone = "paid" | "due" | "muted";
export type InvoiceFilter = "all" | "due" | "paid";

const rupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

/** "Paid", "₹2,000 due" or "Cancelled", with a colour tone. */
export function invoiceStatusLabel(invoice: { status: string; balanceAmount?: number }): {
  text: string;
  tone: StatusTone;
} {
  if (invoice.status === "cancelled") return { text: "Cancelled", tone: "muted" };
  const balance = invoice.balanceAmount || 0;
  if (balance > 0) return { text: `${rupees(balance)} due`, tone: "due" };
  return { text: "Paid", tone: "paid" };
}

/** Filter chip → the invoices API `status` parameter. */
export function filterToStatusParam(filter: InvoiceFilter): string | undefined {
  if (filter === "due") return "unpaid";
  if (filter === "paid") return "paid";
  return undefined;
}
