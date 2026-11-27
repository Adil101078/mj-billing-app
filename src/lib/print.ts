import { Capacitor, registerPlugin } from "@capacitor/core";

// In the Android app, window.open/window.print don't work inside the WebView, so printing
// goes through the native MJPrint plugin (android/.../PrintPlugin.java), which uses
// Android's print service. In a browser we keep using a print window.
interface MJPrintPlugin {
  print(options: { html: string; jobName: string }): Promise<void>;
}

const MJPrint = registerPlugin<MJPrintPlugin>("MJPrint");

/** Returns false only when the browser blocked the print window. */
export function printHtmlDocument(html: string, jobName: string): boolean {
  if (Capacitor.isNativePlatform()) {
    MJPrint.print({ html, jobName }).catch((error) => {
      console.error("Printing failed:", error);
    });
    return true;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) return false;

  printWindow.document.write(html);
  printWindow.document.close();
  return true;
}
