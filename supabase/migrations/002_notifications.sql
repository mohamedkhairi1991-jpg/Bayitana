-- بيتنا: الإشعارات وتقويم الموبايل (مُطبّقة على مشروع Bayitana)
create extension if not exists pg_net;
create extension if not exists pg_cron;

alter table public.households add column cal_token text not null default encode(gen_random_bytes(18), 'hex');
create unique index households_cal_token_idx on public.households(cal_token);

create table public.push_subs (
  endpoint text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create policy push_subs_select on public.push_subs for select to authenticated using (user_id = (select auth.uid()));
create policy push_subs_insert on public.push_subs for insert to authenticated with check (user_id = (select auth.uid()) and public.is_member(household_id));
create policy push_subs_update on public.push_subs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.is_member(household_id));
create policy push_subs_delete on public.push_subs for delete to authenticated using (user_id = (select auth.uid()));

create table public.notif_log (
  household_id uuid not null references public.households(id) on delete cascade,
  day date not null,
  sent_at timestamptz not null default now(),
  primary key (household_id, day)
);
alter table public.notif_log enable row level security;

-- مفاتيح الخادم (vapid_public, vapid_private, cron_secret) تُدخل يدوياً، ولا تُحفظ في المستودع
create table public.app_config (key text primary key, value text not null);
alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;
revoke all on public.notif_log from anon, authenticated;

-- التذكير اليومي ٩ صباحاً بغداد = ٠٦:٠٠ UTC
select cron.schedule('bayitana-daily-reminders', '0 6 * * *', $$
  select net.http_post('https://thnfewbzqrahzvehwnrv.supabase.co/functions/v1/notify', '{}'::jsonb, '{}'::jsonb,
    jsonb_build_object('Content-Type','application/json','x-cron-secret',(select value from public.app_config where key='cron_secret')), 30000);
$$);
