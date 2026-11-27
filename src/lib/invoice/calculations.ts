// Bill maths shared by the website's Create Invoice page and the Android app.
// The formulas are unchanged from the original page; keep them in this one place.

export interface InvoiceItemDraft {
  id: string;
  description: string;
  hsnCode: string;
  itemType: string;
  pcs: number;
  grossWeight: number;
  lessWeight: number;
  netWeight: number;
  ratePerTenGram: number;
  metalAmount: number;
  labourChargeRate: number;
  labourChargeAmount: number;
  amount: number;
}

export interface ProductType {
  name: string;
  ratePerTenGram: number;
  hsnCode?: string;
}

export interface BillInputs {
  cgstRate: number;
  sgstRate: number;
  discount: number;
  oldGoldAmount: number;
  cashReceived: number;
}

export interface BillTotals {
  subtotal: number;
  cgst: number;
  sgst: number;
  taxAmount: number;
  totalBeforeOldGold: number;
  oldGoldAmount: number;
  totalAfterOldGold: number;
  roundOff: number;
  total: number;
  cashReceived: number;
  balance: number;
  cgstRate: number;
  sgstRate: number;
}

export type CreateInvoiceItem = Omit<InvoiceItemDraft, "id">;

export interface CreateInvoicePayload {
  customerId: string;
  items: CreateInvoiceItem[];
  subtotal: number;
  taxAmount: number;
  taxRate: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  discount: number;
  roundOff: number;
  oldGoldWeight: number;
  oldGoldAmount: number;
  cashReceived: number;
  balanceAmount: number;
  total: number;
  invoiceDate: Date;
  dueDate: Date;
}

const DUE_IN_MS = 30 * 24 * 60 * 60 * 1000;

export function newItemDraft(id: string = Date.now().toString()): InvoiceItemDraft {
  return {
    id,
    description: "",
    hsnCode: "",
    itemType: "",
    pcs: 1,
    grossWeight: 0,
    lessWeight: 0,
    netWeight: 0,
    ratePerTenGram: 0,
    metalAmount: 0,
    labourChargeRate: 0,
    labourChargeAmount: 0,
    amount: 0,
  };
}

export function applyItemChange(
  item: InvoiceItemDraft,
  field: keyof InvoiceItemDraft,
  value: string | number,
  productTypes: ProductType[]
): InvoiceItemDraft {
  const updated = { ...item, [field]: value } as InvoiceItemDraft;

  // Picking a type fills in its rate and HSN code
  if (field === "itemType") {
    const productType = productTypes.find((pt) => pt.name === value);
    if (productType) {
      updated.ratePerTenGram = productType.ratePerTenGram;
      updated.hsnCode = productType.hsnCode || "";
    }
  }

  updated.netWeight = updated.grossWeight - updated.lessWeight;
  // Metal amount: net weight / 10 * rate per 10 g
  updated.metalAmount = (updated.netWeight / 10) * updated.ratePerTenGram;
  updated.labourChargeAmount = updated.labourChargeRate * updated.netWeight;
  updated.amount = updated.metalAmount + updated.labourChargeAmount;

  return updated;
}

export function calculateInvoiceTotals(items: InvoiceItemDraft[], inputs: BillInputs): BillTotals {
  const { cgstRate, sgstRate, discount, oldGoldAmount, cashReceived } = inputs;
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const cgst = (subtotal * cgstRate) / 100;
  const sgst = (subtotal * sgstRate) / 100;
  const taxAmount = cgst + sgst;
  const totalBeforeOldGold = subtotal + taxAmount - discount;
  const totalAfterOldGold = totalBeforeOldGold - oldGoldAmount;
  const roundOff = Math.round(totalAfterOldGold) - totalAfterOldGold;
  const total = Math.round(totalAfterOldGold);
  const balance = total - cashReceived;
  return {
    subtotal,
    cgst,
    sgst,
    taxAmount,
    totalBeforeOldGold,
    oldGoldAmount,
    totalAfterOldGold,
    roundOff,
    total,
    cashReceived,
    balance,
    cgstRate,
    sgstRate,
  };
}

/** Returns the message to show, or null when the bill can be saved. */
export function validateInvoiceDraft(customerId: string, items: InvoiceItemDraft[]): string | null {
  if (!customerId) return "Please select a customer";

  const hasEmptyItems = items.some(
    (item) => !item.description || !item.itemType || item.grossWeight <= 0
  );
  if (hasEmptyItems) {
    return "Please fill in all item details (description, type, and gross weight required)";
  }
  return null;
}

export function buildCreateInvoicePayload(args: {
  customerId: string;
  items: InvoiceItemDraft[];
  totals: BillTotals;
  discount: number;
  oldGoldWeight: number;
  oldGoldAmount: number;
  cashReceived: number;
  invoiceDate: Date;
  now?: Date;
}): CreateInvoicePayload {
  const { customerId, items, totals, discount, oldGoldWeight, oldGoldAmount, cashReceived, invoiceDate } = args;
  const now = args.now ?? new Date();

  return {
    customerId,
    items: items.map((item) => ({
      description: item.description,
      hsnCode: item.hsnCode,
      itemType: item.itemType,
      pcs: item.pcs,
      grossWeight: item.grossWeight,
      lessWeight: item.lessWeight,
      netWeight: item.netWeight,
      ratePerTenGram: item.ratePerTenGram,
      metalAmount: item.metalAmount,
      labourChargeRate: item.labourChargeRate,
      labourChargeAmount: item.labourChargeAmount,
      amount: item.amount,
    })),
    subtotal: totals.subtotal,
    taxAmount: totals.taxAmount,
    taxRate: totals.cgstRate + totals.sgstRate,
    cgstRate: totals.cgstRate,
    cgstAmount: totals.cgst,
    sgstRate: totals.sgstRate,
    sgstAmount: totals.sgst,
    discount,
    roundOff: totals.roundOff,
    oldGoldWeight,
    oldGoldAmount,
    cashReceived,
    balanceAmount: totals.balance,
    total: totals.total,
    invoiceDate,
    dueDate: new Date(now.getTime() + DUE_IN_MS),
  };
}

/** Number typed into a field; empty or partial input (e.g. ".") counts as 0. */
export function parseDecimalInput(raw: string): number {
  return parseFloat(raw) || 0;
}
