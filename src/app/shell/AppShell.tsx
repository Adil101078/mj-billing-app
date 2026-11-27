import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { showsBottomNav } from "../routes";
import { BottomNav } from "./BottomNav";
import { TitleBar } from "./TitleBar";

interface AppShellProps {
  title: string;
  back?: boolean | (() => void);
  actions?: ReactNode;
  /** Pinned above the bottom edge, e.g. the New invoice total bar. */
  footer?: ReactNode;
  /** Content without the default padding (lists that run edge to edge). */
  flush?: boolean;
  children: ReactNode;
}

/** One app screen: title bar, scrolling content, and the bottom menu on top-level tabs. */
export function AppShell({ title, back, actions, footer, flush, children }: AppShellProps) {
  const [location] = useLocation();
  const withNav = showsBottomNav(location);

  return (
    <div className="flex h-[100dvh] flex-col bg-background pt-[env(safe-area-inset-top)]">
      <TitleBar title={title} back={back} actions={actions} />
      <main
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain",
          !flush && "px-4 py-4"
        )}
      >
        {children}
      </main>
      {footer && (
        <div className={cn("shrink-0 border-t bg-background", !withNav && "pb-[env(safe-area-inset-bottom)]")}>
          {footer}
        </div>
      )}
      {withNav && <BottomNav />}
    </div>
  );
}
