set -x
P=com.bayitana.app
adb install -g app.apk
adb shell am start -n $P/.MainActivity; sleep 15
VAPID=$(node -p "require('./vapid.json').publicKey")
for i in $(seq 1 12); do
  adb shell am broadcast -n $P/.TestReceiver --es vapid "$VAPID"; sleep 20
  adb shell run-as $P cat shared_prefs/baypush.xml > push.xml || true; sed -E 's#(send|wp)/.{20}[^<]*#\1/…#' push.xml
  grep -q '"endpoint"' push.xml && break
done
adb logcat -d | grep -i "unifiedpush\|PushSvc\|PushTest\|EmbeddedDist\|AndroidRuntime" | tail -40 | cut -c1-300
grep -q '"endpoint"' push.xml || { echo "RESULT no endpoint"; exit 1; }
t(){ adb shell dumpsys notification --noredact | grep -c "$1"; }
node send.js open-app; sleep 15; echo "RESULT app open: $(t open-app)"
adb shell input keyevent HOME; sleep 2; adb shell am kill $P; sleep 3; echo "RESULT pid after kill: [$(adb shell pidof $P)]"
node send.js app-killed; sleep 20; echo "RESULT app killed: $(t app-killed)"
adb shell dumpsys notification --noredact | grep -A25 "app-killed\|pkg=$P" | grep -i "timeout\|importance\|android.text\|bigText" | head -12
adb shell am kill $P; adb shell dumpsys deviceidle force-idle; node send.js doze; sleep 20; echo "RESULT phone asleep: $(t doze)"
adb shell dumpsys deviceidle unforce
adb shell cmd statusbar expand-notifications; sleep 3; adb exec-out screencap -p > shot.png; adb shell cmd statusbar collapse
adb shell am force-stop $P; sleep 2; node send.js force-stopped; sleep 20; echo "RESULT force stopped: $(t force-stopped)"
adb shell am start -n $P/.MainActivity; sleep 20; echo "RESULT after reopening: $(t force-stopped)"
adb logcat -d | grep -i "PushSvc\|AndroidRuntime" | tail -20 | cut -c1-300
exit 0
