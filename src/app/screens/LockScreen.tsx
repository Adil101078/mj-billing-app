import { useEffect, useRef } from "react";
import { Fingerprint, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LockScreenProps {
  busy: boolean;
  message?: string | null;
  onUnlock: () => void;
  onUsePassword: () => void;
}

/** Covers the app while locked; asks for the fingerprint straight away. */
export function LockScreen({ busy, message, onUnlock, onUsePassword }: LockScreenProps) {
  const asked = useRef(false);

  useEffect(() => {
    if (!asked.current) {
      asked.current = true;
      onUnlock();
    }
  }, [onUnlock]);

  return (
    <div className="flex min-h-[100dvh] flex-col items-center bg-background px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-[calc(env(safe-area-inset-top)+4rem)] text-center">
      <img src="/favicon.png" alt="M J Jewellers" className="h-28 w-auto object-contain" />
      <p className="mt-2 text-lg text-muted-foreground">Billing System</p>

      <div className="mt-auto flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onUnlock}
          disabled={busy}
          aria-label="Unlock with fingerprint"
          className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-primary active:bg-primary/25"
        >
          {busy ? <Loader2 className="h-9 w-9 animate-spin" /> : <Fingerprint className="h-10 w-10" />}
        </button>
        <p className="text-sm text-muted-foreground">Touch the sensor to unlock</p>
        {message && <p className="text-sm text-destructive">{message}</p>}
        <Button variant="ghost" onClick={onUsePassword} className="h-12 text-primary">
          Use password instead
        </Button>
      </div>
    </div>
  );
}
