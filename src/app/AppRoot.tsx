import { lazy, Suspense, type ReactNode } from "react";
import { Redirect, Route, Switch } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { AppShell } from "./shell/AppShell";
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

// Website pages stand in for app screens that haven't been built yet.
const Login = lazy(() => import("@/pages/login"));
const SettingsPage = lazy(() => import("@/pages/settings"));

function Loading() {
  return (
    <div className="space-y-3 p-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function Screen({ title, back, children }: { title: string; back?: boolean; children: ReactNode }) {
  return (
    <AppShell title={title} back={back}>
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </AppShell>
  );
}

function AppRouter() {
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
        <Screen title="Settings">
          <SettingsPage />
        </Screen>
      </Route>
      <Route>
        <Redirect to={APP_ROUTES.home} />
      </Route>
    </Switch>
  );
}

/** Root of the Android app: phone theme, Back button, and app screens instead of the website layout. */
export function AppRoot() {
  const isDark = useSystemTheme();
  useSystemBars(isDark);
  useAndroidBackButton();
  const { isAuthenticated, isLoading } = useAuth();

  let content: ReactNode;
  if (isLoading) {
    content = <Loading />;
  } else if (!isAuthenticated) {
    content = (
      <Suspense fallback={<Loading />}>
        <Login />
      </Suspense>
    );
  } else {
    content = <AppRouter />;
  }

  return (
    <>
      {content}
      <AppToaster />
    </>
  );
}
