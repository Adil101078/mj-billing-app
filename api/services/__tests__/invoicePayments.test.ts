import { describe, it, expect } from "vitest";
import { applyCashReceivedTotal } from "../invoicePayments";

const now = new Date("2026-11-27T10:00:00Z");
const inv = (status = "unpaid") => ({ total: 48200, status });

describe("applyCashReceivedTotal", () => {
  it("sets the total and recalculates the balance", () =>
    expect(applyCashReceivedTotal(inv(), 46200, now)).toEqual({
      cashReceived: 46200,
      balanceAmount: 2000,
      status: "unpaid",
    }));

  it("marks paid when fully received", () =>
    expect(applyCashReceivedTotal(inv(), 48200, now)).toEqual({
      cashReceived: 48200,
      balanceAmount: 0,
      status: "paid",
      paidAt: now,
    }));

  it("moves a paid invoice back to unpaid when corrected down", () =>
    expect(applyCashReceivedTotal(inv("paid"), 40000, now)).toMatchObject({
      status: "unpaid",
      balanceAmount: 8200,
    }));

  it("accepts numeric strings", () =>
    expect(applyCashReceivedTotal(inv(), "100", now)).toMatchObject({ cashReceived: 100 }));

  it("rejects missing, NaN, negative, above total and cancelled", () => {
    expect(applyCashReceivedTotal(inv(), undefined, now)).toEqual({ error: "Total received is required" });
    expect(applyCashReceivedTotal(inv(), "", now)).toEqual({ error: "Total received is required" });
    expect(applyCashReceivedTotal(inv(), "abc", now)).toEqual({ error: "Total received must be a number" });
    expect(applyCashReceivedTotal(inv(), -1, now)).toEqual({ error: "Total received can't be negative" });
    expect(applyCashReceivedTotal(inv(), 48201, now)).toEqual({
      error: "Total received can't be more than the invoice total",
    });
    expect(applyCashReceivedTotal(inv("cancelled"), 100, now)).toEqual({
      error: "Can't change payments on a cancelled invoice",
    });
  });
});
