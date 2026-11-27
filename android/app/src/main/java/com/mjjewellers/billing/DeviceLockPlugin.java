package com.mjjewellers.billing;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Records when the phone's screen last turned off (phone locked). The web app compares it with
 * the time it was left, so fingerprint login asks again only after a lock, not an app switch.
 * A time is used rather than a flag because Android may deliver the broadcast late.
 */
@CapacitorPlugin(name = "DeviceLock")
public class DeviceLockPlugin extends Plugin {

    private volatile long lastScreenOffAt = 0L;

    private final BroadcastReceiver screenOffReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                lastScreenOffAt = System.currentTimeMillis();
            }
        }
    };

    @Override
    public void load() {
        // SCREEN_OFF is a system broadcast, delivered to a not-exported receiver
        ContextCompat.registerReceiver(
            getContext(),
            screenOffReceiver,
            new IntentFilter(Intent.ACTION_SCREEN_OFF),
            ContextCompat.RECEIVER_NOT_EXPORTED
        );
    }

    @Override
    protected void handleOnDestroy() {
        try {
            getContext().unregisterReceiver(screenOffReceiver);
        } catch (IllegalArgumentException ignored) {
            // Not registered
        }
    }

    /** Resolves { at } = epoch milliseconds of the last screen-off, or null if none since start. */
    @PluginMethod
    public void getLastScreenOff(PluginCall call) {
        JSObject result = new JSObject();
        if (lastScreenOffAt > 0) {
            result.put("at", lastScreenOffAt);
        } else {
            result.put("at", JSObject.NULL);
        }
        call.resolve(result);
    }
}
