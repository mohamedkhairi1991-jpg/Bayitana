/* بيتنا — يحفظ ملفات التطبيق على الجهاز حتى يفتح بدون إنترنت.
 * عند تعديل أي ملف من ملفات التطبيق: غيّر رقم VERSION حتى يحدّث الجهاز نسخته. */
const V = '35'; // نفس الرقم المكتوب بعد ?v= في index.html
const VERSION = 'bayitana-v' + V;
const FONT_CACHE = 'bayitana-fonts';
const SHELL = ['./', 'index.html', 'app.js?v=' + V, 'art.js?v=' + V, 'theme.css?v=' + V, 'store.js?v=' + V, 'config.js?v=' + V, 'vendor/supabase.js?v=' + V, 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // الخطوط: من الذاكرة أولاً ثم تحديث في الخلفية
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  // طلبات Supabase وغيرها تذهب للشبكة مباشرة
  if (url.origin !== self.location.origin) return;

  // فتح الصفحة: الشبكة أولاً (للتحديثات) ثم النسخة المحفوظة
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return r; })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }

  // باقي الملفات: من الذاكرة فوراً، مع تحديث في الخلفية
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req); // مطابقة تامة مع ?v= حتى لا يُخدم ملف قديم
    const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});

/* ---------- الإشعارات ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'بيتنا', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, dir: 'rtl', lang: 'ar',
    icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const url = (e.notification.data && e.notification.data.url) || './';
    for (const w of ws) if ('focus' in w) { const m = url.match(/#(shop|bought|budget)$/); if (m) w.postMessage({ go: m[1] }); return w.focus(); }
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});
