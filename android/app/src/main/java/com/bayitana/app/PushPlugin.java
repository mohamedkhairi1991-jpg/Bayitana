package com.bayitana.app;

import android.content.Intent;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.unifiedpush.android.connector.UnifiedPush;

/** Registers this phone for instant push, and tells the web app which screen a tapped notification wants. */
@CapacitorPlugin(name = "BayPush")
public class PushPlugin extends Plugin {

    @PluginMethod
    public void register(PluginCall call) {
        String vapid = call.getString("vapid");
        if (vapid == null) {
            call.reject("vapid");
            return;
        }
        try {
            PushSvc.prefs(getContext()).edit().remove("error").apply();
            // الموزّع المدمج داخل التطبيق نفسه (خدمات غوغل)
            UnifiedPush.saveDistributor(getContext(), getContext().getPackageName());
            UnifiedPush.register(getContext(), "default", "بيتنا", vapid);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void get(PluginCall call) {
        SharedPreferences p = PushSvc.prefs(getContext());
        JSObject out = new JSObject();
        for (String k : new String[] { "endpoint", "p256dh", "auth", "error" }) out.put(k, p.getString(k, ""));
        call.resolve(out);
    }

    private static String take(Intent i) {
        if (i == null || !i.hasExtra("go")) return "";
        String go = i.getStringExtra("go");
        i.removeExtra("go");
        return go == null ? "" : go;
    }

    @PluginMethod
    public void launch(PluginCall call) {
        call.resolve(new JSObject().put("go", take(getActivity().getIntent())));
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String go = take(intent);
        if (!go.isEmpty()) notifyListeners("open", new JSObject().put("go", go), true);
    }
}
