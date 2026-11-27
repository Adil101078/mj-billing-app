import { registerPlugin } from "@capacitor/core";
import { BiometryType, NativeBiometric } from "@capgo/capacitor-native-biometric";

// The login is kept by the plugin in Android's Keystore-backed storage, never in localStorage,
// and read only after a successful fingerprint (or phone PIN) check.
const SERVER = "mj-billing";

interface DeviceLockPlugin {
  consumeLockedFlag(): Promise<{ locked: boolean }>;
}

/** Native signal: was the phone locked since we last asked? (android/.../DeviceLockPlugin.java) */
export const DeviceLock = registerPlugin<DeviceLockPlugin>("DeviceLock");

/** True when the phone has a fingerprint (or other biometric) set up. */
export async function isFingerprintAvailable(): Promise<boolean> {
  try {
    const result = await NativeBiometric.isAvailable({ useFallback: false });
    return result.isAvailable;
  } catch {
    return false;
  }
}

export async function isFingerprintEnabled(): Promise<boolean> {
  try {
    const { isSaved } = await NativeBiometric.isCredentialsSaved({ server: SERVER });
    return isSaved;
  } catch {
    return false;
  }
}

/** Asks for fingerprint, or the phone's PIN/pattern as a backup. Resolves true on success. */
export async function verifyFingerprint(reason: string): Promise<boolean> {
  try {
    await NativeBiometric.verifyIdentity({
      title: "MJ Invoice",
      subtitle: reason,
      reason,
      maxAttempts: 5,
      allowedBiometryTypes: [
        BiometryType.FINGERPRINT,
        BiometryType.FACE_AUTHENTICATION,
        BiometryType.DEVICE_CREDENTIAL,
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/** Confirms with a fingerprint, then stores the login. Resolves true when turned on. */
export async function enableFingerprint(email: string, password: string): Promise<boolean> {
  if (!(await verifyFingerprint("Confirm to turn on fingerprint login"))) return false;
  await NativeBiometric.setCredentials({ username: email, password, server: SERVER });
  return true;
}

/** Fingerprint check, then the stored login; null if cancelled or nothing is stored. */
export async function unlockWithFingerprint(): Promise<{ email: string; password: string } | null> {
  if (!(await verifyFingerprint("Unlock MJ Invoice"))) return null;
  try {
    const credentials = await NativeBiometric.getCredentials({ server: SERVER });
    return { email: credentials.username, password: credentials.password };
  } catch {
    return null;
  }
}

/** After a successful password login, keep the stored login current (e.g. password changed). */
export async function updateStoredLogin(email: string, password: string): Promise<void> {
  try {
    await NativeBiometric.setCredentials({ username: email, password, server: SERVER });
  } catch {
    // Keep the old one; the next fingerprint login falls back to the password
  }
}

export async function disableFingerprint(): Promise<void> {
  try {
    await NativeBiometric.deleteCredentials({ server: SERVER });
  } catch {
    // Nothing stored
  }
}
