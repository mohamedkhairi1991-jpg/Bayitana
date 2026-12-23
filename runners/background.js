// بيتنا — مهمة خلفية بتطبيق الأندرويد: كل ربع ساعة تقريباً (إذا أكو نت)
// تسأل الخادم عن اللي أضافه الطرف الثاني (قائمة المسواق، دفع، مهام) وتطلّع إشعار.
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
      const n = {
        id: 300000 + (Math.floor(Date.now() / 1000) % 100000),
        title: 'بيتنا',
        body: ev.join(' | '),
        largeBody: ev.join('\n'),
        smallIcon: 'ic_stat_notify',
        autoCancel: true
      };
      if (j.open === 'shop') n.actionTypeId = 'SHOP'; // الضغط يفتح قائمة المسواق
      else if (j.open === 'bought') n.actionTypeId = 'BOUGHT'; // الضغط يفتح "انشترى" عند الزوجة
      CapacitorNotifications.schedule([n]);
    }
    resolve();
  } catch (e) { reject(e); }
});
