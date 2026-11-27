import { useCallback, useEffect, useRef, useState } from "react";
import { App } from "@capacitor/app";
import { DeviceLock, isFingerprintAvailable, isFingerprintEnabled } from "./biometric";
import { shouldRequireUnlock } from "./lock-state";

/**
 * Fingerprint lock state. Locks on a fresh start and when the app comes back after the
 * phone was locked; switching apps alone doesn't lock.
 */
export function useAppLock() {
  const [ready, setReady] = useState(false);
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const enabledRef = useRef(false);

  // Fresh start
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [isAvailable, isEnabled] = await Promise.all([isFingerprintAvailable(), isFingerprintEnabled()]);
      // Clear any flag left from before this start
      await DeviceLock.consumeLockedFlag().catch(() => ({ locked: false }));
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

  // Coming back to the app
  useEffect(() => {
    const listener = App.addListener("resume", async () => {
      const { locked: phoneWasLocked } = await DeviceLock.consumeLockedFlag().catch(() => ({ locked: false }));
      if (
        shouldRequireUnlock({
          fingerprintEnabled: enabledRef.current,
          coldStart: false,
          lockedSinceLastUnlock: phoneWasLocked,
        })
      ) {
        setLocked(true);
      }
    });
    return () => {
      listener.then((l) => l.remove());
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
    unlock: useCallback(() => setLocked(false), []),
    setFingerprintEnabled,
  };
}
