import { describe, it, expect } from "vitest";
import { draftReducer, initialDraft } from "../draft";
import { newItemDraft } from "@/lib/invoice/calculations";

describe("draftReducer", () => {
  it("starts empty and not dirty", () => {
    expect(initialDraft().items).toHaveLength(0);
    expect(initialDraft().isDirty).toBe(false);
  });

  it("adds, replaces and removes items by id and marks dirty", () => {
    const a = { ...newItemDraft("a"), description: "Ring" };
    let s = draftReducer(initialDraft(), { type: "upsertItem", item: a });
    s = draftReducer(s, { type: "upsertItem", item: { ...a, description: "Chain" } });
    expect(s.items.map((i) => i.description)).toEqual(["Chain"]);
    expect(s.isDirty).toBe(true);
    s = draftReducer(s, { type: "removeItem", id: "a" });
    expect(s.items).toHaveLength(0);
  });

  it("keeps adjustments and marks dirty when they change", () => {
    const s = draftReducer(initialDraft(), {
      type: "setAdjustments",
      adjustments: { discount: 100, oldGoldWeight: 1.2, oldGoldAmount: 2000, cashReceived: 50000 },
    });
    expect(s.adjustments.oldGoldAmount).toBe(2000);
    expect(s.isDirty).toBe(true);
  });
});
