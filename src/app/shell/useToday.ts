import { useEffect, useState } from "react";
import { App } from "@capacitor/app";
import { dayKey } from "@/lib/dashboard-period";

/**
 * Today's date key ("2026-11-28"), updated when the app comes back and once a minute,
 * so "Today" doesn't stay on yesterday when the app is left open overnight.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey(new Date()));

  useEffect(() => {
    const refresh = () => setToday(dayKey(new Date()));
    const timer = setInterval(refresh, 60_000);
    const listener = App.addListener("resume", refresh);
    return () => {
      clearInterval(timer);
      listener.then((l) => l.remove());
    };
  }, []);

  return today;
}
