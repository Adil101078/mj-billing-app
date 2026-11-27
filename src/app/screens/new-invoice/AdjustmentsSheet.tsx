import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseDecimalInput } from "@/lib/invoice/calculations";
import { BottomSheet } from "../../components/BottomSheet";
import { decimalInputProps, onlyDecimal } from "../../components/number-input";
import type { DraftAdjustments } from "./draft";

const FIELDS: { key: keyof DraftAdjustments; label: string; placeholder: string }[] = [
  { key: "discount", label: "Discount (₹)", placeholder: "0" },
  { key: "oldGoldWeight", label: "Old gold weight (g)", placeholder: "0.000" },
  { key: "oldGoldAmount", label: "Old gold value (₹)", placeholder: "0" },
  { key: "cashReceived", label: "Cash received (₹)", placeholder: "0" },
];

const toRaw = (a: DraftAdjustments) =>
  Object.fromEntries(FIELDS.map((f) => [f.key, a[f.key] ? String(a[f.key]) : ""])) as Record<
    keyof DraftAdjustments,
    string
  >;

/** Discount, old gold and cash received for the bill. */
export function AdjustmentsSheet({
  open,
  onOpenChange,
  value,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: DraftAdjustments;
  onSave: (value: DraftAdjustments) => void;
}) {
  const [raw, setRaw] = useState(toRaw(value));

  useEffect(() => {
    if (open) setRaw(toRaw(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Discount, old gold, cash"
      footer={
        <Button
          className="h-12"
          onClick={() => {
            onSave({
              discount: parseDecimalInput(raw.discount),
              oldGoldWeight: parseDecimalInput(raw.oldGoldWeight),
              oldGoldAmount: parseDecimalInput(raw.oldGoldAmount),
              cashReceived: parseDecimalInput(raw.cashReceived),
            });
            onOpenChange(false);
          }}
        >
          Done
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3 pb-2">
        {FIELDS.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <Label htmlFor={`adj-${field.key}`} className="text-xs text-muted-foreground">
              {field.label}
            </Label>
            <Input
              id={`adj-${field.key}`}
              {...decimalInputProps}
              value={raw[field.key]}
              placeholder={field.placeholder}
              onChange={(e) => setRaw((r) => ({ ...r, [field.key]: onlyDecimal(e.target.value) }))}
              className="h-12 text-base tabular-nums"
            />
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}
