package com.bayitana.app;

import android.annotation.SuppressLint;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the app keep its reminders alive: battery exemption, and the phone maker's auto-launch screen. */
@CapacitorPlugin(name = "Battery")
public class BatteryPlugin extends Plugin {

    private static final String[][] LAUNCH_SCREENS = {
        { "com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity" },
        { "com.hihonor.systemmanager", "com.hihonor.systemmanager.appcontrol.activity.StartupAppControlActivity" },
        { "com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity" },
        { "com.huawei.systemmanager", "com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity" },
        { "com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity" },
        { "com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity" },
        { "com.oplus.safecenter", "com.oplus.safecenter.startupapp.view.StartupAppListActivity" },
        { "com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity" },
        { "com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity" }
    };

    private Uri packageUri() {
        return Uri.parse("package:" + getContext().getPackageName());
    }

    private boolean open(Intent intent) {
        try {
            getActivity().startActivity(intent);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        JSObject out = new JSObject();
        out.put("ignoring", pm == null || pm.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        out.put("brand", Build.MANUFACTURER);
        call.resolve(out);
    }

    @SuppressLint("BatteryLife")
    @PluginMethod
    public void request(PluginCall call) {
        if (!open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, packageUri()))) {
            open(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        }
        call.resolve();
    }

    @PluginMethod
    public void openLaunch(PluginCall call) {
        for (String[] s : LAUNCH_SCREENS) {
            if (open(new Intent().setComponent(new ComponentName(s[0], s[1])))) {
                call.resolve();
                return;
            }
        }
        open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, packageUri()));
        call.resolve();
    }
}
