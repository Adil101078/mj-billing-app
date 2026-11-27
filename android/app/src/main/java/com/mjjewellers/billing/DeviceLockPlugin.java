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
 * Tells the web app whether the phone's screen was turned off (phone locked) since it last
 * asked. Fingerprint login asks again only after that, not when just switching apps.
 */
@CapacitorPlugin(name = "DeviceLock")
public class DeviceLockPlugin extends Plugin {

    private volatile boolean lockedSinceLastCheck = false;

    private final BroadcastReceiver screenOffReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                lockedSinceLastCheck = true;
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

    /** Resolves { locked } = whether the screen turned off since the last call, then resets it. */
    @PluginMethod
    public void consumeLockedFlag(PluginCall call) {
        JSObject result = new JSObject();
        result.put("locked", lockedSinceLastCheck);
        lockedSinceLastCheck = false;
        call.resolve(result);
    }
}
