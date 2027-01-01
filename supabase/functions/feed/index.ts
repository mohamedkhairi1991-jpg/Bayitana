// بيتنا — تحديثات الطرف الثاني لتطبيق الأندرويد (تسألها المهمة الخلفية كل ربع ساعة)
// GET /functions/v1/feed?t=<cal_token>&uid=<user id>&since=<ISO>
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const fmt = (n: unknown) => Math.round(+(n as number) || 0).toLocaleString("en-US") + " د.ع";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const t = u.searchParams.get("t") || "", uid = u.searchParams.get("uid") || "";
  if (!/^[0-9a-f]{20,64}$/.test(t) || !/^[0-9a-f-]{36}$/.test(uid)) return json({ error: "bad request" }, 400);
  const { data: h } = await sb.from("households").select("id").eq("cal_token", t).maybeSingle();
  if (!h) return json({ error: "not found" }, 404);
  const now = new Date();
  // إذا الموبايل مسجّل بالإشعارات الفورية فالخادم يدزها مباشرة، وما نكررها هنا
  const { count: inst } = await sb.from("push_subs").select("endpoint", { count: "exact", head: true }).eq("household_id", h.id).eq("user_id", uid).eq("kind", "native");
  if (inst) return json({ now: now.toISOString(), events: [], open: "" });
  let since = new Date(u.searchParams.get("since") || now.getTime() - 15 * 60000);
  if (isNaN(+since) || now.getTime() - +since > 24 * 3600e3) since = new Date(now.getTime() - 24 * 3600e3);
  const { data: rows } = await sb.from("records").select("col,id,data,updated_by,updated_at")
    .eq("household_id", h.id).eq("deleted", false).gt("updated_at", since.toISOString()).neq("updated_by", uid)
    .in("col", ["tx", "tasks", "nudge", "shoplog"]).order("updated_at", { ascending: true }).limit(200);
  const { data: mem } = await sb.from("members").select("user_id,name").eq("household_id", h.id);
  const name = (id: string) => (mem || []).find((m) => m.user_id === id)?.name || "";
  const sinceMs = +since - 60000, events: string[] = [];
  let open = "";
  for (const r of rows || []) {
    const d = r.data || {}, fresh = now.getTime() - +(d.ts || 0) < 24 * 3600e3, created = +(d.ts || 0) >= sinceMs, who = name(r.updated_by) ? " — " + name(r.updated_by) : "";
    if (r.col === "shoplog" && fresh && !d.got && Array.isArray(d.items) && d.items.length) { // المسواق اكتمل، بدون الكلفة
      const n = d.items.length;
      events.push(`🛍️ ${d.who || name(r.updated_by) || "البيت"} كمّل المسواق: ${d.items.slice(0, 3).map((i: any) => i?.title || i).join("، ")}${n > 3 ? ` و${n - 3} غيرها` : ""}`);
      if (!open) open = "bought";
    } else if (r.col === "tx" && created && d.ob) events.push(`دُفع ${d.note || "مصروف ثابت"} · ${fmt(d.amount)}${who}`);
    else if (r.col === "tasks" && created && !d.done) events.push(`مهمة جديدة: ${d.title}${who}`);
    else if (r.col === "nudge" && created && d.text) { events.push(String(d.text).slice(0, 160)); open = "shop"; }
  }
  return json({ now: now.toISOString(), events, open });
});
