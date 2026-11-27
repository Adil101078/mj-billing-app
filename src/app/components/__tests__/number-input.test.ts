import { describe, it, expect } from "vitest";
import {
  toDateInputValue,
  fromDateInputValue,
  decimalInputProps,
  digitsInputProps,
  phoneInputProps,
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

  it("uses the right keypads", () => {
    expect(decimalInputProps.inputMode).toBe("decimal");
    expect(digitsInputProps.inputMode).toBe("numeric");
    expect(digitsInputProps.pattern).toBe("[0-9]*");
    expect(phoneInputProps.inputMode).toBe("tel");
  });
});
