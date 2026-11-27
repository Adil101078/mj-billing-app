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

// The phone may be locked while the app is open; its screen-off then comes a moment before the pause
const SCREEN_OFF_TOLERANCE_MS = 2000;

/**
 * Whether the phone was locked while the user was away from the app, from the time the
 * screen last turned off and the time the app was left. Time-based, so a screen-off that
 * Android delivers late still counts once, and an older lock never triggers a later prompt.
 */
export function wasLockedWhileAway(screenOffAt: number | null, pausedAt: number | null): boolean {
  if (screenOffAt === null || pausedAt === null) return false;
  return screenOffAt >= pausedAt - SCREEN_OFF_TOLERANCE_MS;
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
