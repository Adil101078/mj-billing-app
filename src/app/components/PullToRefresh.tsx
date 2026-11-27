import { useRef, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const TRIGGER_PX = 70;
const MAX_PULL_PX = 110;

/** Pull down at the top of the screen to refresh. */
export function PullToRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<unknown>;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const scrollTop = () => ref.current?.closest("main")?.scrollTop ?? 0;

  const onTouchStart = (e: React.TouchEvent) => {
    startY.current = !refreshing && scrollTop() <= 0 ? e.touches[0].clientY : null;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    const distance = e.touches[0].clientY - startY.current;
    // Resistance so it feels like a native pull
    setPull(distance > 0 ? Math.min(MAX_PULL_PX, distance * 0.5) : 0);
  };

  const onTouchEnd = async () => {
    if (startY.current === null) return;
    startY.current = null;
    if (pull >= TRIGGER_PX * 0.5 + 20) {
      setRefreshing(true);
      setPull(TRIGGER_PX * 0.6);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  return (
    <div ref={ref} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      <div
        className="flex items-end justify-center overflow-hidden transition-[height] duration-150"
        style={{ height: pull }}
        aria-hidden={!refreshing}
      >
        <RefreshCw
          className={cn("mb-2 h-5 w-5 text-primary", refreshing && "animate-spin")}
          style={{ transform: refreshing ? undefined : `rotate(${pull * 3}deg)` }}
        />
      </div>
      {children}
    </div>
  );
}
