package com.bayitana.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;
import org.unifiedpush.android.connector.FailedReason;
import org.unifiedpush.android.connector.PushService;
import org.unifiedpush.android.connector.data.PublicKeySet;
import org.unifiedpush.android.connector.data.PushEndpoint;
import org.unifiedpush.android.connector.data.PushMessage;

/**
 * إشعارات فورية: الخادم يدزها عن طريق خدمات غوغل الموجودة بالموبايل، فتوصل حتى لو التطبيق مسدود.
 * (بروتوكول Web Push نفسه المستخدم بالمتصفح، بدون مشروع Firebase)
 */
public class PushSvc extends PushService {

    static final String PREFS = "baypush";
    static final String CHANNEL = "home";
    static final long DAY = 24L * 60 * 60 * 1000;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @Override
    public void onNewEndpoint(PushEndpoint endpoint, String instance) {
        PublicKeySet keys = endpoint.getPubKeySet();
        if (keys == null) return;
        prefs(this).edit().putString("endpoint", endpoint.getUrl()).putString("p256dh", keys.getPubKey()).putString("auth", keys.getAuth()).remove("error").apply();
    }

    @Override
    public void onRegistrationFailed(FailedReason reason, String instance) {
        prefs(this).edit().putString("error", reason.name()).apply();
    }

    @Override
    public void onUnregistered(String instance) {
        prefs(this).edit().clear().apply();
    }

    @Override
    public void onMessage(PushMessage message, String instance) {
        if (!message.getDecrypted()) return;
        try {
            show(this, new JSONObject(new String(message.getContent(), "UTF-8")));
        } catch (Exception e) {
            android.util.Log.w("PushSvc", "bad message", e);
        }
    }

    static void show(Context c, JSONObject d) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        // التذكير اليومي: إذا الموبايل طلّعه وحده قبل شوية، ما نكرره
        if (d.optBoolean("daily")) {
            for (StatusBarNotification n : nm.getActiveNotifications()) {
                if (n.getTag() == null && System.currentTimeMillis() - n.getPostTime() < 20 * 60 * 1000) return;
            }
        }
        NotificationChannel ch = new NotificationChannel(CHANNEL, "بيتنا", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("تذكيرات البيت");
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);

        String tag = d.optString("tag", "push"), url = d.optString("url", ""), body = d.optString("body", "");
        int hash = url.indexOf('#');
        Intent open = new Intent(c, MainActivity.class).setAction("com.bayitana.app.OPEN").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("go", hash >= 0 ? url.substring(hash + 1) : "");
        PendingIntent pi = PendingIntent.getActivity(c, tag.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(d.optString("title", "بيتنا"))
            .setContentText(body.replace("\n", " | "))
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setTimeoutAfter(DAY) // يبقى يوم واحد ويختفي وحده
            .setContentIntent(pi);
        try {
            nm.notify(tag, 1, b.build());
        } catch (SecurityException e) {
            android.util.Log.w("PushSvc", "notifications not allowed");
        }
    }
}
