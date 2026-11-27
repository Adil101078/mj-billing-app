// State of a bill being made in the app (no React; see useInvoiceDraft for the hook).
import type { InvoiceItemDraft } from "@/lib/invoice/calculations";

export interface DraftAdjustments {
  discount: number;
  oldGoldWeight: number;
  oldGoldAmount: number;
  cashReceived: number;
}

export interface DraftState {
  customerId: string;
  invoiceDate: Date;
  items: InvoiceItemDraft[];
  adjustments: DraftAdjustments;
  isDirty: boolean;
}

export type DraftAction =
  | { type: "setCustomer"; customerId: string }
  | { type: "setDate"; date: Date }
  | { type: "upsertItem"; item: InvoiceItemDraft }
  | { type: "removeItem"; id: string }
  | { type: "setAdjustments"; adjustments: DraftAdjustments };

export const initialDraft = (): DraftState => ({
  customerId: "",
  invoiceDate: new Date(),
  items: [],
  adjustments: { discount: 0, oldGoldWeight: 0, oldGoldAmount: 0, cashReceived: 0 },
  isDirty: false,
});

export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.type) {
    case "setCustomer":
      return { ...state, customerId: action.customerId, isDirty: true };
    case "setDate":
      return { ...state, invoiceDate: action.date, isDirty: true };
    case "upsertItem": {
      const exists = state.items.some((item) => item.id === action.item.id);
      const items = exists
        ? state.items.map((item) => (item.id === action.item.id ? action.item : item))
        : [...state.items, action.item];
      return { ...state, items, isDirty: true };
    }
    case "removeItem":
      return { ...state, items: state.items.filter((item) => item.id !== action.id), isDirty: true };
    case "setAdjustments":
      return { ...state, adjustments: action.adjustments, isDirty: true };
  }
}
