import { useEffect, useState } from "react";

const query = "(prefers-color-scheme: dark)";

/**
 * The app follows the phone's dark/light setting and updates live when it changes.
 * (The website keeps its own sun/moon toggle and saved choice.)
 */
export function useSystemTheme(): boolean {
  const [isDark, setIsDark] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    const apply = () => setIsDark(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  return isDark;
}
