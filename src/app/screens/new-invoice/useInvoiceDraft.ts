import { useMemo, useReducer } from "react";
import {
  buildCreateInvoicePayload,
  calculateInvoiceTotals,
  validateInvoiceDraft,
  type CreateInvoicePayload,
  type InvoiceItemDraft,
} from "@/lib/invoice/calculations";
import { draftReducer, initialDraft, type DraftAdjustments } from "./draft";

/** A bill being made in the app. All maths comes from the shared calculations module. */
export function useInvoiceDraft(rates: { cgstRate: number; sgstRate: number }) {
  const [state, dispatch] = useReducer(draftReducer, undefined, initialDraft);

  const totals = useMemo(
    () =>
      calculateInvoiceTotals(state.items, {
        cgstRate: rates.cgstRate,
        sgstRate: rates.sgstRate,
        discount: state.adjustments.discount,
        oldGoldAmount: state.adjustments.oldGoldAmount,
        cashReceived: state.adjustments.cashReceived,
      }),
    [state.items, state.adjustments, rates.cgstRate, rates.sgstRate]
  );

  return {
    ...state,
    totals,
    setCustomerId: (customerId: string) => dispatch({ type: "setCustomer", customerId }),
    setInvoiceDate: (date: Date) => dispatch({ type: "setDate", date }),
    upsertItem: (item: InvoiceItemDraft) => dispatch({ type: "upsertItem", item }),
    removeItem: (id: string) => dispatch({ type: "removeItem", id }),
    setAdjustments: (adjustments: DraftAdjustments) => dispatch({ type: "setAdjustments", adjustments }),
    /** Message to show, or null when the bill can be saved. */
    validate(): string | null {
      // The website always has at least one item row; the app starts empty
      if (state.items.length === 0) return state.customerId ? "Add at least one item" : "Please select a customer";
      return validateInvoiceDraft(state.customerId, state.items);
    },
    buildPayload(): CreateInvoicePayload {
      return buildCreateInvoicePayload({
        customerId: state.customerId,
        items: state.items,
        totals,
        discount: state.adjustments.discount,
        oldGoldWeight: state.adjustments.oldGoldWeight,
        oldGoldAmount: state.adjustments.oldGoldAmount,
        cashReceived: state.adjustments.cashReceived,
        invoiceDate: state.invoiceDate,
      });
    },
  };
}
