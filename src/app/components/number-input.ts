// Input props that open the right Android keypad, and helpers for native date inputs.

/** Weights, rates, amounts, tax %: number keypad with a decimal point. */
export const decimalInputProps = {
  type: "text",
  inputMode: "decimal",
  autoComplete: "off",
} as const;

/** Whole numbers (pieces, HSN): digits only. */
export const digitsInputProps = {
  type: "text",
  inputMode: "numeric",
  pattern: "[0-9]*",
  autoComplete: "off",
} as const;

/** Phone numbers: phone keypad. */
export const phoneInputProps = {
  type: "tel",
  inputMode: "tel",
  autoComplete: "tel",
} as const;

/** Keeps only digits, for fields that must be whole numbers. */
export const onlyDigits = (raw: string) => raw.replace(/\D+/g, "");

/** Keeps digits and one decimal point, for decimal fields. A comma counts as the decimal point. */
export function onlyDecimal(raw: string): string {
  const cleaned = raw.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  return dot === -1 ? cleaned : cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" in local time, the value format of <input type="date">. */
export function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parses an <input type="date"> value as a local date; null when empty or invalid. */
export function fromDateInputValue(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "27 Nov 2026" */
export const formatShortDate = (date: Date) =>
  date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
