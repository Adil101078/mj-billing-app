import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRESETS, addDays, startOfDay, type Preset } from "@/lib/dashboard-period";
import { cn } from "@/lib/utils";
import { BottomSheet } from "../../components/BottomSheet";
import { NativeDateInput } from "../../components/NativeDateInput";

export interface CustomRange {
  from: Date;
  to: Date;
}

interface PeriodSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset: Preset;
  custom: CustomRange | undefined;
  onChange: (preset: Preset, custom?: CustomRange) => void;
}

/** Today / 7 days / 30 days / Custom (two native date fields, From and To). */
export function PeriodSheet({ open, onOpenChange, preset, custom, onChange }: PeriodSheetProps) {
  const today = startOfDay(new Date());
  const [showCustom, setShowCustom] = useState(preset === "custom");
  const [from, setFrom] = useState<Date>(custom?.from ?? addDays(today, -6));
  const [to, setTo] = useState<Date>(custom?.to ?? today);

  useEffect(() => {
    if (open) {
      setShowCustom(preset === "custom");
      setFrom(custom?.from ?? addDays(today, -6));
      setTo(custom?.to ?? today);
    }
    // Reset the draft each time the sheet opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = (id: Preset) => {
    if (id === "custom") {
      setShowCustom(true);
      return;
    }
    onChange(id);
    onOpenChange(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Show sales for"
      footer={
        showCustom ? (
          <Button
            className="h-12"
            onClick={() => {
              onChange("custom", { from, to: to < from ? from : to });
              onOpenChange(false);
            }}
          >
            Apply
          </Button>
        ) : undefined
      }
    >
      <ul className="-mx-4">
        {PRESETS.map((p) => {
          const selected = p.id === "custom" ? showCustom : !showCustom && preset === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => pick(p.id)}
                className="flex h-14 w-full items-center justify-between px-4 text-left text-base active:bg-muted"
              >
                <span className={cn(selected && "font-semibold")}>{p.label}</span>
                {selected && <Check className="h-5 w-5 text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
      {showCustom && (
        <div className="space-y-2 pb-2 pt-2">
          <NativeDateInput label="From" value={from} max={today} onChange={setFrom} />
          <NativeDateInput label="To" value={to} min={from} max={today} onChange={setTo} />
        </div>
      )}
    </BottomSheet>
  );
}
