import { describe, it, expect } from "vitest";
import {
  toDateInputValue,
  fromDateInputValue,
  decimalInputProps,
  digitsInputProps,
  phoneInputProps,
  onlyDecimal,
} from "../number-input";

describe("number-input", () => {
  it("formats dates for <input type=date> in local time", () =>
    expect(toDateInputValue(new Date(2026, 10, 7))).toBe("2026-11-07"));

  it("parses date input values as local dates", () => {
    const d = fromDateInputValue("2026-11-07");
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(10);
    expect(d?.getDate()).toBe(7);
    expect(fromDateInputValue("")).toBeNull();
  });

  it("treats a comma from a comma-decimal keypad as the decimal point", () => {
    expect(onlyDecimal("12,5")).toBe("12.5");
    expect(onlyDecimal("10,250")).toBe("10.250");
    expect(onlyDecimal("1.2.3")).toBe("1.23");
    expect(onlyDecimal("-5")).toBe("5");
  });

  it("uses the right keypads", () => {
    expect(decimalInputProps.inputMode).toBe("decimal");
    expect(digitsInputProps.inputMode).toBe("numeric");
    expect(digitsInputProps.pattern).toBe("[0-9]*");
    expect(phoneInputProps.inputMode).toBe("tel");
  });
});
