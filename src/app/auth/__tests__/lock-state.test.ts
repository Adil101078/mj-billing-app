import { describe, it, expect } from "vitest";
import {
  classifyLoginError,
  resolveBiometricLoginResult,
  shouldRequireUnlock,
  wasLockedWhileAway,
} from "../lock-state";

describe("wasLockedWhileAway", () => {
  const pausedAt = 1_000_000;
  it("is false when the screen never turned off", () => expect(wasLockedWhileAway(null, pausedAt)).toBe(false));
  it("is true when the screen turned off after leaving the app", () =>
    expect(wasLockedWhileAway(pausedAt + 60_000, pausedAt)).toBe(true));
  it("is true when the phone was locked with the app open (screen off just before pause)", () =>
    expect(wasLockedWhileAway(pausedAt - 300, pausedAt)).toBe(true));
  it("ignores an older lock, so a later plain app switch doesn't ask", () =>
    expect(wasLockedWhileAway(pausedAt - 10 * 60_000, pausedAt)).toBe(false));
  it("is false when we don't know when the app was left", () => expect(wasLockedWhileAway(pausedAt, null)).toBe(false));
});

describe("shouldRequireUnlock", () => {
  it("never asks when fingerprint is off", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: false, coldStart: true, lockedSinceLastUnlock: true })).toBe(false));
  it("asks on cold start", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: true, coldStart: true, lockedSinceLastUnlock: false })).toBe(true));
  it("does not ask after only switching apps", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: true, coldStart: false, lockedSinceLastUnlock: false })).toBe(false));
  it("asks after the phone was locked", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: true, coldStart: false, lockedSinceLastUnlock: true })).toBe(true));
});

describe("resolveBiometricLoginResult", () => {
  it("deletes stored login when the password no longer works", () =>
    expect(resolveBiometricLoginResult("invalid-credentials").action).toBe("delete-credentials-and-show-password"));
  it("stays locked when the user cancels", () =>
    expect(resolveBiometricLoginResult("cancelled").action).toBe("stay-locked"));
  it("enters on success and shows an error when offline", () => {
    expect(resolveBiometricLoginResult("ok").action).toBe("enter");
    expect(resolveBiometricLoginResult("network-error").action).toBe("show-error");
  });
});

describe("classifyLoginError", () => {
  it("treats 401 as a wrong stored password", () =>
    expect(classifyLoginError(Object.assign(new Error("Invalid email or password"), { status: 401 }))).toBe(
      "invalid-credentials"
    ));
  it("treats a failed fetch or server error as a network problem, keeping the stored login", () => {
    expect(classifyLoginError(new TypeError("Failed to fetch"))).toBe("network-error");
    expect(classifyLoginError(Object.assign(new Error("Error during login"), { status: 500 }))).toBe("network-error");
  });
});
