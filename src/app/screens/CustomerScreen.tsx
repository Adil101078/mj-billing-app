import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { MoreVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useCreateCustomer, useCustomer, useDeleteCustomer, useUpdateCustomer } from "@/lib/hooks";
import { AppShell } from "../shell/AppShell";
import { TitleBarAction } from "../shell/TitleBar";
import { BottomSheet } from "../components/BottomSheet";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { phoneInputProps } from "../components/number-input";
import { APP_ROUTES } from "../routes";
import {
  EMPTY_CUSTOMER_FORM,
  customerFormFrom,
  toCustomerPayload,
  validateCustomerForm,
  type CustomerForm,
} from "./customers/customer-form";

/** Add a customer (/customers/new) or view and edit one (/customers/:id). */
export function CustomerScreen() {
  const { id = "" } = useParams<{ id: string }>();
  const isNew = id === "new";
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: customer, isLoading, isError } = useCustomer(isNew ? "" : id);
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const [form, setForm] = useState<CustomerForm>(EMPTY_CUSTOMER_FORM);
  const [error, setError] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (customer) setForm(customerFormFrom(customer));
  }, [customer]);

  const set = (key: keyof CustomerForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const saving = createCustomer.isPending || updateCustomer.isPending;

  const save = async () => {
    const problem = validateCustomerForm(form);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    try {
      if (isNew) {
        await createCustomer.mutateAsync(toCustomerPayload(form));
        toast({ title: "Customer added" });
      } else {
        await updateCustomer.mutateAsync({ id, data: toCustomerPayload(form) });
        toast({ title: "Customer updated" });
      }
      setLocation(APP_ROUTES.customers, { replace: true });
    } catch (e: any) {
      setError(e?.message || "Failed to save customer");
    }
  };

  const remove = async () => {
    try {
      await deleteCustomer.mutateAsync(id);
      toast({ title: "Customer deleted" });
      setConfirmDelete(false);
      setLocation(APP_ROUTES.customers, { replace: true });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Failed to delete customer", variant: "destructive" });
    }
  };

  return (
    <AppShell
      title={isNew ? "New customer" : customer?.name || "Customer"}
      back
      actions={
        !isNew && customer ? (
          <TitleBarAction label="More" onClick={() => setMoreOpen(true)}>
            <MoreVertical className="h-6 w-6" />
          </TitleBarAction>
        ) : undefined
      }
      footer={
        <div className="px-4 py-3">
          <Button className="h-12 w-full text-base" onClick={save} disabled={saving || (!isNew && !customer)}>
            {saving ? "Saving…" : isNew ? "Add customer" : "Save changes"}
          </Button>
        </div>
      }
    >
      {!isNew && isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : !isNew && (isError || !customer) ? (
        <p className="py-16 text-center text-sm text-muted-foreground">This customer couldn't be found.</p>
      ) : (
        <div className="space-y-4 pb-4">
          <Field id="cu-name" label="Name">
            <Input id="cu-name" value={form.name} onChange={set("name")} autoCapitalize="words" className="h-12 text-base" />
          </Field>
          <Field id="cu-phone" label="Phone">
            <Input id="cu-phone" {...phoneInputProps} value={form.phone} onChange={set("phone")} className="h-12 text-base" />
          </Field>
          <Field id="cu-email" label="Email (optional)">
            <Input id="cu-email" type="email" inputMode="email" value={form.email} onChange={set("email")} className="h-12 text-base" />
          </Field>
          <Field id="cu-address" label="Address (optional)">
            <Input id="cu-address" value={form.address} onChange={set("address")} className="h-12 text-base" />
          </Field>
          <Field id="cu-gst" label="GST number (optional)">
            <Input
              id="cu-gst"
              value={form.gstNumber}
              onChange={set("gstNumber")}
              autoCapitalize="characters"
              className="h-12 text-base uppercase"
            />
          </Field>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}

      <BottomSheet open={moreOpen} onOpenChange={setMoreOpen} title="More">
        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            setConfirmDelete(true);
          }}
          className="-mx-4 flex h-14 w-[calc(100%+2rem)] items-center gap-3 px-4 text-left text-destructive active:bg-muted"
        >
          <Trash2 className="h-5 w-5" />
          Delete customer
        </button>
      </BottomSheet>

      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this customer?"
        message="Their past invoices stay, but the customer is removed from your list."
        confirmLabel="Delete"
        destructive
        busy={deleteCustomer.isPending}
        onConfirm={remove}
      />
    </AppShell>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
