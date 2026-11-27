import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { parseDecimalInput } from "@/lib/invoice/calculations";
import { AppShell } from "../../shell/AppShell";
import { decimalInputProps, onlyDecimal } from "../../components/number-input";
import { useSettingsEditor } from "./useSettingsEditor";

export function TaxRatesScreen() {
  const { draft, setDraft, isLoading, saving, save } = useSettingsEditor();
  const [cgst, setCgst] = useState("");
  const [sgst, setSgst] = useState("");

  useEffect(() => {
    if (draft) {
      setCgst(String(draft.cgstRate ?? 0));
      setSgst(String(draft.sgstRate ?? 0));
    }
    // Only when the settings first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?._id]);

  const change = (key: "cgstRate" | "sgstRate", setRaw: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = onlyDecimal(e.target.value);
    setRaw(raw);
    setDraft((d: any) => ({ ...d, [key]: parseDecimalInput(raw) }));
  };

  const total = parseDecimalInput(cgst) + parseDecimalInput(sgst);

  return (
    <AppShell
      title="Tax rates"
      back
      footer={
        <div className="px-4 py-3">
          <Button className="h-12 w-full text-base" onClick={save} disabled={saving || !draft}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      }
    >
      {isLoading || !draft ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tax-cgst">CGST (%)</Label>
              <Input id="tax-cgst" {...decimalInputProps} value={cgst} onChange={change("cgstRate", setCgst)} className="h-12 text-base tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tax-sgst">SGST (%)</Label>
              <Input id="tax-sgst" {...decimalInputProps} value={sgst} onChange={change("sgstRate", setSgst)} className="h-12 text-base tabular-nums" />
            </div>
          </div>
          <p className="rounded-lg bg-muted/60 px-4 py-3 text-sm">
            Total GST on new bills: <span className="font-semibold tabular-nums">{+total.toFixed(2)}%</span>
          </p>
        </div>
      )}
    </AppShell>
  );
}
