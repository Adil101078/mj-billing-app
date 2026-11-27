import { useCallback, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Redirect, Route, Switch } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { useSystemTheme } from "./shell/useSystemTheme";
import { useSystemBars } from "./shell/useSystemBars";
import { useAndroidBackButton, useBackHandler } from "./shell/useAndroidBackButton";
import { App } from "@capacitor/app";
import { AppToaster } from "./components/AppToaster";
import { APP_ROUTES } from "./routes";
import { HomeScreen } from "./screens/HomeScreen";
import { InvoicesScreen } from "./screens/InvoicesScreen";
import { InvoiceScreen } from "./screens/InvoiceScreen";
import { NewInvoiceScreen } from "./screens/NewInvoiceScreen";
import { CustomersScreen } from "./screens/CustomersScreen";
import { CustomerScreen } from "./screens/CustomerScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { ShopDetailsScreen } from "./screens/settings/ShopDetailsScreen";
import { TaxRatesScreen } from "./screens/settings/TaxRatesScreen";
import { ProductTypesScreen } from "./screens/settings/ProductTypesScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { LockScreen } from "./screens/LockScreen";
import { useAppLock } from "./auth/useAppLock";
import { FingerprintRow } from "./auth/FingerprintRow";
import { FingerprintOffer } from "./auth/FingerprintOffer";
import { disableFingerprint, unlockWithFingerprint, updateStoredLogin } from "./auth/biometric";
import { classifyLoginError, resolveBiometricLoginResult, type BiometricLoginResult } from "./auth/lock-state";

function Loading() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center">
      <Skeleton className="h-16 w-16 rounded-full" />
    </div>
  );
}

function AppRouter({ onLogout, fingerprintRow }: { onLogout: () => void; fingerprintRow: ReactNode }) {
  return (
    <Switch>
      <Route path={APP_ROUTES.home}>
        <HomeScreen />
      </Route>
      <Route path={APP_ROUTES.invoices}>
        <InvoicesScreen />
      </Route>
      <Route path={APP_ROUTES.invoice}>
        <InvoiceScreen />
      </Route>
      <Route path={APP_ROUTES.newInvoice}>
        <NewInvoiceScreen />
      </Route>
      <Route path={APP_ROUTES.customers}>
        <CustomersScreen />
      </Route>
      {/* Also handles /customers/new (id = "new") */}
      <Route path={APP_ROUTES.customer}>
        <CustomerScreen />
      </Route>
      <Route path={APP_ROUTES.settings}>
        <SettingsScreen onLogout={onLogout} fingerprintRow={fingerprintRow} />
      </Route>
      <Route path={APP_ROUTES.settingsShop}>
        <ShopDetailsScreen />
      </Route>
      <Route path={APP_ROUTES.settingsTax}>
        <TaxRatesScreen />
      </Route>
      <Route path={APP_ROUTES.settingsProducts}>
        <ProductTypesScreen />
      </Route>
      <Route>
        <Redirect to={APP_ROUTES.home} replace />
      </Route>
    </Switch>
  );
}

/** Root of the Android app: phone theme, Back button, fingerprint lock, and the app screens. */
export function AppRoot() {
  const isDark = useSystemTheme();
  useSystemBars(isDark);
  useAndroidBackButton();
  const { isAuthenticated, isLoading, login, logout } = useAuth();
  const lock = useAppLock();

  const [usePassword, setUsePassword] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  const [offer, setOffer] = useState<{ email: string; password: string } | null>(null);

  const unlock = useCallback(async () => {
    setUnlocking(true);
    setLockMessage(null);
    try {
      const stored = await unlockWithFingerprint();
      if (!stored) return; // Cancelled: stay on the lock screen
      if (isAuthenticated) {
        lock.unlock();
        return;
      }
      // Login expired: sign in again with the stored login
      let result: BiometricLoginResult = "ok";
      try {
        await login(stored.email, stored.password);
      } catch (error) {
        result = classifyLoginError(error);
      }
      const { action } = resolveBiometricLoginResult(result);
      if (action === "enter") {
        lock.unlock();
      } else if (action === "delete-credentials-and-show-password") {
        await disableFingerprint();
        lock.setFingerprintEnabled(false);
        setUsePassword(true);
      } else if (action === "show-error") {
        setLockMessage("Couldn't sign in. Check the internet and try again.");
      }
    } finally {
      setUnlocking(false);
    }
  }, [isAuthenticated, login, lock]);

  const afterPasswordLogin = useCallback(
    (email: string, password: string) => {
      lock.unlock();
      setUsePassword(false);
      if (lock.enabled) {
        updateStoredLogin(email, password);
      } else if (lock.available) {
        setOffer({ email, password });
      }
    },
    [lock]
  );

  const logoutAndForget = useCallback(async () => {
    await disableFingerprint();
    lock.setFingerprintEnabled(false);
    logout();
  }, [lock, logout]);

  const ready = !isLoading && lock.ready;
  const gateVisible = ready && (!isAuthenticated || (lock.enabled && lock.locked));
  // While the lock or login screen shows, the phone's Back closes the app instead of navigating behind it
  useBackHandler(gateVisible, exitApp);

  if (!ready) {
    return (
      <>
        <Loading />
        <AppToaster />
      </>
    );
  }

  const gate = !gateVisible ? (
    lock.checking ? (
      // Briefly covers the app while deciding whether the phone was locked
      <div className="flex min-h-[100dvh] items-center justify-center">
        <img src="/favicon.png" alt="" className="h-24 w-auto object-contain" />
      </div>
    ) : null
  ) : lock.enabled && !usePassword ? (
    <LockScreen busy={unlocking} message={lockMessage} onUnlock={unlock} onUsePassword={() => setUsePassword(true)} />
  ) : (
    <LoginScreen onLoggedIn={afterPasswordLogin} />
  );

  return (
    <>
      {/* The app stays mounted under the lock screen so an unsaved bill isn't lost */}
      {isAuthenticated && (
        <AppRouter
          onLogout={logoutAndForget}
          fingerprintRow={
            <FingerprintRow available={lock.available} enabled={lock.enabled} onChange={lock.setFingerprintEnabled} />
          }
        />
      )}
      {/* Above everything, including open bottom sheets (which portal to the body at z-50) */}
      {gate &&
        createPortal(<div className="fixed inset-0 z-[200] overflow-y-auto bg-background">{gate}</div>, document.body)}
      <FingerprintOffer login={offer} onClose={() => setOffer(null)} onEnabled={() => lock.setFingerprintEnabled(true)} />
      <AppToaster />
    </>
  );
}

const exitApp = () => {
  App.exitApp();
};
