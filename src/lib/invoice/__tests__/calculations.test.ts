import { describe, it, expect } from "vitest";
import {
  newItemDraft,
  applyItemChange,
  calculateInvoiceTotals,
  validateInvoiceDraft,
  buildCreateInvoicePayload,
  parseDecimalInput,
} from "../calculations";

const types = [{ name: "Gold 22K", ratePerTenGram: 129750, hsnCode: "7113" }];

function ring() {
  let item = newItemDraft("1");
  item = applyItemChange(item, "description", "Gold ring", types);
  item = applyItemChange(item, "itemType", "Gold 22K", types);
  item = applyItemChange(item, "grossWeight", 10.5, types);
  item = applyItemChange(item, "lessWeight", 0.25, types);
  return applyItemChange(item, "labourChargeRate", 500, types);
}

describe("applyItemChange", () => {
  it("fills rate and HSN from the type and computes amounts", () => {
    const item = ring();
    expect(item.ratePerTenGram).toBe(129750);
    expect(item.hsnCode).toBe("7113");
    expect(item.netWeight).toBeCloseTo(10.25, 10);
    expect(item.metalAmount).toBeCloseTo(132993.75, 6);
    expect(item.labourChargeAmount).toBeCloseTo(5125, 6);
    expect(item.amount).toBeCloseTo(138118.75, 6);
  });

  it("does not change the item it was given", () => {
    const start = newItemDraft("1");
    applyItemChange(start, "grossWeight", 5, types);
    expect(start.grossWeight).toBe(0);
  });
});

describe("calculateInvoiceTotals", () => {
  it("matches the website maths for GST, discount, old gold and round-off", () => {
    const t = calculateInvoiceTotals([ring()], {
      cgstRate: 1.5,
      sgstRate: 1.5,
      discount: 100,
      oldGoldAmount: 2000,
      cashReceived: 50000,
    });
    expect(t.subtotal).toBeCloseTo(138118.75, 6);
    expect(t.cgst).toBeCloseTo(2071.78125, 6);
    expect(t.taxAmount).toBeCloseTo(4143.5625, 6);
    expect(t.totalBeforeOldGold).toBeCloseTo(142162.3125, 6);
    expect(t.totalAfterOldGold).toBeCloseTo(140162.3125, 6);
    expect(t.roundOff).toBeCloseTo(-0.3125, 6);
    expect(t.total).toBe(140162);
    expect(t.balance).toBe(90162);
  });

  it("treats an empty bill as zero", () => {
    const t = calculateInvoiceTotals([newItemDraft("1")], {
      cgstRate: 1.5,
      sgstRate: 1.5,
      discount: 0,
      oldGoldAmount: 0,
      cashReceived: 0,
    });
    expect(t.total).toBe(0);
    expect(t.balance).toBe(0);
  });
});

describe("validateInvoiceDraft", () => {
  it("requires a customer", () =>
    expect(validateInvoiceDraft("", [ring()])).toBe("Please select a customer"));
  it("requires description, type and gross weight", () =>
    expect(validateInvoiceDraft("c1", [newItemDraft("1")])).toBe(
      "Please fill in all item details (description, type, and gross weight required)"
    ));
  it("accepts a complete bill", () => expect(validateInvoiceDraft("c1", [ring()])).toBeNull());
});

describe("buildCreateInvoicePayload", () => {
  it("builds the same payload the website sends", () => {
    const items = [ring()];
    const totals = calculateInvoiceTotals(items, {
      cgstRate: 1.5,
      sgstRate: 1.5,
      discount: 100,
      oldGoldAmount: 2000,
      cashReceived: 50000,
    });
    const now = new Date("2026-11-27T10:00:00Z");
    const p = buildCreateInvoicePayload({
      customerId: "c1",
      items,
      totals,
      discount: 100,
      oldGoldWeight: 1.2,
      oldGoldAmount: 2000,
      cashReceived: 50000,
      invoiceDate: now,
      now,
    });
    expect(p.taxRate).toBe(3);
    expect(p.total).toBe(140162);
    expect(p.balanceAmount).toBe(90162);
    expect(p.items[0]).not.toHaveProperty("id");
    expect(p.dueDate.toISOString()).toBe("2026-12-27T10:00:00.000Z");
  });
});

describe("parseDecimalInput", () => {
  it("returns 0 for empty or partial input", () => {
    expect(parseDecimalInput("")).toBe(0);
    expect(parseDecimalInput(".")).toBe(0);
    expect(parseDecimalInput("10.250")).toBe(10.25);
  });
});
