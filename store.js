/* بيتنا — التخزين المحلي والمزامنة
 * كل البيانات تُحفظ على الجهاز (IndexedDB) فيعمل التطبيق بدون إنترنت.
 * كل تعديل يدخل "صندوق الإرسال"، وعند توفر الاتصال يُرفع إلى Supabase ثم تُسحب تعديلات الطرف الآخر.
 * عند التعارض يفوز التعديل الأحدث (حسب وقت التعديل على الجهاز).
 */
(function () {
  const CFG = window.BAYITANA_CONFIG;
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'bayitana-auth' }
  });

  /* ---------- IndexedDB (مفتاح/قيمة) ---------- */
  let dbp = null;
  const openDB = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('bayitana', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const kvGet = async k => { const d = await openDB(); return new Promise((res, rej) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); };
  const kvSet = async (obj) => { const d = await openDB(); return new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'); const s = t.objectStore('kv'); for (const k in obj) s.put(obj[k], k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); };
  const kvClear = async () => { const d = await openDB(); return new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').clear(); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); };

  /* ---------- الحالة ---------- */
  const K = (col, id) => col + '\u0001' + id;
  let recs = new Map();     // كل السجلات
  let outbox = new Map();   // تعديلات لم تُرفع بعد
  let meta = {};            // uid, email, household, cursor, names, lastSync
  const listeners = new Map(); // col -> Set(fn)
  const statusFns = new Set();
  let status = { state: 'idle', pending: 0, lastSync: null, error: null };

  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const isPlain = v => v && typeof v === 'object' && !Array.isArray(v);
  function deepMerge(base, patch) {
    const out = { ...(base || {}) };
    for (const k in patch) {
      const v = patch[k];
      if (v === null || v === undefined) delete out[k];
      else if (isPlain(v)) out[k] = deepMerge(isPlain(out[k]) ? out[k] : {}, v);
      else out[k] = v;
    }
    return out;
  }
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

  /* ---------- الحفظ على الجهاز ---------- */
  let persistTimer = null;
  function persistSoon() { clearTimeout(persistTimer); persistTimer = setTimeout(persistNow, 150); }
  async function persistNow() {
    clearTimeout(persistTimer);
    try { await kvSet({ recs: [...recs.values()], outbox: [...outbox.values()], meta }); } catch (e) { console.warn('persist', e); }
  }
  addEventListener('pagehide', persistNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persistNow(); });

  /* ---------- الإشعار بالتغييرات ---------- */
  const dirtyCols = new Set(); let notifyQueued = false;
  function dirty(col) {
    dirtyCols.add(col);
    if (notifyQueued) return; notifyQueued = true;
    setTimeout(() => { notifyQueued = false; const cols = [...dirtyCols]; dirtyCols.clear(); for (const c of cols) for (const fn of (listeners.get(c) || [])) fn(); }, 0);
  }
  function listen(col, fn) { if (!listeners.has(col)) listeners.set(col, new Set()); listeners.get(col).add(fn); setTimeout(fn, 0); return () => listeners.get(col).delete(fn); }
  function setStatus(state) {
    status = { ...status, state, pending: outbox.size, lastSync: meta.lastSync || null };
    for (const fn of statusFns) try { fn(status); } catch (e) { }
  }

  /* ---------- الكتابة المحلية ---------- */
  function put(col, id, data, deleted = false) {
    const k = K(col, id), prev = recs.get(k);
    let ts = Date.now(); if (prev && prev.client_ts >= ts) ts = prev.client_ts + 1;
    const r = { col, id, data: deleted ? {} : clone(data), deleted, client_ts: ts };
    recs.set(k, r); outbox.set(k, r);
    dirty(col); persistSoon(); setStatus(navigator.onLine ? 'pending' : 'offline'); scheduleSync(1200);
  }
  const getData = (col, id) => { const r = recs.get(K(col, id)); return r && !r.deleted ? r.data : null; };

  function docRef(col, id) {
    return {
      id,
      async set(body) { const b = { ...body }; delete b.id; put(col, id, b); },
      async update(patch) { put(col, id, deepMerge(getData(col, id) || {}, patch)); },
      async delete() { put(col, id, null, true); },
      onSnapshot(cb) {
        return listen(col, () => { const d = getData(col, id); cb({ exists: !!d, data: () => clone(d) || {}, metadata: { fromCache: false } }); });
      }
    };
  }
  const db = {
    collection(col) {
      return {
        async add(body) { const id = uuid(); const b = { ...body }; delete b.id; put(col, id, b); return { id }; },
        doc(id) { return docRef(col, id); },
        onSnapshot(cb) {
          return listen(col, () => {
            const docs = []; for (const r of recs.values()) if (r.col === col && !r.deleted) docs.push({ id: r.id, data: () => clone(r.data) });
            cb({ docs, metadata: { fromCache: false } });
          });
        }
      };
    },
    doc(path) { const [col, id] = path.split('/'); return docRef(col, id); }
  };

  const user = {
    async id() { return meta.uid || null; },
    async can() { return true; },
    async profiles(ids) { const o = {}; for (const i of ids) o[i] = { name: (meta.names || {})[i] || '' }; return o; }
  };

  /* ---------- المزامنة ---------- */
  let syncing = false, again = false, syncTimer = null, channel = null, lastMembers = 0;
  function scheduleSync(ms = 1000) { clearTimeout(syncTimer); syncTimer = setTimeout(sync, ms); }
  const isAuthErr = e => e && (e.status === 401 || /JWT|jwt|not signed in|Auth/i.test(e.message || ''));

  function applyRemote(row, changed) {
    const k = K(row.col, row.id);
    if (outbox.has(k)) return; // تعديل محلي أحدث بانتظار الرفع
    const loc = recs.get(k), ts = +row.client_ts || 0;
    if (!loc || ts > loc.client_ts || (ts === loc.client_ts && JSON.stringify(loc.data) !== JSON.stringify(row.data || {}))) {
      recs.set(k, { col: row.col, id: row.id, data: row.data || {}, deleted: !!row.deleted, client_ts: ts });
      changed.add(row.col);
    }
  }

  async function sync() {
    if (!meta.household) return;
    if (syncing) { again = true; return; }
    if (!navigator.onLine) { setStatus('offline'); return; }
    syncing = true; setStatus('syncing');
    const changed = new Set();
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setStatus('auth'); return; }
      const hh = meta.household.id;

      // ١) رفع التعديلات المحلية
      const batch = [...outbox.values()];
      for (let i = 0; i < batch.length; i += 200) {
        const part = batch.slice(i, i + 200);
        const { data: res, error } = await sb.rpc('push_records', { p_household: hh, p_items: part.map(r => ({ col: r.col, id: r.id, data: r.data, deleted: r.deleted, client_ts: r.client_ts })) });
        if (error) throw error;
        for (const r of part) { const k = K(r.col, r.id), cur = outbox.get(k); if (cur && cur.client_ts === r.client_ts) outbox.delete(k); }
        // إن كان عند الطرف الآخر نسخة أحدث، نأخذها
        if (Array.isArray(res)) res.forEach(row => applyRemote(row, changed));
        else if (typeof res === 'number' && res < part.length) {
          const ids = [...new Set(part.map(r => r.id))];
          const { data: rows, error: e2 } = await sb.from('records').select('col,id,data,deleted,client_ts').eq('household_id', hh).in('id', ids);
          if (e2) throw e2;
          for (const row of rows) { const mine = part.find(r => r.col === row.col && r.id === row.id); if (mine && (+row.client_ts || 0) > mine.client_ts) applyRemote(row, changed); }
        }
      }

      // إشعارات للطرف الآخر (دفع، تسوق، مهام) بعد رفع التعديلات
      if (meta.events && meta.events.length) {
        const ev = meta.events.slice(0, 20);
        const { error: ne } = await sb.functions.invoke('notify', { body: { events: ev.map(x => x.t) } });
        if (!ne) meta.events = meta.events.slice(ev.length);
      }

      // ٢) سحب تعديلات الطرف الآخر
      const since = meta.cursor ? new Date(Date.parse(meta.cursor) - 120000).toISOString() : '1970-01-01T00:00:00Z';
      let maxT = meta.cursor ? Date.parse(meta.cursor) : 0;
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('records').select('col,id,data,deleted,client_ts,updated_at')
          .eq('household_id', hh).gt('updated_at', since).order('updated_at', { ascending: true }).range(from, from + 999);
        if (error) throw error;
        for (const row of data) { const t = Date.parse(row.updated_at); if (t > maxT) maxT = t; applyRemote(row, changed); }
        if (data.length < 1000) break;
      }
      if (maxT) meta.cursor = new Date(maxT).toISOString();

      // ٣) أسماء أفراد البيت
      if (Date.now() - lastMembers > 300000) {
        const { data: mem } = await sb.from('members').select('user_id,name').eq('household_id', hh);
        if (mem) { meta.names = {}; for (const m of mem) meta.names[m.user_id] = m.name || ''; meta.members = mem.length; lastMembers = Date.now(); }
        const { data: hrow } = await sb.from('households').select('id,code,name,cal_token').eq('id', hh).maybeSingle();
        if (hrow) meta.household = { id: hrow.id, code: hrow.code, name: hrow.name, cal_token: hrow.cal_token };
      }

      meta.lastSync = Date.now(); status.error = null;
      changed.forEach(dirty); await persistNow();
      ensureRealtime();
      setStatus(outbox.size ? 'pending' : 'ok');
    } catch (e) {
      console.warn('sync', e); status.error = e.message || String(e);
      changed.forEach(dirty); persistSoon();
      setStatus(isAuthErr(e) ? 'auth' : navigator.onLine ? 'error' : 'offline');
    } finally {
      syncing = false;
      if (again) { again = false; scheduleSync(300); }
    }
  }

  function ensureRealtime() {
    if (channel || !meta.household) return;
    try {
      channel = sb.channel('records-' + meta.household.id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'records', filter: 'household_id=eq.' + meta.household.id }, () => scheduleSync(400))
        .subscribe();
    } catch (e) { channel = null; }
  }

  addEventListener('online', () => scheduleSync(300));
  addEventListener('offline', () => setStatus('offline'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(300); });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 30000);

  /* ---------- الحساب والبيت ---------- */
  const errMsg = e => {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login credentials/i.test(m)) return 'البريد أو كلمة المرور غير صحيحة.';
    if (/Email not confirmed/i.test(m)) return 'لم يتم تأكيد البريد بعد. افتح الرسالة التي وصلتك واضغط رابط التأكيد ثم ادخل.';
    if (/already registered|already exists/i.test(m)) return 'هذا البريد مسجّل مسبقاً. استخدم "دخول".';
    if (/Password should be at least/i.test(m)) return 'كلمة المرور قصيرة، استخدم ٦ أحرف على الأقل.';
    if (/invalid code/i.test(m)) return 'رمز الدعوة غير صحيح.';
    if (/already in another household/i.test(m)) return 'هذا الحساب منضم لبيت آخر.';
    if (/not authorized|sending confirmation|sending.*email/i.test(m)) return 'تعذّر إرسال رسالة التأكيد إلى هذا البريد من الخادم. (' + m + ')';
    if (/invalid format|validate email/i.test(m)) return 'صيغة البريد الإلكتروني غير صحيحة.';
    if (/rate limit/i.test(m)) return 'محاولات كثيرة، انتظر قليلاً ثم حاول.';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'لا يوجد اتصال بالإنترنت. الدخول أول مرة يحتاج إنترنت.';
    return m;
  };

  async function loadHousehold(uid) {
    const { data, error } = await sb.from('members').select('household_id,name,households(id,code,name,cal_token)').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    return data && data.households ? { ...data.households, myName: data.name } : null;
  }

  async function adoptUser(u) {
    if (meta.uid && meta.uid !== u.id) await wipeLocal();
    meta.uid = u.id; meta.email = u.email;
  }

  async function wipeLocal() {
    recs = new Map(); outbox = new Map(); meta = {}; lastMembers = 0;
    if (channel) { try { sb.removeChannel(channel); } catch (e) { } channel = null; }
    try { await kvClear(); } catch (e) { }
  }

  const Store = {
    db, user, sb,
    get meta() { return meta; },
    get status() { return status; },
    onStatus(fn) { statusFns.add(fn); fn(status); return () => statusFns.delete(fn); },
    syncNow() { return sync(); },

    // يرجع: 'auth' | 'household' | 'ready'
    async init() {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
      try {
        const [r, o, m] = await Promise.all([kvGet('recs'), kvGet('outbox'), kvGet('meta')]);
        recs = new Map((r || []).map(x => [K(x.col, x.id), x]));
        outbox = new Map((o || []).map(x => [K(x.col, x.id), x]));
        meta = m || {};
      } catch (e) { console.warn('load', e); }

      // إن كان البيت محفوظاً على الجهاز نفتح فوراً حتى بدون إنترنت
      if (meta.uid && meta.household) { setStatus(navigator.onLine ? 'syncing' : 'offline'); scheduleSync(200); return 'ready'; }

      let session = null;
      try { session = (await sb.auth.getSession()).data.session; } catch (e) { }
      if (!session) return 'auth';
      await adoptUser(session.user);
      try {
        const h = await loadHousehold(session.user.id);
        if (h) { meta.household = { id: h.id, code: h.code, name: h.name, cal_token: h.cal_token }; meta.myName = h.myName; await persistNow(); scheduleSync(100); return 'ready'; }
      } catch (e) { console.warn(e); }
      await persistNow();
      return 'household';
    },

    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(errMsg(error));
      await adoptUser(data.user);
      const h = await loadHousehold(data.user.id).catch(() => null);
      if (h) { meta.household = { id: h.id, code: h.code, name: h.name, cal_token: h.cal_token }; meta.myName = h.myName; await persistNow(); scheduleSync(100); return 'ready'; }
      await persistNow(); return 'household';
    },

    async signUp(email, password) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) throw new Error(errMsg(error));
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('هذا البريد مسجّل مسبقاً. استخدم "دخول".');
      if (!data.session) return 'confirm';
      await adoptUser(data.user); await persistNow();
      return 'household';
    },

    async createHousehold(myName) {
      const { data, error } = await sb.rpc('create_household', { p_member_name: myName });
      if (error) throw new Error(errMsg(error));
      meta.household = { id: data.id, code: data.code, name: data.name, cal_token: data.cal_token }; meta.myName = myName;
      lastMembers = 0; await persistNow(); scheduleSync(100); return 'ready';
    },

    async joinHousehold(code, myName) {
      const { data, error } = await sb.rpc('join_household', { p_code: code, p_member_name: myName });
      if (error) throw new Error(errMsg(error));
      meta.household = { id: data.id, code: data.code, name: data.name, cal_token: data.cal_token }; meta.myName = myName;
      lastMembers = 0; await persistNow(); scheduleSync(100); return 'ready';
    },

    async signOut() {
      try { if (meta.nativeEp) await sb.from('push_subs').delete().eq('endpoint', meta.nativeEp); } catch (e) { }
      try { await sb.auth.signOut(); } catch (e) { }
      await wipeLocal();
    },

    // إشعار للطرف الآخر يُرسل مع المزامنة القادمة (حتى لو التعديل صار بدون نت)
    notifyPartner(text) {
      if (!text || !meta.household) return;
      meta.events = (meta.events || []).filter(x => Date.now() - x.at < 2 * 864e5);
      meta.events.push({ t: String(text).slice(0, 160), at: Date.now() });
      persistSoon(); scheduleSync(1500);
    },

    calendarUrl() {
      const t = meta.household && meta.household.cal_token;
      return t ? CFG.supabaseUrl + '/functions/v1/calendar?t=' + t : null;
    },

    async pushState() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
      if (Notification.permission === 'denied') return 'denied';
      try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); return sub && meta.push ? 'on' : 'off'; } catch (e) { return 'off'; }
    },

    async enablePush() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error('unsupported');
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error('denied');
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const b = atob(CFG.vapidPublic.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - CFG.vapidPublic.length % 4) % 4));
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(b, c => c.charCodeAt(0)) });
      }
      const j = sub.toJSON();
      const { error } = await sb.from('push_subs').upsert({ endpoint: j.endpoint, household_id: meta.household.id, user_id: meta.uid, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
      if (error) throw new Error(errMsg(error));
      meta.push = true; await persistNow();
    },

    async disablePush() {
      try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); } } catch (e) { }
      meta.push = false; await persistNow();
    },

    // موبايل الأندرويد: عنوان الإشعارات الفورية ينحفظ عند الخادم
    async saveNativePush(j) {
      if (!meta.household) return;
      if (meta.nativeEp && meta.nativeEp !== j.endpoint) await sb.from('push_subs').delete().eq('endpoint', meta.nativeEp);
      const { error } = await sb.from('push_subs').upsert({ endpoint: j.endpoint, household_id: meta.household.id, user_id: meta.uid, p256dh: j.p256dh, auth: j.auth, kind: 'native' }, { onConflict: 'endpoint' });
      if (error) throw new Error(errMsg(error));
      meta.nativeEp = j.endpoint; await persistNow();
    },

    // منو من أهل البيت جهازه يستلم الإشعارات
    async pushMembers() {
      const { data, error } = await sb.functions.invoke('notify', { body: { members: true } });
      if (error) throw new Error(errMsg(error));
      return (data && data.members) || [];
    },

    async testPush(delay = 0) {
      const { data, error } = await sb.functions.invoke('notify', { body: { test: true, delay } });
      if (error) throw new Error(errMsg(error));
      return data && data.sent;
    },

    errMsg
  };
  window.Store = Store;
})();
