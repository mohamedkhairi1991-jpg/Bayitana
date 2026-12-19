// بيتنا — رابط تقويم (iCalendar) بالالتزامات وتنبيهاتها، يشترك به تقويم الموبايل
// GET /functions/v1/calendar?t=<cal_token>
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildICS } from "./logic.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const t = (url.searchParams.get("t") || "").replace(/\.ics$/, "");
  if (!/^[0-9a-f]{20,64}$/.test(t)) return new Response("not found", { status: 404 });
  const { data: h } = await sb.from("households").select("id").eq("cal_token", t).maybeSingle();
  if (!h) return new Response("not found", { status: 404 });
  const { data: rows, error } = await sb.from("records").select("col,id,data").eq("household_id", h.id).eq("deleted", false).in("col", ["ob", "settings"]);
  if (error) return new Response("error", { status: 500 });
  const obs = rows.filter((r) => r.col === "ob");
  const car = rows.find((r) => r.col === "settings" && r.id === "car")?.data || {};
  return new Response(buildICS(obs, car), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="bayitana.ics"', "Cache-Control": "no-cache" },
  });
});
