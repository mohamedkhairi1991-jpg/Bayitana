// بيتنا — مهمة خلفية بتطبيق الأندرويد: كل ربع ساعة تقريباً (إذا أكو نت)
// تسأل الخادم عن اللي أضافه الطرف الثاني (طلبات، دفع، مهام) وتطلّع إشعار.
addEventListener('config', (resolve, reject, args) => {
  try { CapacitorKV.set('cfg', JSON.stringify(args || {})); resolve(); } catch (e) { reject(e); }
});

addEventListener('checkIn', async (resolve, reject) => {
  try {
    const raw = CapacitorKV.get('cfg');
    const c = JSON.parse((raw && raw.value) || '{}');
    if (!c.url || !c.token || !c.uid) { resolve(); return; }
    const s = CapacitorKV.get('since');
    const since = (s && s.value) || new Date(Date.now() - 15 * 60000).toISOString();
    const res = await fetch(c.url + '/functions/v1/feed?t=' + c.token + '&uid=' + c.uid + '&since=' + encodeURIComponent(since));
    const j = await res.json();
    if (j && j.now) CapacitorKV.set('since', j.now);
    const ev = (j && j.events) || [];
    if (ev.length) {
      CapacitorNotifications.schedule([{
        id: 300000 + (Math.floor(Date.now() / 1000) % 100000),
        title: 'بيتنا',
        body: ev.length === 1 ? ev[0] : ev.length + ' تحديثات جديدة: ' + ev[0],
        largeBody: ev.join('\n'),
        smallIcon: 'ic_stat_notify',
        autoCancel: true
      }]);
    }
    resolve();
  } catch (e) { reject(e); }
});
