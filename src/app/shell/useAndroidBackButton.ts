import { useEffect } from "react";
import { App } from "@capacitor/app";
import { APP_ROUTES } from "../routes";

// Open sheets and screens with unsaved work register a handler here so the phone's
// Back button closes them first, instead of leaving the screen.
type BackHandler = () => void;
const handlers: BackHandler[] = [];

/** Registers a Back handler; the most recent one runs first. Returns an unregister function. */
export function pushBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index !== -1) handlers.splice(index, 1);
  };
}

/** Phone Back: close the top sheet, else go back one screen, else close the app on Home. */
export function useAndroidBackButton() {
  useEffect(() => {
    const listener = App.addListener("backButton", () => {
      const top = handlers[handlers.length - 1];
      if (top) {
        top();
        return;
      }
      if (window.location.pathname === APP_ROUTES.home || window.location.pathname === APP_ROUTES.login) {
        App.exitApp();
        return;
      }
      window.history.back();
    });
    return () => {
      listener.then((l) => l.remove());
    };
  }, []);
}

/** While `active`, the phone's Back button calls `onBack` instead of navigating. */
export function useBackHandler(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active) return;
    return pushBackHandler(onBack);
  }, [active, onBack]);
}
