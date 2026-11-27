import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { parseDecimalInput } from "@/lib/invoice/calculations";
import { addProductType, removeProductType, updateProductType } from "@/lib/settings/settings-form";
import { AppShell } from "../../shell/AppShell";
import { decimalInputProps, digitsInputProps, onlyDecimal, onlyDigits } from "../../components/number-input";
import { useSettingsEditor } from "./useSettingsEditor";

export function ProductTypesScreen() {
  const { draft, setDraft, isLoading, saving, save } = useSettingsEditor();
  // Rates as typed (so "129750." keeps its point while typing)
  const [rates, setRates] = useState<string[]>([]);

  useEffect(() => {
    if (draft) setRates((draft.productTypes || []).map((t: any) => (t.ratePerTenGram ? String(t.ratePerTenGram) : "")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?._id]);

  const types: any[] = draft?.productTypes || [];
  const setTypes = (next: any[]) => setDraft((d: any) => ({ ...d, productTypes: next }));

  return (
    <AppShell
      title="Product types"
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
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          {types.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No product types yet.</p>
          )}
          {types.map((type, index) => (
            <div key={index} className="space-y-3 rounded-2xl border bg-card p-4">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Label htmlFor={`pt-name-${index}`} className="text-xs text-muted-foreground">
                    Name
                  </Label>
                  <Input
                    id={`pt-name-${index}`}
                    value={type.name}
                    placeholder="e.g. Gold 22K"
                    onChange={(e) => setTypes(updateProductType(types, index, "name", e.target.value))}
                    className="h-12 text-base"
                  />
                </div>
                <Button
                  variant="ghost"
                  className="h-12 w-12 shrink-0 p-0 text-destructive"
                  aria-label={`Remove ${type.name || "product type"}`}
                  onClick={() => {
                    setTypes(removeProductType(types, index));
                    setRates((r) => r.filter((_, i) => i !== index));
                  }}
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`pt-rate-${index}`} className="text-xs text-muted-foreground">
                    Rate per 10 g (₹)
                  </Label>
                  <Input
                    id={`pt-rate-${index}`}
                    {...decimalInputProps}
                    value={rates[index] ?? ""}
                    placeholder="0"
                    onChange={(e) => {
                      const raw = onlyDecimal(e.target.value);
                      setRates((r) => r.map((v, i) => (i === index ? raw : v)));
                      setTypes(updateProductType(types, index, "ratePerTenGram", parseDecimalInput(raw)));
                    }}
                    className="h-12 text-base tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`pt-hsn-${index}`} className="text-xs text-muted-foreground">
                    HSN
                  </Label>
                  <Input
                    id={`pt-hsn-${index}`}
                    {...digitsInputProps}
                    value={type.hsnCode || ""}
                    onChange={(e) => setTypes(updateProductType(types, index, "hsnCode", onlyDigits(e.target.value)))}
                    className="h-12 text-base tabular-nums"
                  />
                </div>
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            className="h-12 w-full"
            onClick={() => {
              setTypes(addProductType(types));
              setRates((r) => [...r, ""]);
            }}
          >
            <Plus className="mr-2 h-5 w-5" />
            Add product type
          </Button>
        </div>
      )}
    </AppShell>
  );
}
