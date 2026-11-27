import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shown on the right of the title line (e.g. an amount). */
  trailing?: ReactNode;
  /** Shown on the right of the subtitle line (e.g. a status). */
  trailingSub?: ReactNode;
  leading?: ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  className?: string;
}

/** A tappable two-line list row, at least 64dp tall. */
export function ListRow({
  title,
  subtitle,
  trailing,
  trailingSub,
  leading,
  chevron,
  onClick,
  className,
}: ListRowProps) {
  const body = (
    <>
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate font-medium">{title}</span>
          {trailing && <span className="shrink-0 font-semibold tabular-nums">{trailing}</span>}
        </span>
        {(subtitle || trailingSub) && (
          <span className="mt-0.5 flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <span className="truncate">{subtitle}</span>
            {trailingSub && <span className="shrink-0">{trailingSub}</span>}
          </span>
        )}
      </span>
      {chevron && <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />}
    </>
  );

  const classes = cn("flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left", className);

  return onClick ? (
    <button type="button" onClick={onClick} className={cn(classes, "active:bg-muted")}>
      {body}
    </button>
  ) : (
    <div className={classes}>{body}</div>
  );
}
