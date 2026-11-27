// Screens of the Android app and which ones show the bottom menu.

export const APP_ROUTES = {
  home: "/",
  invoices: "/invoices",
  invoice: "/invoices/:id",
  newInvoice: "/new",
  customers: "/customers",
  customerNew: "/customers/new",
  customer: "/customers/:id",
  settings: "/settings",
  settingsShop: "/settings/shop",
  settingsTax: "/settings/tax",
  settingsProducts: "/settings/products",
  login: "/login",
} as const;

export type TabId = "home" | "invoices" | "new" | "customers" | "settings";

const TAB_PATHS: Record<string, TabId> = {
  [APP_ROUTES.home]: "home",
  [APP_ROUTES.invoices]: "invoices",
  [APP_ROUTES.customers]: "customers",
  [APP_ROUTES.settings]: "settings",
};

/** The tab a top-level path belongs to; null for sub-screens and New invoice. */
export function tabForPath(path: string): TabId | null {
  return TAB_PATHS[path] ?? null;
}

/** The bottom menu shows only on the four top-level tabs. */
export function showsBottomNav(path: string): boolean {
  return tabForPath(path) !== null;
}

/**
 * What the phone's Back button does on a screen: close the app on Home (and login),
 * go to Home from the other tabs (they replace history, so there's nothing to go back to),
 * otherwise go back one screen.
 */
export function backActionFor(path: string): "exit" | "home" | "back" {
  if (path === APP_ROUTES.home || path === APP_ROUTES.login) return "exit";
  if (tabForPath(path)) return "home";
  return "back";
}

export const invoicePath = (id: string) => `/invoices/${id}`;
export const customerPath = (id: string) => `/customers/${id}`;
