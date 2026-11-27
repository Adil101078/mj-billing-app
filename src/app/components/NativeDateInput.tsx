import { useId } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatShortDate, fromDateInputValue, toDateInputValue } from "./number-input";

interface NativeDateInputProps {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  min?: Date;
  max?: Date;
  className?: string;
}

/**
 * A date row that opens Android's own calendar dialog. The real <input type="date">
 * covers the row invisibly, so a tap anywhere opens the native picker.
 */
export function NativeDateInput({ label, value, onChange, min, max, className }: NativeDateInputProps) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={cn(
        "relative flex min-h-12 items-center justify-between gap-3 rounded-lg border bg-background px-4 py-2",
        className
      )}
    >
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2 font-medium">
        {value ? formatShortDate(value) : "Pick a date"}
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
      </span>
      <input
        id={id}
        type="date"
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        value={value ? toDateInputValue(value) : ""}
        min={min ? toDateInputValue(min) : undefined}
        max={max ? toDateInputValue(max) : undefined}
        onChange={(e) => {
          const date = fromDateInputValue(e.target.value);
          if (date) onChange(date);
        }}
      />
    </label>
  );
}
