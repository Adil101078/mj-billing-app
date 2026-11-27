import { useCallback, useEffect, useRef, useState } from "react";
import { App } from "@capacitor/app";
import { DeviceLock, isFingerprintAvailable, isFingerprintEnabled } from "./biometric";
import { shouldRequireUnlock, wasLockedWhileAway } from "./lock-state";

// Android may deliver a queued screen-off broadcast just after the app comes back
const RESUME_SETTLE_MS = 600;

/**
 * Fingerprint lock state. Locks on a fresh start and when the app comes back after the
 * phone was locked; switching apps alone doesn't lock.
 */
export function useAppLock() {
  const [ready, setReady] = useState(false);
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  // True while deciding whether to lock after coming back (the app stays covered meanwhile)
  const [checking, setChecking] = useState(false);
  const enabledRef = useRef(false);
  const pausedAt = useRef<number | null>(null);

  // Fresh start
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [isAvailable, isEnabled] = await Promise.all([isFingerprintAvailable(), isFingerprintEnabled()]);
      if (cancelled) return;
      setAvailable(isAvailable);
      setEnabled(isEnabled);
      enabledRef.current = isEnabled;
      setLocked(shouldRequireUnlock({ fingerprintEnabled: isEnabled, coldStart: true, lockedSinceLastUnlock: false }));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Leaving and coming back to the app
  useEffect(() => {
    const onPause = App.addListener("pause", () => {
      pausedAt.current = Date.now();
    });
    const onResume = App.addListener("resume", () => {
      if (!enabledRef.current) return;
      const leftAt = pausedAt.current;
      setChecking(true);
      setTimeout(async () => {
        const { at } = await DeviceLock.getLastScreenOff().catch(() => ({ at: null }));
        if (
          shouldRequireUnlock({
            fingerprintEnabled: enabledRef.current,
            coldStart: false,
            lockedSinceLastUnlock: wasLockedWhileAway(at, leftAt),
          })
        ) {
          setLocked(true);
        }
        setChecking(false);
      }, RESUME_SETTLE_MS);
    });
    return () => {
      onPause.then((l) => l.remove());
      onResume.then((l) => l.remove());
    };
  }, []);

  const setFingerprintEnabled = useCallback((value: boolean) => {
    enabledRef.current = value;
    setEnabled(value);
  }, []);

  return {
    ready,
    available,
    enabled,
    locked,
    checking,
    unlock: useCallback(() => setLocked(false), []),
    setFingerprintEnabled,
  };
}
