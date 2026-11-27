import { useEffect } from "react";
import { StatusBar, Style } from "@capacitor/status-bar";

/** Matches the status bar icons and colour to the app's light/dark theme. */
export function useSystemBars(isDark: boolean) {
  useEffect(() => {
    const background = getComputedStyle(document.documentElement)
      .getPropertyValue("--background")
      .trim();
    const color = background ? hslToHex(background) : isDark ? "#141519" : "#ffffff";

    // Style.Dark = light icons for a dark background
    StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color }).catch(() => {});
  }, [isDark]);
}

/** "222 13% 9%" (Tailwind CSS variable) → "#141519" */
function hslToHex(value: string): string {
  const [h, s, l] = value.split(/\s+/).map((part) => parseFloat(part));
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}
