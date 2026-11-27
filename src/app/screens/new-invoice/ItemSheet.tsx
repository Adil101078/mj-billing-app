import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  applyItemChange,
  parseDecimalInput,
  type InvoiceItemDraft,
  type ProductType,
} from "@/lib/invoice/calculations";
import { BottomSheet } from "../../components/BottomSheet";
import { decimalInputProps, digitsInputProps, onlyDecimal, onlyDigits } from "../../components/number-input";
import { formatRupees } from "../home/format";

type NumberField = "pcs" | "grossWeight" | "lessWeight" | "ratePerTenGram" | "labourChargeRate";

interface ItemSheetProps {
  /** The item being edited; null when the sheet is closed. */
  item: InvoiceItemDraft | null;
  isNew: boolean;
  productTypes: ProductType[];
  onClose: () => void;
  onSave: (item: InvoiceItemDraft) => void;
  onDelete: (id: string) => void;
}

const rawFrom = (item: InvoiceItemDraft): Record<NumberField, string> => ({
  pcs: item.pcs ? String(item.pcs) : "",
  grossWeight: item.grossWeight ? String(item.grossWeight) : "",
  lessWeight: item.lessWeight ? String(item.lessWeight) : "",
  ratePerTenGram: item.ratePerTenGram ? String(item.ratePerTenGram) : "",
  labourChargeRate: item.labourChargeRate ? String(item.labourChargeRate) : "",
});

/** One item's fields in a bottom sheet. Amounts use the shared bill maths. */
export function ItemSheet({ item, isNew, productTypes, onClose, onSave, onDelete }: ItemSheetProps) {
  const [draft, setDraft] = useState<InvoiceItemDraft | null>(item);
  const [raw, setRaw] = useState<Record<NumberField, string>>(item ? rawFrom(item) : rawFrom({} as InvoiceItemDraft));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(item);
    if (item) setRaw(rawFrom(item));
    setError(null);
  }, [item]);

  if (!draft) return <BottomSheet open={false} onOpenChange={() => {}} title="Item" />;

  const change = (field: keyof InvoiceItemDraft, value: string | number) =>
    setDraft((current) => (current ? applyItemChange(current, field, value, productTypes) : current));

  const changeNumber = (field: NumberField, text: string, digitsOnly = false) => {
    const cleaned = digitsOnly ? onlyDigits(text) : onlyDecimal(text);
    setRaw((r) => ({ ...r, [field]: cleaned }));
    change(field, digitsOnly ? parseInt(cleaned, 10) || 0 : parseDecimalInput(cleaned));
  };

  const pickType = (name: string) => {
    if (!draft) return;
    const next = applyItemChange(draft, "itemType", name, productTypes);
    setDraft(next);
    // The type fills in its rate and HSN code
    setRaw((r) => ({ ...r, ratePerTenGram: next.ratePerTenGram ? String(next.ratePerTenGram) : "" }));
  };

  const save = () => {
    if (!draft.description.trim() || !draft.itemType || draft.grossWeight <= 0) {
      setError("Description, type and gross weight are required");
      return;
    }
    onSave({ ...draft, pcs: draft.pcs >= 1 ? draft.pcs : 1 });
  };

  return (
    <BottomSheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={isNew ? "Add item" : "Edit item"}
      footer={
        <div className="flex gap-3">
          {!isNew && (
            <Button
              variant="outline"
              className="h-12 w-12 shrink-0 p-0 text-destructive"
              aria-label="Delete item"
              onClick={() => onDelete(draft.id)}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
          )}
          <Button className="h-12 flex-1" onClick={save}>
            {isNew ? "Add item" : "Save item"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pb-2">
        <Field label="Description" htmlFor="item-desc">
          <Input
            id="item-desc"
            value={draft.description}
            placeholder="e.g. Gold ring"
            autoCapitalize="sentences"
            onChange={(e) => change("description", e.target.value)}
            className="h-12 text-base"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type" htmlFor="item-type">
            {/* A plain select opens Android's own picker */}
            <select
              id="item-type"
              value={draft.itemType}
              onChange={(e) => pickType(e.target.value)}
              className="h-12 w-full rounded-md border border-input bg-background px-3 text-base"
            >
              <option value="" disabled>
                Choose
              </option>
              {productTypes.map((type) => (
                <option key={type.name} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="HSN" htmlFor="item-hsn">
            <Input
              id="item-hsn"
              {...digitsInputProps}
              value={draft.hsnCode}
              onChange={(e) => change("hsnCode", onlyDigits(e.target.value))}
              className="h-12 text-base"
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Pieces" htmlFor="item-pcs">
            <Input
              id="item-pcs"
              {...digitsInputProps}
              value={raw.pcs}
              placeholder="1"
              onChange={(e) => changeNumber("pcs", e.target.value, true)}
              className="h-12 text-base tabular-nums"
            />
          </Field>
          <Field label="Gross wt (g)" htmlFor="item-gross">
            <Input
              id="item-gross"
              {...decimalInputProps}
              value={raw.grossWeight}
              placeholder="0.000"
              onChange={(e) => changeNumber("grossWeight", e.target.value)}
              className="h-12 text-base tabular-nums"
            />
          </Field>
          <Field label="Less wt (g)" htmlFor="item-less">
            <Input
              id="item-less"
              {...decimalInputProps}
              value={raw.lessWeight}
              placeholder="0.000"
              onChange={(e) => changeNumber("lessWeight", e.target.value)}
              className="h-12 text-base tabular-nums"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Rate per 10 g" htmlFor="item-rate">
            <Input
              id="item-rate"
              {...decimalInputProps}
              value={raw.ratePerTenGram}
              placeholder="0"
              onChange={(e) => changeNumber("ratePerTenGram", e.target.value)}
              className="h-12 text-base tabular-nums"
            />
          </Field>
          <Field label="Labour per g" htmlFor="item-labour">
            <Input
              id="item-labour"
              {...decimalInputProps}
              value={raw.labourChargeRate}
              placeholder="0"
              onChange={(e) => changeNumber("labourChargeRate", e.target.value)}
              className="h-12 text-base tabular-nums"
            />
          </Field>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3 text-sm">
          <span className="text-muted-foreground">Net {draft.netWeight.toFixed(3)} g</span>
          <span className="text-base font-semibold tabular-nums">{formatRupees(draft.amount)}</span>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </BottomSheet>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}
