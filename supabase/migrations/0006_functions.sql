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
