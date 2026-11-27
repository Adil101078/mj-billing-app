// Rules for when fingerprint login asks, and what to do after it (no React, no plugins).

/**
 * Fingerprint is asked on a fresh start and after the phone has been locked,
 * never just for switching apps.
 */
export function shouldRequireUnlock(s: {
  fingerprintEnabled: boolean;
  coldStart: boolean;
  lockedSinceLastUnlock: boolean;
}): boolean {
  return s.fingerprintEnabled && (s.coldStart || s.lockedSinceLastUnlock);
}

export type BiometricLoginResult = "ok" | "invalid-credentials" | "network-error" | "cancelled";

export function resolveBiometricLoginResult(r: BiometricLoginResult): {
  action: "enter" | "delete-credentials-and-show-password" | "show-error" | "stay-locked";
} {
  switch (r) {
    case "ok":
      return { action: "enter" };
    case "invalid-credentials":
      // Password changed elsewhere: forget it and ask for the password once
      return { action: "delete-credentials-and-show-password" };
    case "network-error":
      return { action: "show-error" };
    case "cancelled":
      return { action: "stay-locked" };
  }
}

/** Only a 401 means the stored password is wrong; anything else keeps the stored login. */
export function classifyLoginError(error: unknown): "invalid-credentials" | "network-error" {
  const status = (error as { status?: number } | null)?.status;
  return status === 401 ? "invalid-credentials" : "network-error";
}
