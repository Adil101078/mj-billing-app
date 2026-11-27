import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { LogOut, Package, Percent, Store } from "lucide-react";
import { useSettings } from "@/lib/hooks";
import { AppShell } from "../shell/AppShell";
import { ListRow } from "../components/ListRow";
import { ConfirmSheet } from "../components/ConfirmSheet";
import { APP_ROUTES } from "../routes";

interface SettingsScreenProps {
  /** The "Fingerprint login" row (filled in by the fingerprint feature). */
  fingerprintRow?: ReactNode;
  onLogout: () => void;
}

const icon = (Icon: typeof Store) => (
  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
    <Icon className="h-5 w-5" />
  </span>
);

/** Android-style grouped settings list. */
export function SettingsScreen({ fingerprintRow, onLogout }: SettingsScreenProps) {
  const [, setLocation] = useLocation();
  const { data: settings } = useSettings();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <AppShell title="Settings" flush>
      <div className="space-y-6 py-4">
        <Group title="Shop">
          <ListRow
            leading={icon(Store)}
            title="Shop details"
            subtitle={settings?.shopName || "Name, address, logo"}
            chevron
            onClick={() => setLocation(APP_ROUTES.settingsShop)}
          />
          <ListRow
            leading={icon(Percent)}
            title="Tax rates"
            subtitle={settings ? `CGST ${settings.cgstRate}% · SGST ${settings.sgstRate}%` : "CGST and SGST"}
            chevron
            onClick={() => setLocation(APP_ROUTES.settingsTax)}
          />
          <ListRow
            leading={icon(Package)}
            title="Product types"
            subtitle={settings ? `${settings.productTypes?.length || 0} types` : "Rates and HSN codes"}
            chevron
            onClick={() => setLocation(APP_ROUTES.settingsProducts)}
          />
        </Group>

        {fingerprintRow && <Group title="Security">{fingerprintRow}</Group>}

        <Group>
          <ListRow
            leading={
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <LogOut className="h-5 w-5" />
              </span>
            }
            title={<span className="text-destructive">Log out</span>}
            onClick={() => setConfirmLogout(true)}
          />
        </Group>
      </div>

      <ConfirmSheet
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Log out?"
        message="You'll need to sign in again to use the app."
        confirmLabel="Log out"
        destructive
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout();
        }}
      />
    </AppShell>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && (
        <h2 className="px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      )}
      <div className="divide-y border-y bg-card">{children}</div>
    </section>
  );
}
