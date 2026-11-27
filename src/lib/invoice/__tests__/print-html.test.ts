import { describe, it, expect } from "vitest";
import { buildInvoicePrintHtml } from "../print-html";

const settings = {
  shopName: "M J Jewellers",
  address: "Main Road",
  phone: "9999999999",
  gstNumber: "23ABCDE1234F1Z5",
  logo: "",
  cgstRate: 1.5,
  sgstRate: 1.5,
};

const invoice = {
  invoiceNumber: "MJ2026-0001",
  invoiceDate: "2026-11-27T10:00:00.000Z",
  customerName: "Ramesh Kumar",
  items: [
    {
      description: "Gold ring",
      hsnCode: "7113",
      itemType: "Gold 22K",
      pcs: 1,
      grossWeight: 10.5,
      lessWeight: 0.25,
      netWeight: 10.25,
      ratePerTenGram: 129750,
      metalAmount: 132993.75,
      labourChargeRate: 500,
      labourChargeAmount: 5125,
      amount: 138118.75,
    },
  ],
  subtotal: 138118.75,
  taxAmount: 4143.56,
  taxRate: 3,
  cgstRate: 1.5,
  sgstRate: 1.5,
  cgstAmount: 2071.78,
  sgstAmount: 2071.78,
  discount: 100,
  oldGoldWeight: 1.2,
  oldGoldAmount: 2000,
  roundOff: -0.31,
  total: 140162,
  cashReceived: 50000,
  balanceAmount: 90162,
};

describe("buildInvoicePrintHtml", () => {
  const html = buildInvoicePrintHtml(invoice, settings);

  it("is a full A5 document titled with the invoice number", () => {
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<title>Invoice MJ2026-0001</title>");
    expect(html).toContain("size: A5 portrait");
  });

  it("prints the date as DD/MM/YYYY and money with 2 decimals", () => {
    expect(html).toContain("27/11/2026");
    expect(html).toContain("138118.75");
    expect(html).toContain("90162.00");
  });

  it("uses the default Hindi note when the invoice has none", () =>
    expect(html).toContain("नोट - टूटने-फूटने की कोई गारंटी नहीं है।"));

  it("matches the stored snapshot", () => expect(html).toMatchSnapshot());
});
