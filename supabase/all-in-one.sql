-- ZOOBI database setup: paste this whole file into Supabase SQL Editor and click Run.
-- It creates the tables, the security rules, the daily limits and the admin functions.
-- Safe to run once on a brand new project. Nothing here deletes your data.


-- ================= 0001_types.sql =================
-- ZOOBI core enums. Nepal-first AI wingman.
do $$ begin
  create type public.chat_language as enum ('nepanglish', 'hindi_english', 'maithili_english');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.texting_vibe as enum ('roast', 'funny', 'flirty', 'cute', 'confident');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.plan_tier as enum ('free', 'premium');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('pending', 'active', 'past_due', 'canceled', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.generation_feature as enum ('screenshot', 'manual', 'pickup');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'canceled');
exception when duplicate_object then null; end $$;

-- ================= 0002_profiles.sql =================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  chatting_language public.chat_language,
  texting_vibes public.texting_vibe[] not null default '{}',
  onboarding_completed boolean not null default false,
  timezone text not null default 'Asia/Kathmandu',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- A profile row must exist for every authenticated user, and a user must never
-- be able to grant themselves the admin role or rewrite their own email.
create or replace function public.guard_profile_update()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'role is not user-editable' using errcode = '42501';
  end if;
  if new.id is distinct from old.id then
    raise exception 'id is immutable' using errcode = '42501';
  end if;
  return new;
end $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    nullif(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ================= 0003_billing.sql =================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan public.plan_tier not null default 'free',
  status public.subscription_status not null default 'pending',
  payment_provider text,
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  auto_renew boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_user_idx on public.subscriptions (user_id, status);

-- One live subscription per user, enforced by the database rather than by app code.
create unique index if not exists subscriptions_one_active_per_user
  on public.subscriptions (user_id) where status = 'active';

drop trigger if exists subscriptions_touch on public.subscriptions;
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('khalti', 'esewa')),
  transaction_id text not null,
  provider_payment_id text,
  plan_id text not null,
  amount numeric(10, 2) not null check (amount > 0),
  currency text not null default 'NPR' check (currency = 'NPR'),
  status public.payment_status not null default 'pending',
  raw jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- Provider transaction ids are the idempotency key for money. Never activate twice.
create unique index if not exists payment_records_provider_txn
  on public.payment_records (provider, transaction_id);
create index if not exists payment_records_user_idx on public.payment_records (user_id, created_at desc);

-- ================= 0004_usage.sql =================
create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature public.generation_feature not null,
  usage_date date not null default ((now() at time zone 'Asia/Kathmandu')::date),
  usage_count integer not null default 0 check (usage_count >= 0),
  updated_at timestamptz not null default now()
);

create unique index if not exists usage_records_day_unique
  on public.usage_records (user_id, feature, usage_date);

-- One row per client request id: this is what makes double-taps and retries free.
create table if not exists public.generation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  request_id text not null,
  feature public.generation_feature not null,
  usage_date date not null default ((now() at time zone 'Asia/Kathmandu')::date),
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  created_at timestamptz not null default now()
);

create unique index if not exists generation_requests_unique
  on public.generation_requests (user_id, request_id);

-- Deliberately stores no conversation text and no images: only what was generated, how, and when.
create table if not exists public.generation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature public.generation_feature not null,
  language public.chat_language not null,
  texting_vibe public.texting_vibe[] not null default '{}',
  model text,
  created_at timestamptz not null default now()
);

create index if not exists generation_history_user_idx
  on public.generation_history (user_id, created_at desc);

-- ================= 0005_settings.sql =================
create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

drop trigger if exists app_settings_touch on public.app_settings;
create trigger app_settings_touch before update on public.app_settings
  for each row execute function public.touch_updated_at();

insert into public.app_settings (setting_key, setting_value) values
  ('limits', '{
    "free":    {"screenshot": 3,   "pickup": 10,  "manual": 0},
    "premium": {"screenshot": 100, "pickup": 200, "manual": 100}
  }'::jsonb),
  ('pricing', '{
    "currency": "NPR",
    "is_draft": true,
    "note": "Draft launch pricing. Editable in Admin > Pricing before any public launch.",
    "plans": [
      {"id": "premium_monthly", "label": "Monthly", "amount_npr": 249,  "days": 30},
      {"id": "premium_yearly",  "label": "Yearly",  "amount_npr": 1999, "days": 365, "badge": "Best value"}
    ]
  }'::jsonb),
  ('languages', '{
    "enabled": ["nepanglish", "hindi_english", "maithili_english"]
  }'::jsonb),
  ('ai', '{
    "provider": "openai_compatible",
    "text_model": "gpt-4o-mini",
    "vision_model": "gpt-4o-mini",
    "max_output_tokens": 700
  }'::jsonb),
  ('features', '{
    "manual_text_enabled": true,
    "pickup_enabled": true,
    "screenshot_enabled": true
  }'::jsonb)
on conflict (setting_key) do nothing;

-- ================= 0006_functions.sql =================
-- ---------------------------------------------------------------------------
-- Entitlements, quota and the single path that can grant Premium.
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.plan_of(p_user uuid)
returns public.plan_tier language sql stable security definer set search_path = public as $$
  select coalesce((
    select s.plan from public.subscriptions s
     where s.user_id = p_user
       and s.status = 'active'
       and (s.current_period_end is null or s.current_period_end > now())
     order by s.current_period_end desc nulls first
     limit 1), 'free'::public.plan_tier);
$$;

create or replace function public.current_plan()
returns public.plan_tier language sql stable security definer set search_path = public as $$
  select public.plan_of(auth.uid());
$$;

create or replace function public.limit_for(p_plan public.plan_tier, p_feature public.generation_feature)
returns integer language sql stable security definer set search_path = public as $$
  select coalesce((
    select (s.setting_value -> p_plan::text ->> p_feature::text)::int
      from public.app_settings s where s.setting_key = 'limits'), 0);
$$;

-- Reserve one unit of quota for this request id. Atomic, idempotent, and it never
-- lets a free user reach a premium-only feature.
create or replace function public.reserve_generation(p_feature public.generation_feature, p_request_id text)
returns table (outcome text, used integer, daily_limit integer, plan public.plan_tier)
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_plan public.plan_tier;
  v_limit integer;
  v_req uuid;
  v_usage uuid;
  v_count integer;
  v_today date := (now() at time zone 'Asia/Kathmandu')::date;
begin
  if v_uid is null then
    return query select 'unauthenticated'::text, 0, 0, 'free'::public.plan_tier; return;
  end if;
  if p_request_id is null or length(p_request_id) < 8 or length(p_request_id) > 100 then
    return query select 'invalid_request'::text, 0, 0, 'free'::public.plan_tier; return;
  end if;

  insert into public.generation_requests (user_id, request_id, feature, usage_date)
  values (v_uid, p_request_id, p_feature, v_today)
  on conflict (user_id, request_id) do nothing
  returning id into v_req;

  v_plan := public.plan_of(v_uid);
  v_limit := public.limit_for(v_plan, p_feature);

  if v_req is null then
    select coalesce(u.usage_count, 0) into v_count
      from public.usage_records u
     where u.user_id = v_uid and u.feature = p_feature and u.usage_date = v_today;
    return query select 'duplicate'::text, coalesce(v_count, 0), v_limit, v_plan; return;
  end if;

  -- Cheap abuse guard: a burst of calls is refused before it can burn quota.
  if (select count(*) from public.generation_requests r
       where r.user_id = v_uid and r.created_at > now() - interval '60 seconds') > 12 then
    update public.generation_requests set status = 'failed' where id = v_req;
    return query select 'rate_limited'::text, 0, v_limit, v_plan; return;
  end if;

  if p_feature = 'manual' and v_plan = 'free' then
    update public.generation_requests set status = 'failed' where id = v_req;
    return query select 'premium_required'::text, 0, v_limit, v_plan; return;
  end if;

  if v_limit <= 0 then
    update public.generation_requests set status = 'failed' where id = v_req;
    return query select 'disabled'::text, 0, v_limit, v_plan; return;
  end if;

  insert into public.usage_records (user_id, feature, usage_date, usage_count)
  values (v_uid, p_feature, v_today, 1)
  on conflict (user_id, feature, usage_date) do update
     set usage_count = public.usage_records.usage_count + 1,
         updated_at = now()
   where public.usage_records.usage_count < v_limit
  returning id, usage_count into v_usage, v_count;

  if v_usage is null then
    update public.generation_requests set status = 'failed' where id = v_req;
    select u.usage_count into v_count from public.usage_records u
     where u.user_id = v_uid and u.feature = p_feature and u.usage_date = v_today;
    return query select 'quota_exceeded'::text, coalesce(v_count, 0), v_limit, v_plan; return;
  end if;

  return query select 'reserved'::text, v_count, v_limit, v_plan;
end $$;

-- Called after the AI responds (succeeded) or throws (failed). A failed generation
-- gives the quota unit back; a repeated call is a no-op.
create or replace function public.finalize_generation(
  p_request_id text,
  p_status text,
  p_language public.chat_language default null,
  p_vibes public.texting_vibe[] default '{}',
  p_model text default null
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_req public.generation_requests;
begin
  if v_uid is null then return 'unauthenticated'; end if;
  if p_status not in ('succeeded', 'failed') then return 'invalid_status'; end if;

  select * into v_req from public.generation_requests
   where user_id = v_uid and request_id = p_request_id
   for update;
  if not found then return 'not_found'; end if;
  if v_req.status <> 'pending' then return 'noop'; end if;

  update public.generation_requests set status = p_status where id = v_req.id;

  if p_status = 'succeeded' then
    insert into public.generation_history (user_id, feature, language, texting_vibe, model)
    values (v_uid, v_req.feature, coalesce(p_language, 'nepanglish'), coalesce(p_vibes, '{}'), p_model);
  else
    update public.usage_records
       set usage_count = greatest(0, usage_count - 1), updated_at = now()
     where user_id = v_uid and feature = v_req.feature and usage_date = v_req.usage_date;
  end if;

  return 'ok';
end $$;

-- The ONLY way a subscription becomes active. Service-role only: called from the
-- payment edge functions after a server-side provider lookup or a verified webhook.
create or replace function public.activate_subscription(
  p_user uuid,
  p_provider text,
  p_transaction_id text,
  p_plan_id text,
  p_amount numeric,
  p_days integer,
  p_provider_payment_id text default null,
  p_raw jsonb default '{}'::jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_pay_id uuid;
  v_period_end timestamptz;
begin
  insert into public.payment_records
    (user_id, provider, transaction_id, provider_payment_id, plan_id, amount, status, raw, verified_at)
  values
    (p_user, p_provider, p_transaction_id, p_provider_payment_id, p_plan_id, p_amount, 'paid', coalesce(p_raw, '{}'::jsonb), now())
  on conflict (provider, transaction_id) do nothing
  returning id into v_pay_id;

  if v_pay_id is null then
    return jsonb_build_object('result', 'already_processed', 'transaction_id', p_transaction_id);
  end if;

  select greatest(
           coalesce(max(s.current_period_end), now()),
           now()
         ) + make_interval(days => greatest(coalesce(p_days, 30), 1))
    into v_period_end
    from public.subscriptions s
   where s.user_id = p_user and s.status = 'active';

  insert into public.subscriptions
    (user_id, plan, status, payment_provider, provider_subscription_id,
     current_period_start, current_period_end, auto_renew)
  values
    (p_user, 'premium', 'active', p_provider, p_transaction_id, now(), v_period_end, false)
  on conflict (user_id) where status = 'active'
  do update set
    plan = 'premium',
    status = 'active',
    payment_provider = excluded.payment_provider,
    provider_subscription_id = excluded.provider_subscription_id,
    current_period_end = v_period_end,
    updated_at = now();

  return jsonb_build_object(
    'result', 'activated',
    'period_end', v_period_end,
    'payment_record_id', v_pay_id
  );
end $$;

create or replace function public.record_failed_payment(
  p_user uuid, p_provider text, p_transaction_id text, p_plan_id text,
  p_amount numeric, p_raw jsonb default '{}'::jsonb
) returns void
language sql security definer set search_path = public as $$
  insert into public.payment_records
    (user_id, provider, transaction_id, plan_id, amount, status, raw)
  values (p_user, p_provider, p_transaction_id, p_plan_id, p_amount, 'failed', coalesce(p_raw, '{}'::jsonb))
  on conflict (provider, transaction_id) do nothing;
$$;

-- ================= 0007_rls.sql =================
-- ---------------------------------------------------------------------------
-- Row Level Security: a user sees only their own rows. Privileged writes happen
-- through SECURITY DEFINER functions or the service role, never from the browser.
-- ---------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.subscriptions       enable row level security;
alter table public.payment_records     enable row level security;
alter table public.usage_records       enable row level security;
alter table public.generation_requests enable row level security;
alter table public.generation_history  enable row level security;
alter table public.app_settings        enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid() and role = 'user');

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists subscriptions_select on public.subscriptions;
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists payment_records_select on public.payment_records;
create policy payment_records_select on public.payment_records for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists usage_records_select on public.usage_records;
create policy usage_records_select on public.usage_records for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists generation_requests_select on public.generation_requests;
create policy generation_requests_select on public.generation_requests for select to authenticated
  using (user_id = auth.uid());

drop policy if exists generation_history_select on public.generation_history;
create policy generation_history_select on public.generation_history for select to authenticated
  using (user_id = auth.uid());

drop policy if exists generation_history_delete on public.generation_history;
create policy generation_history_delete on public.generation_history for delete to authenticated
  using (user_id = auth.uid());

-- Pricing, limits and language flags are public read (the marketing site needs them).
-- AI model config is admin-only.
drop policy if exists app_settings_public_read on public.app_settings;
create policy app_settings_public_read on public.app_settings for select
  using (setting_key in ('pricing', 'limits', 'languages', 'features'));

-- Table privileges. Note profiles: update is granted per column, so role, email
-- and id cannot be rewritten by a signed-in browser even if RLS were bypassed.
grant usage on schema public to authenticated, anon;
grant select on public.profiles to authenticated;
grant insert on public.profiles to authenticated;
grant update (display_name, chatting_language, texting_vibes, onboarding_completed, timezone)
  on public.profiles to authenticated;
grant select on public.subscriptions, public.payment_records, public.usage_records,
  public.generation_requests, public.generation_history to authenticated;
grant delete on public.generation_history to authenticated;
grant select on public.app_settings to anon, authenticated;

-- No client ever writes money or quota tables directly.
revoke insert, update, delete on public.subscriptions from anon, authenticated;
revoke insert, update, delete on public.payment_records from anon, authenticated;
revoke insert, update, delete on public.usage_records from anon, authenticated;
revoke insert, update, delete on public.generation_requests from anon, authenticated;
revoke insert, update on public.generation_history from anon, authenticated;
revoke insert, update, delete on public.app_settings from anon, authenticated;

-- Function privileges: default PUBLIC execute is revoked, then granted narrowly.
revoke all on function public.is_admin() from public, anon;
revoke all on function public.plan_of(uuid) from public, anon;
revoke all on function public.current_plan() from public, anon;
revoke all on function public.limit_for(public.plan_tier, public.generation_feature) from public, anon;
revoke all on function public.reserve_generation(public.generation_feature, text) from public, anon;
revoke all on function public.finalize_generation(text, text, public.chat_language, public.texting_vibe[], text) from public, anon;
revoke all on function public.activate_subscription(uuid, text, text, text, numeric, integer, text, jsonb) from public, anon, authenticated;
revoke all on function public.record_failed_payment(uuid, text, text, text, numeric, jsonb) from public, anon, authenticated;

grant execute on function public.current_plan() to authenticated;
grant execute on function public.reserve_generation(public.generation_feature, text) to authenticated;
grant execute on function public.finalize_generation(text, text, public.chat_language, public.texting_vibe[], text) to authenticated;
grant execute on function public.is_admin() to authenticated;

-- The service role (edge functions) is the only caller allowed to grant Premium.
grant execute on function public.activate_subscription(uuid, text, text, text, numeric, integer, text, jsonb) to service_role;
grant execute on function public.record_failed_payment(uuid, text, text, text, numeric, jsonb) to service_role;
grant usage on schema public to service_role;

-- ================= 0008_admin.sql =================
create table if not exists public.system_events (
  id uuid primary key default gen_random_uuid(),
  level text not null default 'error' check (level in ('info', 'warn', 'error')),
  source text not null,
  message text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists system_events_created_idx on public.system_events (created_at desc);
alter table public.system_events enable row level security;
grant select on public.system_events to authenticated;

drop policy if exists system_events_admin_read on public.system_events;
create policy system_events_admin_read on public.system_events for select to authenticated
  using (public.is_admin());

create or replace function public.admin_stats()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'users_total', (select count(*) from public.profiles),
    'users_premium', (select count(*) from public.profiles p where public.plan_of(p.id) = 'premium'),
    'users_free', (select count(*) from public.profiles p where public.plan_of(p.id) = 'free'),
    'signups_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'onboarded', (select count(*) from public.profiles where onboarding_completed),
    'generations_today', (select coalesce(sum(usage_count), 0) from public.usage_records
                          where usage_date = (now() at time zone 'Asia/Kathmandu')::date),
    'generations_7d', (select count(*) from public.generation_history where created_at > now() - interval '7 days'),
    'generations_total', (select count(*) from public.generation_history),
    'by_feature_7d', (select coalesce(jsonb_object_agg(feature, c), '{}'::jsonb) from (
        select feature::text as feature, count(*) as c from public.generation_history
         where created_at > now() - interval '7 days' group by feature) t),
    'by_language_7d', (select coalesce(jsonb_object_agg(language, c), '{}'::jsonb) from (
        select language::text as language, count(*) as c from public.generation_history
         where created_at > now() - interval '7 days' group by language) t),
    'revenue_npr_paid', (select coalesce(sum(amount), 0) from public.payment_records where status = 'paid'),
    'payments_paid', (select count(*) from public.payment_records where status = 'paid'),
    'payments_failed', (select count(*) from public.payment_records where status = 'failed'),
    'errors_24h', (select count(*) from public.system_events where level = 'error' and created_at > now() - interval '24 hours')
  ) into v;
  return v;
end $$;

create or replace function public.admin_list_users(p_limit integer default 50)
returns table (
  id uuid, email text, display_name text, plan public.plan_tier,
  onboarding_completed boolean, chatting_language public.chat_language,
  generations integer, created_at timestamptz
) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select p.id, p.email, p.display_name, public.plan_of(p.id), p.onboarding_completed,
           p.chatting_language,
           (select coalesce(sum(u.usage_count), 0)::int from public.usage_records u where u.user_id = p.id),
           p.created_at
      from public.profiles p
     order by p.created_at desc
     limit greatest(1, least(coalesce(p_limit, 50), 200));
end $$;

create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_key not in ('limits', 'pricing', 'languages', 'ai', 'features') then
    raise exception 'unknown setting' using errcode = '22023';
  end if;
  insert into public.app_settings (setting_key, setting_value, updated_by)
  values (p_key, p_value, auth.uid())
  on conflict (setting_key) do update
    set setting_value = excluded.setting_value, updated_by = excluded.updated_by, updated_at = now();
  return p_value;
end $$;

create or replace function public.admin_recent_events(p_limit integer default 50)
returns table (id uuid, level text, source text, message text, meta jsonb, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query select e.id, e.level, e.source, e.message, e.meta, e.created_at
    from public.system_events e order by e.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 200));
end $$;

revoke all on function public.admin_stats() from public, anon;
revoke all on function public.admin_list_users(integer) from public, anon;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
revoke all on function public.admin_recent_events(integer) from public, anon;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_list_users(integer) to authenticated;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
grant execute on function public.admin_recent_events(integer) to authenticated;

-- ================= 0009_admin_actions.sql =================
-- Admin console actions. Every function is SECURITY DEFINER and re-checks
-- is_admin() itself, so a normal user calling them directly gets nothing.

drop function if exists public.admin_list_users(integer);

-- A comped subscription is a real, auditable zero-amount payment. Provider
-- payments are still checked against the exact plan amount before activation.
alter table public.payment_records drop constraint if exists payment_records_amount_check;
alter table public.payment_records add constraint payment_records_amount_check check (amount >= 0);
alter table public.payment_records drop constraint if exists payment_records_provider_check;
alter table public.payment_records add constraint payment_records_provider_check
  check (provider in ('khalti', 'esewa', 'admin'));

create or replace function public.admin_list_users(p_query text default null, p_limit integer default 100)
returns table (
  id uuid, email text, display_name text, role text, created_at timestamptz,
  onboarding_completed boolean, chatting_language public.chat_language,
  plan public.plan_tier, period_end timestamptz,
  gens_total bigint, gens_today bigint, last_gen_at timestamptz
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return query
  select p.id, p.email, p.display_name, p.role, p.created_at, p.onboarding_completed, p.chatting_language,
         public.plan_of(p.id) as plan,
         (select max(s.current_period_end) from subscriptions s where s.user_id = p.id and s.status = 'active') as period_end,
         (select count(*) from generation_history g where g.user_id = p.id) as gens_total,
         (select coalesce(sum(u.usage_count), 0) from usage_records u
            where u.user_id = p.id and u.usage_date = (now() at time zone 'Asia/Kathmandu')::date) as gens_today,
         (select max(g.created_at) from generation_history g where g.user_id = p.id) as last_gen_at
  from profiles p
  where p_query is null
     or p_query = ''
     or p.email ilike '%' || p_query || '%'
     or coalesce(p.display_name, '') ilike '%' || p_query || '%'
  order by p.created_at desc
  limit greatest(1, least(p_limit, 500));
end $$;

create or replace function public.admin_payments(p_limit integer default 100)
returns table (
  id uuid, user_id uuid, email text, provider text, transaction_id text,
  amount numeric, currency text, status public.payment_status, created_at timestamptz, verified_at timestamptz
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return query
  select r.id, r.user_id, p.email, r.provider, r.transaction_id, r.amount, r.currency, r.status, r.created_at, r.verified_at
  from payment_records r
  left join profiles p on p.id = r.user_id
  order by r.created_at desc
  limit greatest(1, least(p_limit, 500));
end $$;

create or replace function public.admin_usage_daily(p_days integer default 14)
returns table (usage_date date, feature public.generation_feature, total bigint, users bigint)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return query
  select u.usage_date, u.feature, sum(u.usage_count)::bigint as total, count(distinct u.user_id)::bigint as users
  from usage_records u
  where u.usage_date >= (now() at time zone 'Asia/Kathmandu')::date - greatest(1, least(p_days, 365))
  group by u.usage_date, u.feature
  order by u.usage_date desc, u.feature;
end $$;

-- Comp Premium by hand: support gestures, creator comps, refunds in kind.
create or replace function public.admin_set_plan(p_user uuid, p_days integer default 30)
returns table (result text, period_end timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_end timestamptz;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 3650 then
    raise exception 'invalid days' using errcode = '22023';
  end if;

  select max(s.current_period_end) into v_end
  from subscriptions s where s.user_id = p_user and s.status = 'active';

  v_end := greatest(coalesce(v_end, now()), now()) + (p_days || ' days')::interval;

  insert into subscriptions (user_id, plan, status, payment_provider, current_period_start, current_period_end, auto_renew)
  values (p_user, 'premium', 'active', 'admin', now(), v_end, false)
  on conflict (user_id) where status = 'active' do update
    set plan = 'premium', current_period_end = excluded.current_period_end,
        payment_provider = 'admin', updated_at = now();

  insert into payment_records (user_id, plan_id, provider, transaction_id, amount, currency, status, verified_at)
  values (p_user, 'admin_comp', 'admin', 'comp-' || gen_random_uuid()::text, 0, 'NPR', 'paid', now());

  return query select 'ok'::text, v_end;
end $$;

create or replace function public.admin_set_role(p_user uuid, p_role text)
returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_role not in ('user', 'admin') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if p_user = auth.uid() and p_role <> 'admin' then
    raise exception 'cannot demote yourself' using errcode = '22023';
  end if;

  update profiles set role = p_role, updated_at = now() where id = p_user;
  return 'ok';
end $$;

grant execute on function public.admin_list_users(text, integer) to authenticated;
grant execute on function public.admin_payments(integer) to authenticated;
grant execute on function public.admin_usage_daily(integer) to authenticated;
grant execute on function public.admin_set_plan(uuid, integer) to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
