// بيتنا — تحديثات الطرف الثاني لتطبيق الأندرويد (تسألها المهمة الخلفية كل ربع ساعة)
// GET /functions/v1/feed?t=<cal_token>&uid=<user id>&since=<ISO>
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const LISTS: Record<string, string> = { week: "طلبات الأسبوع", month: "طلبات الشهر", year: "طلبات السنة" };
const fmt = (n: unknown) => Math.round(+(n as number) || 0).toLocaleString("en-US") + " د.ع";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const t = u.searchParams.get("t") || "", uid = u.searchParams.get("uid") || "";
  if (!/^[0-9a-f]{20,64}$/.test(t) || !/^[0-9a-f-]{36}$/.test(uid)) return json({ error: "bad request" }, 400);
  const { data: h } = await sb.from("households").select("id").eq("cal_token", t).maybeSingle();
  if (!h) return json({ error: "not found" }, 404);
  const now = new Date();
  let since = new Date(u.searchParams.get("since") || now.getTime() - 15 * 60000);
  if (isNaN(+since) || now.getTime() - +since > 24 * 3600e3) since = new Date(now.getTime() - 24 * 3600e3);
  const { data: rows } = await sb.from("records").select("col,id,data,updated_by,updated_at")
    .eq("household_id", h.id).eq("deleted", false).gt("updated_at", since.toISOString()).neq("updated_by", uid)
    .in("col", ["req", "tx", "tasks", "nudge"]).order("updated_at", { ascending: true }).limit(200);
  const { data: mem } = await sb.from("members").select("user_id,name").eq("household_id", h.id);
  const name = (id: string) => (mem || []).find((m) => m.user_id === id)?.name || "";
  const sinceMs = +since - 60000, events: string[] = [], newReq: Record<string, string[]> = {};
  for (const r of rows || []) {
    const d = r.data || {}, created = +(d.ts || 0) >= sinceMs, who = name(r.updated_by) ? " — " + name(r.updated_by) : "";
    if (r.col === "req" && created && !d.done && !d.archived) (newReq[d.list || "week"] ||= []).push(d.title);
    else if (r.col === "tx" && created && d.req) events.push(`تم تسوّق ${LISTS[d.req] || "الطلبات"} · ${fmt(d.amount)}${who}`);
    else if (r.col === "tx" && created && d.ob) events.push(`دُفع ${d.note || "مصروف ثابت"} · ${fmt(d.amount)}${who}`);
    else if (r.col === "tasks" && created && !d.done) events.push(`مهمة جديدة: ${d.title}${who}`);
    else if (r.col === "nudge" && created && d.text) events.push(String(d.text).slice(0, 160));
  }
  for (const [l, xs] of Object.entries(newReq)) events.unshift(`${LISTS[l] || "طلبات"}: ${xs.slice(0, 8).join("، ")}${xs.length > 8 ? "…" : ""}`);
  return json({ now: now.toISOString(), events });
});
