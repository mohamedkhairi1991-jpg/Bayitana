// بيتنا — منطق مشترك للتذكيرات والتقويم (يعمل في Deno وNode)
// التواريخ كلها أيام تقويمية (بدون ساعات) بتوقيت بغداد.

const MONTHS = ['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
const pad = n => String(n).padStart(2, '0');
export const fmtIQD = n => Math.round(+n || 0).toLocaleString('en-US') + ' د.ع';

// تاريخ اليوم في بغداد كـ {y,m,d} (m من 1 إلى 12)
export function baghdadToday(now = new Date()) {
  const t = new Date(now.getTime() + 3 * 3600 * 1000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
const parseYMD = s => { const [y, m, d] = String(s || '').split('-').map(Number); return y && m ? { y, m, d: d || 1 } : null; };
const key = (y, m) => y + '-' + pad(m);
const ymdStr = (y, m, d) => '' + y + pad(m) + pad(d);
// سقف المواد الغذائية: المسواق ينقص منه، فما بيه موعد دفع ولا تذكير (نفس قاعدة التطبيق)
const isEnv = o => o.kind !== 'yearly' && o.kind !== 'once' && (o.env === undefined ? /غذائي|مسواق|بقالة/.test(o.name || '') : !!o.env);
const isPaid = (o, k) => !!(o.paid && o.paid[k]);

// موعد الالتزام في شهر معيّن (نفس منطق التطبيق: إذا اليوم أكبر من أيام الشهر يصير آخر يوم)
function dueIn(y, m, day) { return { y, m, d: Math.min(+day || 1, lastDay(y, m)) }; }

/* ---------- التذكيرات اليومية ---------- */
// obs: [{id, data}] ، car: كائن السيارة ، today: {y,m,d}
// lateFrom: يوم آخر تصفير، وأي موعد قبله ما ينحسب متأخر
export function dueReminders(obs, car, today, lateFrom = '') {
  const T = dayNum(today.y, today.m, today.d), out = [];
  const say = (n, name, amt, kindTxt) => {
    const when = n === 0 ? 'اليوم' : n === 1 ? 'باچر' : n > 1 ? `بعد ${n} أيام` : `متأخر ${-n} يوم`;
    out.push({ n, late: n < 0, text: `${name}${amt ? ' · ' + fmtIQD(amt) : ''} — ${when}${kindTxt ? ' (' + kindTxt + ')' : ''}` });
  };
  for (const { data: o } of obs) {
    if (!o || !o.name || isEnv(o)) continue;
    if (o.kind === 'once') {
      const d = parseYMD(o.date); if (!d || isPaid(o, 'once')) continue;
      const n = dayNum(d.y, d.m, d.d) - T;
      if (n === 1 || n === 0 || (n < 0 && n >= -30)) say(n, o.name, o.amount);
    } else if (o.kind === 'yearly') {
      for (const y of [today.y, today.y + 1]) {
        const k = key(y, +o.month || 1); if (isPaid(o, k)) continue;
        const d = dueIn(y, +o.month || 1, o.day), n = dayNum(d.y, d.m, d.d) - T;
        if (n === 7 || n === 1 || n === 0 || (n < 0 && n >= -30)) { say(n, o.name, o.amount, 'سنوي'); break; }
      }
    } else { // شهري
      const start = parseYMD(o.start);
      // أشهر سابقة ما اندفعت: تندمج ويا هذا الشهر
      if (start) {
        const miss = []; let y = start.y, m = start.m;
        for (let i = 0; i < 24 && key(y, m) < key(today.y, today.m); i++) { const dd = Math.min(+o.day || 1, lastDay(y, m)); if (!isPaid(o, key(y, m)) && `${key(y, m)}-${String(dd).padStart(2, '0')}` >= lateFrom) miss.push(m); if (++m > 12) { m = 1; y++; } }
        if (miss.length) {
          const n = miss.length + (isPaid(o, key(today.y, today.m)) ? 0 : 1);
          out.push({ n: -40, late: true, text: `${o.name} ${n > 1 ? `صار ${n === 2 ? 'دبل' : n + ' أشهر'}: ` : ''}${fmtIQD(o.amount * n)}، ما اندفع ${miss.map(x => MONTHS[x - 1]).join(' و')}` });
          continue;
        }
      }
      const nm = today.m === 12 ? { y: today.y + 1, m: 1 } : { y: today.y, m: today.m + 1 };
      for (const { y, m } of [{ y: today.y, m: today.m }, nm]) {
        if (start && key(y, m) < key(start.y, start.m)) continue;
        if (isPaid(o, key(y, m))) continue;
        const d = dueIn(y, m, o.day), n = dayNum(d.y, d.m, d.d) - T;
        const inThisMonth = y === today.y && m === today.m;
        if (n === 1 || n === 0 || (n < 0 && inThisMonth)) { say(n, o.name, o.amount); break; }
      }
    }
  }
  for (const [f, name] of [['insurance', 'تجديد تأمين السيارة'], ['inspection', 'السنوية والتسجيل']]) {
    const d = car && parseYMD(car[f]); if (!d) continue;
    const n = dayNum(d.y, d.m, d.d) - T;
    if (n === 7 || n === 1 || n === 0) say(n, name, 0);
  }
  return out.sort((a, b) => a.n - b.n);
}

/* ---------- ملف التقويم (iCalendar) ---------- */
const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// طي الأسطر كل 75 بايت (UTF-8) حسب المواصفة
function fold(line) {
  const enc = new TextEncoder(); if (enc.encode(line).length <= 75) return line;
  const parts = []; let cur = '', len = 0;
  for (const ch of line) { const l = enc.encode(ch).length; if (len + l > (parts.length ? 74 : 75)) { parts.push(cur); cur = ''; len = 0; } cur += ch; len += l; }
  parts.push(cur); return parts.join('\r\n ');
}
const alarm = (trigger, text) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(text), 'TRIGGER;RELATED=START:' + trigger, 'END:VALARM'];
// الساعة ٩ صباحاً: يوم قبل = -PT15H ، نفس اليوم = PT9H ، أسبوع قبل = -P6DT15H
const nextDay = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d + 1)); return ymdStr(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
const byMonthDay = day => (+day || 1) <= 28 ? 'BYMONTHDAY=' + (+day || 1) : 'BYMONTHDAY=' + Array.from({ length: (+day) - 27 }, (_, i) => 28 + i).join(',') + ';BYSETPOS=-1';

export function buildICS(obs, car, opts = {}) {
  const now = opts.now || new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const today = baghdadToday(now);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bayitana//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:بيتنا', 'X-WR-TIMEZONE:Asia/Baghdad', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
  const ev = (uid, start, title, desc, extra, alarms) => {
    L.push('BEGIN:VEVENT', 'UID:' + uid + '@bayitana', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + ymdStr(start.y, start.m, start.d),
      'DTEND;VALUE=DATE:' + nextDay(start.y, start.m, start.d), 'SUMMARY:' + esc(title), 'DESCRIPTION:' + esc(desc), 'TRANSP:TRANSPARENT', ...extra);
    for (const a of alarms) L.push(...alarm(a, title));
    L.push('END:VEVENT');
  };
  for (const { id, data: o } of obs) {
    if (!o || !o.name || isEnv(o)) continue;
    const title = `${o.name} · ${fmtIQD(o.amount)}`;
    if (o.kind === 'once') {
      const d = parseYMD(o.date); if (!d || isPaid(o, 'once')) continue;
      ev(id, d, title, 'التزام لمرة واحدة — بيتنا', [], ['-PT15H', 'PT9H']);
    } else if (o.kind === 'yearly') {
      const mo = +o.month || 1, st = parseYMD(o.start) || { y: today.y - 1 };
      const y0 = Math.min(st.y, today.y - 1), first = dueIn(y0, mo, o.day);
      const ex = Object.keys(o.paid || {}).filter(k => o.paid[k] && /^\d{4}-\d{2}$/.test(k)).map(k => { const [y, m] = k.split('-').map(Number); const d = dueIn(y, m, o.day); return ymdStr(d.y, d.m, d.d); });
      ev(id, first, title, `التزام سنوي (${MONTHS[mo - 1]}) — بيتنا`, ['RRULE:FREQ=YEARLY;BYMONTH=' + mo + ';' + byMonthDay(o.day), ...(ex.length ? ['EXDATE;VALUE=DATE:' + ex.join(',')] : [])], ['-P6DT15H', '-PT15H', 'PT9H']);
    } else {
      const st = parseYMD(o.start) || today, first = dueIn(st.y, st.m, o.day);
      const ex = Object.keys(o.paid || {}).filter(k => o.paid[k] && /^\d{4}-\d{2}$/.test(k)).map(k => { const [y, m] = k.split('-').map(Number); const d = dueIn(y, m, o.day); return ymdStr(d.y, d.m, d.d); });
      ev(id, first, title, 'التزام شهري — بيتنا', ['RRULE:FREQ=MONTHLY;' + byMonthDay(o.day), ...(ex.length ? ['EXDATE;VALUE=DATE:' + ex.join(',')] : [])], ['-PT15H', 'PT9H']);
    }
  }
  for (const [f, name] of [['insurance', 'تجديد تأمين السيارة'], ['inspection', 'السنوية والتسجيل']]) {
    const d = car && parseYMD(car[f]); if (!d) continue;
    ev('car-' + f + '-' + car[f], d, name, 'السيارة — بيتنا', [], ['-P6DT15H', '-PT15H', 'PT9H']);
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

/* ---------- مهلة الإصلاحات وحاجيات البيت والسيارة ---------- */
// تذكير بنص المهلة، قبلها بيوم، بيومها، وبعدها كل يوم لحد ما تخلص (نفس منطق التطبيق)
export function dueTasks(items, today) {
  const T = dayNum(today.y, today.m, today.d), out = [];
  for (const i of items) {
    if (!i || i.done || !['h-home', 'h-repairs', 'h-car'].includes(i.sec)) continue;
    const d = parseYMD(i.due); if (!d) continue;
    const f = parseYMD(i.dueFrom) || d, D = dayNum(d.y, d.m, d.d), len = D - dayNum(f.y, f.m, f.d), n = D - T;
    if (n > 1 && !(len >= 3 && n === Math.ceil(len / 2))) continue;
    out.push({ n, late: n < 0, text: `🔧 ${i.title}: ${n < 0 ? `متأخر ${-n} يوم` : n === 0 ? 'موعدها اليوم' : n === 1 ? 'باقي يوم' : `باقي ${n} أيام`}` });
  }
  return out.sort((a, b) => a.n - b.n);
}

/* ---------- بداية الشهر المالي ---------- */
// إذا اليوم هو أول يوم بالشهر المالي أو بعده بيوم أو يومين يرجع مفتاح الشهر، وإلا فارغ (نفس قاعدة التطبيق)
export function cycleStarting(payday, today) {
  const p = +payday || 28;
  for (let i = 0; i < 3; i++) {
    const t = new Date(Date.UTC(today.y, today.m - 1, today.d - i)), y = t.getUTCFullYear(), m = t.getUTCMonth() + 1;
    if (t.getUTCDate() !== Math.min(p, lastDay(y, m))) continue;
    return p > 15 ? (m === 12 ? key(y + 1, 1) : key(y, m + 1)) : key(y, m);
  }
  return '';
}
