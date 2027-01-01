package com.bayitana.app;
import android.content.*;
import org.unifiedpush.android.connector.UnifiedPush;
public class TestReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        UnifiedPush.saveDistributor(c, c.getPackageName());
        UnifiedPush.register(c, "default", "test", i.getStringExtra("vapid"));
        android.util.Log.i("PushTest", "registered with " + UnifiedPush.getDistributors(c));
    }
}
