import { describe, it, expect, vi, afterEach } from "vitest";
import { buildPeriod, buildSalesChartRows } from "../dashboard-period";

afterEach(() => vi.useRealTimers());

describe("buildPeriod", () => {
  it("today covers one day and charts the last 7", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 15, 0));
    const p = buildPeriod("today");
    expect(p.days).toBe(1);
    expect(p.groupBy).toBe("day");
    expect(p.salesLabel).toBe("Sales today");
    expect(p.previousLabel).toBe("yesterday");
    expect(p.params.from).toBe(new Date(2026, 10, 27).toISOString());
    expect(p.params.to).toBe(new Date(2026, 10, 28).toISOString());
    expect(p.params.trendFrom).toBe(new Date(2026, 10, 21).toISOString());
  });

  it("7 days starts six days back", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 15, 0));
    const p = buildPeriod("7d");
    expect(p.days).toBe(7);
    expect(p.salesLabel).toBe("Sales in the last 7 days");
    expect(p.params.from).toBe(new Date(2026, 10, 21).toISOString());
  });

  it("fills every day in the chart window, including days without sales", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 15, 0));
    const rows = buildSalesChartRows([{ key: "2026-11-25", sales: 5000, invoices: 2 }], buildPeriod("today"));
    expect(rows.map((r) => r.key)).toEqual([
      "2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27",
    ]);
    expect(rows[4]).toMatchObject({ sales: 5000, invoices: 2 });
    expect(rows[0]).toMatchObject({ sales: 0, invoices: 0 });
  });

  it("long custom ranges group by month", () => {
    const p = buildPeriod("custom", { from: new Date(2026, 0, 1), to: new Date(2026, 5, 30) });
    expect(p.groupBy).toBe("month");
    expect(p.salesLabel).toBe("Sales in this period");
  });
});
