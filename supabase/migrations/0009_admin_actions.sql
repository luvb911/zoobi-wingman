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
