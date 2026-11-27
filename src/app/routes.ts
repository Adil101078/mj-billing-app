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

export const invoicePath = (id: string) => `/invoices/${id}`;
export const customerPath = (id: string) => `/customers/${id}`;
