// بيتنا — الإشعارات
// ١) التذكير اليومي: يستدعيه pg_cron كل يوم الساعة ٩ صباحاً بتوقيت بغداد مع الترويسة x-cron-secret
// ٢) إشعار الطرف الآخر: يستدعيه التطبيق بجلسة المستخدم {events:["زينب دفعت ..."]}
// ٣) تجربة: {test:true, delay:20} يرسل إشعاراً تجريبياً لأجهزة المستخدم نفسه
// ٤) {members:true} منو من أهل البيت جهازه يستلم الإشعارات
// push_subs.kind: web = متصفح، native = تطبيق الأندرويد (عنده تذكيرات على الجهاز، فاليومي إله احتياط بس)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { dueReminders, dueTasks, baghdadToday, cycleStarting } from "./logic.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

let cfg: Record<string, string> | null = null;
async function config() {
  if (cfg) return cfg;
  const { data } = await sb.from("app_config").select("key,value");
  cfg = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
  webpush.setVapidDetails("mailto:bayitana@users.noreply.github.com", cfg.vapid_public, cfg.vapid_private);
  return cfg;
}

async function sendTo(subs: any[], payload: object) {
  let sent = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 24 * 3, urgency: "high" });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
      else console.error("push failed", e?.statusCode, e?.body);
    }
  }
  return sent;
}

async function daily(force = false) {
  const t = baghdadToday();
  const day = `${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`;
  const { data: hs } = await sb.from("households").select("id");
  const report: any[] = [];
  for (const h of hs || []) {
    const { data: subs } = await sb.from("push_subs").select("*").eq("household_id", h.id);
    if (!subs?.length) continue;
    if (!force) { const { data: done } = await sb.from("notif_log").select("day").eq("household_id", h.id).eq("day", day).maybeSingle(); if (done) continue; }
    const { data: rows } = await sb.from("records").select("col,id,data").eq("household_id", h.id).eq("deleted", false).in("col", ["ob", "settings", "profiles", "items", "cycles"]);
    const obs = (rows || []).filter((r) => r.col === "ob");
    const car = (rows || []).find((r) => r.col === "settings" && r.id === "car")?.data || {};
    const roleOf = (uid: string) => (rows || []).find((r) => r.col === "profiles" && r.id === uid)?.data?.role || "";
    const bills = dueReminders(obs, car, t, (rows || []).find((r) => r.col === "settings" && r.id === "main")?.data?.lateFrom || "");
    // المسواق بالانتظار: للزوج بس (أو لمن ما حدد دوره)
    const { data: reqs } = await sb.from("records").select("data").eq("household_id", h.id).eq("col", "req").eq("deleted", false);
    const open = (reqs || []).map((r) => r.data || {}).filter((d) => !d.done && !d.archived);
    const main = (rows || []).find((r) => r.col === "settings" && r.id === "main")?.data || {}, sr = main.shopRem || {};
    const dow = new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay(), shopDay = !sr.off && (!Array.isArray(sr.days) || sr.days.includes(dow));
    const shopLine = shopDay && open.length ? { n: -999, late: false, text: `🛒 أكو ${open.length} ${open.length === 1 ? "غرض" : "أغراض"} بالمسواق بالانتظار: ${open.slice(0, 5).map((d) => d.title).join("، ")}${open.length > 5 ? "…" : ""}` } : null;
    // للزوج: مهلة الإصلاحات، ويوم الراتب (٢٨) حتى تتحدد ميزانية الشهر الجديد
    const hus = [...dueTasks((rows || []).filter((r) => r.col === "items").map((r) => r.data), t)];
    const cyc = cycleStarting(main.payday, t);
    if (cyc > "2026-12" && !(rows || []).some((r) => r.col === "cycles" && r.id === cyc)) hus.unshift({ n: -1000, late: false, text: "💰 نزل الراتب؟ يلا نحدد مصاريف الشهر الجديد" });
    const byUser = new Map<string, any[]>();
    for (const sub of subs) { const k = sub.user_id || ""; if (!byUser.has(k)) byUser.set(k, []); byUser.get(k)!.push(sub); }
    let sent = 0, count = 0;
    for (const [uid, us] of byUser) for (const kind of ["web", "native"]) {
      const to = us.filter((x) => (x.kind || "web") === kind);
      if (!to.length) continue;
      const items = roleOf(uid) !== "wife" ? [...(shopLine && kind === "web" ? [shopLine] : []), ...hus, ...bills] : bills;
      if (!items.length) continue;
      count = Math.max(count, items.length);
      const late = items.filter((i) => i.late).length;
      const title = late ? `بيتنا · ${items.length} تذكير (${late} متأخر)` : `بيتنا · ${items.length === 1 ? "تذكير" : items.length + " تذكيرات"}`;
      sent += await sendTo(to, { title, body: items.map((i) => "• " + i.text).join("\n"), tag: "daily-" + day, url: "./", daily: true });
    }
    if (!count) { report.push({ h: h.id, items: 0 }); continue; }
    if (sent) await sb.from("notif_log").upsert({ household_id: h.id, day });
    report.push({ h: h.id, items: count, sent });
  }
  return report;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const c = await config();
    const body = await req.json().catch(() => ({}));
    if (req.headers.get("x-cron-secret")) {
      if (req.headers.get("x-cron-secret") !== c.cron_secret) return json({ error: "forbidden" }, 403);
      return json({ ok: true, report: await daily(!!body.force) });
    }
    // طلب من التطبيق: نتحقق من المستخدم
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user) return json({ error: "not signed in" }, 401);
    const { data: m } = await sb.from("members").select("household_id,name").eq("user_id", u.user.id).maybeSingle();
    if (!m) return json({ error: "no household" }, 403);
    if (body.test) {
      const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", u.user.id);
      const send = () => sendTo(subs || [], { title: "بيتنا", body: "الإشعارات تشتغل ✓", tag: "test", url: "./" });
      const delay = Math.min(60, Math.max(0, Number(body.delay) || 0));
      if (!delay || !subs?.length) return json({ ok: true, sent: await send() });
      // @ts-ignore متوفر على خوادم Supabase
      EdgeRuntime.waitUntil(new Promise((r) => setTimeout(r, delay * 1000)).then(send));
      return json({ ok: true, sent: subs.length });
    }
    if (body.members) {
      const { data: mem } = await sb.from("members").select("user_id,name").eq("household_id", m.household_id);
      const { data: subs } = await sb.from("push_subs").select("user_id").eq("household_id", m.household_id);
      return json({ ok: true, members: (mem || []).map((x) => ({ id: x.user_id, name: x.name, on: (subs || []).some((s) => s.user_id === x.user_id) })) });
    }
    const events = (Array.isArray(body.events) ? body.events : []).map((e: unknown) => String(e).slice(0, 160)).slice(0, 20);
    if (!events.length) return json({ ok: true, sent: 0 });
    const { data: subs } = await sb.from("push_subs").select("*").eq("household_id", m.household_id).neq("user_id", u.user.id);
    const sent = await sendTo(subs || [], { title: "بيتنا", body: events.join("\n"), tag: events.every((e: string) => /^(🛒|👋)/u.test(e)) ? "list" : "partner-" + Date.now(), url: events.some((e: string) => /^(🛒|👋)/u.test(e)) ? "./#shop" : events.some((e: string) => /^🛍️/u.test(e)) ? "./#bought" : events.some((e: string) => /^⚠️/u.test(e)) ? "./#budget" : "./" });
    return json({ ok: true, sent });
  } catch (e: any) {
    console.error(e);
    return json({ error: String(e?.message || e) }, 500);
  }
});
