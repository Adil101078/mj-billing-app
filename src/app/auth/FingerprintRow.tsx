import { useState } from "react";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { BottomSheet } from "../components/BottomSheet";
import { disableFingerprint, enableFingerprint } from "./biometric";

interface FingerprintRowProps {
  available: boolean;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

/** Settings → Fingerprint login switch. Turning it on asks for the password once. */
export function FingerprintRow({ available, enabled, onChange }: FingerprintRowProps) {
  const { admin, login } = useAuth();
  const { toast } = useToast();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const turnOff = async () => {
    await disableFingerprint();
    onChange(false);
    toast({ title: "Fingerprint login turned off" });
  };

  const turnOn = async () => {
    if (!admin?.email || !password) return;
    setBusy(true);
    try {
      // Checks the password before storing it (the auth context shows a message if it's wrong)
      await login(admin.email, password);
      if (await enableFingerprint(admin.email, password)) {
        onChange(true);
        setAsking(false);
        toast({ title: "Fingerprint login turned on" });
      }
    } catch {
      // Wrong password: message already shown
    } finally {
      setBusy(false);
      setPassword("");
    }
  };

  return (
    <>
      <label className="flex min-h-16 items-center gap-3 px-4 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Fingerprint className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Fingerprint login</span>
          <span className="block text-sm text-muted-foreground">
            {available ? (enabled ? "On · asks after the phone is locked" : "Off") : "Not set up on this phone"}
          </span>
        </span>
        <Switch
          checked={enabled}
          disabled={!available}
          onCheckedChange={(checked) => (checked ? setAsking(true) : turnOff())}
          aria-label="Fingerprint login"
        />
      </label>

      <BottomSheet
        open={asking}
        onOpenChange={setAsking}
        title="Turn on fingerprint login"
        description="Enter your password once. After that, your fingerprint logs you in."
        footer={
          <Button className="h-12" onClick={turnOn} disabled={busy || !password}>
            {busy ? "Checking…" : "Continue"}
          </Button>
        }
      >
        <div className="space-y-1.5 pb-2">
          <Label htmlFor="fp-password">Password</Label>
          <Input
            id="fp-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 text-base"
          />
        </div>
      </BottomSheet>
    </>
  );
}
