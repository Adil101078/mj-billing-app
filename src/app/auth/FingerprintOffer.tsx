import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { BottomSheet } from "../components/BottomSheet";
import { enableFingerprint } from "./biometric";

/** Shown right after a password login on a phone with a fingerprint set up. */
export function FingerprintOffer({
  login,
  onClose,
  onEnabled,
}: {
  login: { email: string; password: string } | null;
  onClose: () => void;
  onEnabled: () => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const turnOn = async () => {
    if (!login) return;
    setBusy(true);
    try {
      if (await enableFingerprint(login.email, login.password)) {
        onEnabled();
        toast({ title: "Fingerprint login turned on" });
      }
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return (
    <BottomSheet
      open={login !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Use fingerprint to log in?"
      description="Next time, open the app with your fingerprint instead of typing your password. You can change this in Settings."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12" onClick={onClose} disabled={busy}>
            Not now
          </Button>
          <Button className="h-12" onClick={turnOn} disabled={busy}>
            Turn on
          </Button>
        </div>
      }
    />
  );
}
