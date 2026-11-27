import { describe, it, expect } from "vitest";
import { tabForPath, showsBottomNav, backActionFor } from "../routes";

describe("routes", () => {
  it("maps tab paths", () => {
    expect(tabForPath("/")).toBe("home");
    expect(tabForPath("/invoices")).toBe("invoices");
    expect(tabForPath("/customers")).toBe("customers");
    expect(tabForPath("/settings")).toBe("settings");
    expect(tabForPath("/invoices/abc")).toBeNull();
    expect(tabForPath("/new")).toBeNull();
  });

  it("phone Back: closes the app on Home, goes Home from other tabs, else goes back", () => {
    expect(backActionFor("/")).toBe("exit");
    expect(backActionFor("/login")).toBe("exit");
    expect(backActionFor("/invoices")).toBe("home");
    expect(backActionFor("/customers")).toBe("home");
    expect(backActionFor("/settings")).toBe("home");
    expect(backActionFor("/invoices/abc")).toBe("back");
    expect(backActionFor("/settings/tax")).toBe("back");
    expect(backActionFor("/new")).toBe("back");
  });

  it("shows the bottom menu only on top-level tabs", () => {
    expect(showsBottomNav("/")).toBe(true);
    expect(showsBottomNav("/customers")).toBe(true);
    expect(showsBottomNav("/settings/tax")).toBe(false);
    expect(showsBottomNav("/new")).toBe(false);
  });
});
