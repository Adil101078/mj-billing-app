import { describe, it, expect } from "vitest";
import { invoiceStatusLabel, filterToStatusParam } from "../status";

describe("invoice list helpers", () => {
  it("labels status", () => {
    expect(invoiceStatusLabel({ status: "paid", balanceAmount: 0 })).toEqual({ text: "Paid", tone: "paid" });
    expect(invoiceStatusLabel({ status: "unpaid", balanceAmount: 2000 })).toEqual({ text: "₹2,000 due", tone: "due" });
    expect(invoiceStatusLabel({ status: "unpaid", balanceAmount: 150000 })).toEqual({
      text: "₹1,50,000 due",
      tone: "due",
    });
    expect(invoiceStatusLabel({ status: "cancelled", balanceAmount: 5 })).toEqual({ text: "Cancelled", tone: "muted" });
  });

  it("shows Paid when the invoice is marked paid, even with a balance (same as the website)", () =>
    expect(invoiceStatusLabel({ status: "paid", balanceAmount: 2000 })).toEqual({ text: "Paid", tone: "paid" }));

  it("maps filter chips to the API status param", () => {
    expect(filterToStatusParam("all")).toBeUndefined();
    expect(filterToStatusParam("due")).toBe("unpaid");
    expect(filterToStatusParam("paid")).toBe("paid");
  });
});
