// Setting an invoice's total received (a correction), used by
// PUT /api/invoices/:id/cash-received. The older PATCH route adds a payment instead.

export type CashReceivedUpdate =
  | { error: string }
  | { cashReceived: number; balanceAmount: number; status: string; paidAt?: Date };

export function applyCashReceivedTotal(
  invoice: { total: number; status: string },
  value: unknown,
  now: Date = new Date()
): CashReceivedUpdate {
  if (invoice.status === "cancelled") {
    return { error: "Can't change payments on a cancelled invoice" };
  }
  if (value === undefined || value === null || value === "") {
    return { error: "Total received is required" };
  }

  const cashReceived = Number(value);
  if (!Number.isFinite(cashReceived)) {
    return { error: "Total received must be a number" };
  }
  if (cashReceived < 0) {
    return { error: "Total received can't be negative" };
  }
  if (cashReceived > invoice.total) {
    return { error: "Total received can't be more than the invoice total" };
  }

  const balanceAmount = invoice.total - cashReceived;

  // Same status rule as the PATCH route
  if (balanceAmount <= 0) {
    return { cashReceived, balanceAmount, status: "paid", paidAt: now };
  }
  const status = invoice.status === "paid" ? "unpaid" : invoice.status;
  return { cashReceived, balanceAmount, status };
}
