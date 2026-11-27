import { describe, it, expect } from "vitest";
import {
  addProductType,
  updateProductType,
  removeProductType,
  readLogoAsDataUrl,
  LOGO_TOO_LARGE_MESSAGE,
} from "../settings-form";

describe("product type helpers", () => {
  it("adds, updates and removes without mutating", () => {
    const start = [{ name: "Gold 22K", ratePerTenGram: 129750, hsnCode: "7113" }];
    const added = addProductType(start);
    expect(start).toHaveLength(1);
    expect(added[1]).toEqual({ name: "", ratePerTenGram: 0, hsnCode: "" });
    expect(updateProductType(added, 1, "name", "Silver")[1].name).toBe("Silver");
    expect(added[1].name).toBe("");
    expect(removeProductType(added, 0)).toEqual([{ name: "", ratePerTenGram: 0, hsnCode: "" }]);
  });
});

describe("readLogoAsDataUrl", () => {
  it("rejects files over 2MB", async () => {
    const big = { size: 2 * 1024 * 1024 + 1 } as File;
    await expect(readLogoAsDataUrl(big)).rejects.toThrow(LOGO_TOO_LARGE_MESSAGE);
  });
});
