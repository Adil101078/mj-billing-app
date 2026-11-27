import { describe, it, expect } from "vitest";
import { tabForPath, showsBottomNav } from "../routes";

describe("routes", () => {
  it("maps tab paths", () => {
    expect(tabForPath("/")).toBe("home");
    expect(tabForPath("/invoices")).toBe("invoices");
    expect(tabForPath("/customers")).toBe("customers");
    expect(tabForPath("/settings")).toBe("settings");
    expect(tabForPath("/invoices/abc")).toBeNull();
    expect(tabForPath("/new")).toBeNull();
  });

  it("shows the bottom menu only on top-level tabs", () => {
    expect(showsBottomNav("/")).toBe(true);
    expect(showsBottomNav("/customers")).toBe(true);
    expect(showsBottomNav("/settings/tax")).toBe(false);
    expect(showsBottomNav("/new")).toBe(false);
  });
});
