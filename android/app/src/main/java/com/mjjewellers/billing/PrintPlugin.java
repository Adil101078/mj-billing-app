package com.mjjewellers.billing;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Prints an HTML document through Android's print service (printers, Save as PDF).
 * The WebView can't use window.open/window.print, so the web app calls this instead
 * (see src/lib/print.ts).
 */
@CapacitorPlugin(name = "MJPrint")
public class PrintPlugin extends Plugin {

    // Kept until the print job starts, so it isn't garbage-collected while rendering
    private WebView printWebView;

    @PluginMethod
    public void print(PluginCall call) {
        String html = call.getString("html");
        if (html == null || html.isEmpty()) {
            call.reject("Nothing to print");
            return;
        }
        String jobName = call.getString("jobName", "Invoice");

        getActivity().runOnUiThread(() -> {
            WebView webView = new WebView(getContext());
            webView.setWebViewClient(new WebViewClient() {
                private boolean started = false;

                @Override
                public void onPageFinished(WebView view, String url) {
                    if (started) return;
                    started = true;

                    PrintManager printManager =
                        (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                    PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(jobName);
                    // Invoices are laid out for A5 (@page size in the invoice HTML)
                    PrintAttributes attributes = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A5)
                        .build();
                    printManager.print(jobName, adapter, attributes);

                    printWebView = null;
                    call.resolve();
                }
            });
            // JavaScript stays off: the invoice is static HTML and its auto-print script is web-only
            webView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            printWebView = webView;
        });
    }
}
