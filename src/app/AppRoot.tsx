import type { ReactNode } from "react";
import { Redirect, Route, Switch } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { useSystemTheme } from "./shell/useSystemTheme";
import { useSystemBars } from "./shell/useSystemBars";
import { useAndroidBackButton } from "./shell/useAndroidBackButton";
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

function Loading() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center">
      <Skeleton className="h-16 w-16 rounded-full" />
    </div>
  );
}

function AppRouter({ onLogout }: { onLogout: () => void }) {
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
        <SettingsScreen onLogout={onLogout} />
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

/** Root of the Android app: phone theme, Back button, and app screens instead of the website layout. */
export function AppRoot() {
  const isDark = useSystemTheme();
  useSystemBars(isDark);
  useAndroidBackButton();
  const { isAuthenticated, isLoading, logout } = useAuth();

  let content: ReactNode;
  if (isLoading) {
    content = <Loading />;
  } else if (!isAuthenticated) {
    content = <LoginScreen />;
  } else {
    content = <AppRouter onLogout={logout} />;
  }

  return (
    <>
      {content}
      <AppToaster />
    </>
  );
}
