import { useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { readLogoAsDataUrl } from "@/lib/settings/settings-form";
import { AppShell } from "../../shell/AppShell";
import { phoneInputProps } from "../../components/number-input";
import { useSettingsEditor } from "./useSettingsEditor";

export function ShopDetailsScreen() {
  const { toast } = useToast();
  const { draft, setDraft, isLoading, saving, save } = useSettingsEditor();
  const fileInput = useRef<HTMLInputElement>(null);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((d: any) => ({ ...d, [key]: e.target.value }));

  const pickLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    readLogoAsDataUrl(file).then(
      (logo) => setDraft((d: any) => ({ ...d, logo })),
      (error: Error) => toast({ title: "Error", description: error.message, variant: "destructive" })
    );
  };

  return (
    <AppShell
      title="Shop details"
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
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="space-y-4 pb-4">
          <div className="space-y-2">
            <Label>Shop logo</Label>
            <div className="flex items-center gap-4">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border bg-muted/40">
                {draft.logo ? (
                  <img src={draft.logo} alt="Shop logo" className="h-full w-full object-contain" />
                ) : (
                  <ImagePlus className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="outline" className="h-11" onClick={() => fileInput.current?.click()}>
                  {draft.logo ? "Change logo" : "Add logo"}
                </Button>
                {draft.logo && (
                  <Button
                    variant="ghost"
                    className="h-11 text-destructive"
                    onClick={() => setDraft((d: any) => ({ ...d, logo: "" }))}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                )}
              </div>
              <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={pickLogo} />
            </div>
            <p className="text-xs text-muted-foreground">PNG or JPG, under 2MB.</p>
          </div>

          <Field id="shop-name" label="Shop name">
            <Input id="shop-name" value={draft.shopName || ""} onChange={set("shopName")} className="h-12 text-base" />
          </Field>
          <Field id="shop-address" label="Address">
            <Input id="shop-address" value={draft.address || ""} onChange={set("address")} className="h-12 text-base" />
          </Field>
          <Field id="shop-phone" label="Phone">
            <Input id="shop-phone" {...phoneInputProps} value={draft.phone || ""} onChange={set("phone")} className="h-12 text-base" />
          </Field>
          <Field id="shop-email" label="Email">
            <Input
              id="shop-email"
              type="email"
              inputMode="email"
              value={draft.email || ""}
              onChange={set("email")}
              className="h-12 text-base"
            />
          </Field>
          <Field id="shop-gst" label="GST number">
            <Input
              id="shop-gst"
              value={draft.gstNumber || ""}
              onChange={set("gstNumber")}
              autoCapitalize="characters"
              className="h-12 text-base uppercase"
            />
          </Field>
        </div>
      )}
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
