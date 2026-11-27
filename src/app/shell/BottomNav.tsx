import { FileText, Home, Plus, Settings, Users } from "lucide-react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { APP_ROUTES, tabForPath, type TabId } from "../routes";

const TABS: { id: TabId; label: string; path: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", path: APP_ROUTES.home, icon: Home },
  { id: "invoices", label: "Invoices", path: APP_ROUTES.invoices, icon: FileText },
  { id: "new", label: "New", path: APP_ROUTES.newInvoice, icon: Plus },
  { id: "customers", label: "Customers", path: APP_ROUTES.customers, icon: Users },
  { id: "settings", label: "Settings", path: APP_ROUTES.settings, icon: Settings },
];

export function BottomNav() {
  const [location, setLocation] = useLocation();
  const active = tabForPath(location);

  return (
    <nav
      aria-label="Main"
      className="z-30 shrink-0 border-t bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-16 grid-cols-5">
        {TABS.map((tab) => {
          const selected = tab.id === active;
          const Icon = tab.icon;
          return (
            <li key={tab.id}>
              <button
                type="button"
                onClick={() => {
                  if (!selected) setLocation(tab.path, { replace: tab.id !== "new" });
                }}
                aria-current={selected ? "page" : undefined}
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-xs font-medium"
              >
                {tab.id === "new" ? (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                    <Icon className="h-6 w-6" />
                  </span>
                ) : (
                  <>
                    <span
                      className={cn(
                        "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
                        selected ? "bg-primary/15 text-primary" : "text-muted-foreground"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className={selected ? "text-foreground" : "text-muted-foreground"}>
                      {tab.label}
                    </span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
