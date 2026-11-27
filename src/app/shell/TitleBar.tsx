import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface TitleBarProps {
  title: string;
  /** Shows a back arrow; defaults to going back one screen. */
  back?: boolean | (() => void);
  actions?: ReactNode;
}

export function TitleBar({ title, back, actions }: TitleBarProps) {
  const onBack = typeof back === "function" ? back : () => window.history.back();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-1 border-b bg-background/95 px-1 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {back ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-12 w-12 items-center justify-center rounded-full active:bg-muted"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
      ) : (
        <span className="w-3" />
      )}
      <h1 className={cn("min-w-0 flex-1 truncate text-xl font-semibold", !back && "pl-1")}>{title}</h1>
      {actions && <div className="flex shrink-0 items-center">{actions}</div>}
    </header>
  );
}

/** A round 48dp icon button for title bar actions. */
export function TitleBarAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-12 w-12 items-center justify-center rounded-full active:bg-muted"
    >
      {children}
    </button>
  );
}
