import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateCustomer } from "@/lib/hooks";
import { BottomSheet } from "../../components/BottomSheet";
import { phoneInputProps } from "../../components/number-input";

const EMPTY = { name: "", phone: "", email: "", address: "", gstNumber: "" };

/** Quick add, same fields and payload as the website's "Add new customer". */
export function NewCustomerSheet({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (customer: any) => void;
}) {
  const createCustomer = useCreateCustomer();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone are required");
      return;
    }
    setError(null);
    try {
      const result = await createCustomer.mutateAsync({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: { street: form.address.trim(), city: "", state: "", zipCode: "", country: "India" },
        gstNumber: form.gstNumber.trim(),
      });
      setForm(EMPTY);
      onCreated(result.customer);
    } catch (e: any) {
      setError(e?.message || "Failed to add customer");
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="New customer"
      footer={
        <Button className="h-12" onClick={save} disabled={createCustomer.isPending}>
          {createCustomer.isPending ? "Adding…" : "Add customer"}
        </Button>
      }
    >
      <div className="space-y-3 pb-2">
        <Field id="nc-name" label="Name">
          <Input id="nc-name" value={form.name} onChange={set("name")} autoCapitalize="words" className="h-12 text-base" />
        </Field>
        <Field id="nc-phone" label="Phone">
          <Input id="nc-phone" {...phoneInputProps} value={form.phone} onChange={set("phone")} className="h-12 text-base" />
        </Field>
        <Field id="nc-email" label="Email (optional)">
          <Input id="nc-email" type="email" inputMode="email" value={form.email} onChange={set("email")} className="h-12 text-base" />
        </Field>
        <Field id="nc-address" label="Address (optional)">
          <Input id="nc-address" value={form.address} onChange={set("address")} className="h-12 text-base" />
        </Field>
        <Field id="nc-gst" label="GST number (optional)">
          <Input
            id="nc-gst"
            value={form.gstNumber}
            onChange={set("gstNumber")}
            autoCapitalize="characters"
            className="h-12 text-base uppercase"
          />
        </Field>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </BottomSheet>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}
