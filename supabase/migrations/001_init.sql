-- بيتنا: قاعدة البيانات على Supabase (مُطبّقة على مشروع Bayitana)
-- households: البيت ورمز الدعوة · members: أفراد البيت · records: كل بيانات التطبيق كسجلات JSON

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'بيتنا',
  code text not null unique default upper(substr(md5(gen_random_uuid()::text),1,6)),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '',
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create unique index members_one_household on public.members(user_id);

create table public.records (
  household_id uuid not null references public.households(id) on delete cascade,
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  client_ts bigint not null default 0,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (household_id, col, id)
);
create index records_sync_idx on public.records(household_id, updated_at);

create or replace function public.touch_record() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger records_touch before insert or update on public.records
for each row execute function public.touch_record();

create or replace function public.is_member(h uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members m where m.household_id = h and m.user_id = auth.uid());
$$;

alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.records enable row level security;

create policy households_select on public.households for select to authenticated using (public.is_member(id));
create policy members_select on public.members for select to authenticated using (public.is_member(household_id));
create policy members_update_self on public.members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy records_select on public.records for select to authenticated using (public.is_member(household_id));
create policy records_insert on public.records for insert to authenticated with check (public.is_member(household_id));
create policy records_update on public.records for update to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));

create or replace function public.create_household(p_member_name text) returns public.households
language plpgsql security definer set search_path = '' as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists(select 1 from public.members where user_id = auth.uid()) then
    select hh.* into h from public.households hh join public.members m on m.household_id = hh.id where m.user_id = auth.uid();
    return h;
  end if;
  insert into public.households(created_by) values (auth.uid()) returning * into h;
  insert into public.members(household_id, user_id, name) values (h.id, auth.uid(), coalesce(p_member_name,''));
  return h;
end $$;

create or replace function public.join_household(p_code text, p_member_name text) returns public.households
language plpgsql security definer set search_path = '' as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into h from public.households where code = upper(trim(p_code));
  if h.id is null then raise exception 'invalid code'; end if;
  if exists(select 1 from public.members where user_id = auth.uid() and household_id <> h.id) then
    raise exception 'already in another household';
  end if;
  if (select count(*) from public.members where household_id = h.id) >= 6 then raise exception 'household full'; end if;
  insert into public.members(household_id, user_id, name) values (h.id, auth.uid(), coalesce(p_member_name,''))
  on conflict (household_id, user_id) do update set name = excluded.name;
  return h;
end $$;

-- رفع دفعة سجلات: التعديل الأحدث (client_ts) يفوز
create or replace function public.push_records(p_household uuid, p_items jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if not public.is_member(p_household) then raise exception 'not a member'; end if;
  insert into public.records as r (household_id, col, id, data, deleted, client_ts)
  select p_household, x->>'col', x->>'id', coalesce(x->'data','{}'::jsonb), coalesce((x->>'deleted')::boolean,false), coalesce((x->>'client_ts')::bigint,0)
  from jsonb_array_elements(p_items) x
  on conflict (household_id, col, id) do update
    set data = excluded.data, deleted = excluded.deleted, client_ts = excluded.client_ts
    where r.client_ts <= excluded.client_ts;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.create_household(text) from public, anon;
revoke execute on function public.join_household(text, text) from public, anon;
revoke execute on function public.push_records(uuid, jsonb) from public, anon;
revoke execute on function public.is_member(uuid) from public, anon;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
grant execute on function public.push_records(uuid, jsonb) to authenticated;
grant execute on function public.is_member(uuid) to authenticated;

alter publication supabase_realtime add table public.records;
