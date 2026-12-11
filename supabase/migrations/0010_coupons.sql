-- Coupon-based Premium.
--
-- ZOOBI sells Premium over WhatsApp: the admin takes the payment by hand, hands
-- over a one-use code, and the user redeems it inside the app. A coupon grants
-- exactly one paid period and never auto-renews — renewing means another coupon.
--
-- No coupon is ever readable or writable by a normal user: the tables are locked
-- behind SECURITY DEFINER functions, and redeeming is the only way in.

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  days integer not null check (days between 1 and 3650),
  cost_npr integer not null default 0 check (cost_npr >= 0),
  note text,
  max_uses integer not null default 1 check (max_uses between 1 and 1000),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  revoked boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists coupons_created_idx on public.coupons (created_at desc);

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  days integer not null,
  period_end timestamptz not null,
  created_at timestamptz not null default now(),
  -- A coupon can only ever be redeemed once per account, even with spare uses.
  unique (coupon_id, user_id)
);

create index if not exists coupon_redemptions_user_idx
  on public.coupon_redemptions (user_id, created_at desc);

alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;

drop policy if exists coupons_admin_read on public.coupons;
create policy coupons_admin_read on public.coupons
  for select using (public.is_admin());

drop policy if exists coupon_redemptions_read on public.coupon_redemptions;
create policy coupon_redemptions_read on public.coupon_redemptions
  for select using (public.is_admin() or user_id = auth.uid());

-- Readable, non-guessable codes: ZOOBI-XXXXX-XXXXX.
-- Hex only, so there is no O/0 or I/1 to mistype when read out over WhatsApp.
create or replace function public.coupon_code()
returns text language sql volatile as $$
  select 'ZOOBI-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 5)
       || '-' || substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 5);
$$;

-- The user-facing redemption. One code, one period, no auto-renew.
create or replace function public.redeem_coupon(p_code text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_c public.coupons;
  v_end timestamptz;
  v_current timestamptz;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_code is null or length(btrim(p_code)) < 4 then
    return jsonb_build_object('result', 'invalid_code');
  end if;

  select * into v_c from public.coupons where code = upper(btrim(p_code)) for update;
  if not found then
    return jsonb_build_object('result', 'invalid_code');
  end if;
  if v_c.revoked then
    return jsonb_build_object('result', 'revoked');
  end if;
  if v_c.expires_at is not null and v_c.expires_at <= now() then
    return jsonb_build_object('result', 'expired');
  end if;
  if v_c.used_count >= v_c.max_uses then
    return jsonb_build_object('result', 'used_up');
  end if;
  if exists (
    select 1 from public.coupon_redemptions r
     where r.coupon_id = v_c.id and r.user_id = v_uid
  ) then
    return jsonb_build_object('result', 'already_redeemed');
  end if;

  -- Stack on top of any time the user already has, so renewing early never
  -- burns days they paid for.
  select max(s.current_period_end) into v_current
    from public.subscriptions s
   where s.user_id = v_uid and s.status = 'active';

  v_end := greatest(coalesce(v_current, now()), now()) + make_interval(days => v_c.days);

  insert into public.subscriptions
    (user_id, plan, status, payment_provider, provider_subscription_id,
     current_period_start, current_period_end, auto_renew)
  values
    (v_uid, 'premium', 'active', 'coupon', v_c.code, now(), v_end, false)
  on conflict (user_id) where status = 'active'
  do update set
    plan = 'premium',
    status = 'active',
    payment_provider = 'coupon',
    provider_subscription_id = excluded.provider_subscription_id,
    current_period_end = v_end,
    auto_renew = false,
    updated_at = now();

  insert into public.coupon_redemptions (coupon_id, user_id, days, period_end)
  values (v_c.id, v_uid, v_c.days, v_end);

  update public.coupons set used_count = used_count + 1 where id = v_c.id;

  -- Zero-amount record so revenue/audit stays in one place.
  insert into public.payment_records
    (user_id, provider, transaction_id, plan_id, amount, currency, status, verified_at, raw)
  values
    (v_uid, 'admin', 'coupon-' || v_c.code || '-' || v_uid, 'coupon_' || v_c.days || 'd',
     0, 'NPR', 'paid', now(),
     jsonb_build_object('coupon', v_c.code, 'days', v_c.days, 'period_end', v_end))
  on conflict (provider, transaction_id) do nothing;

  insert into public.system_events (level, source, message, meta)
  values ('info', 'coupon', 'Coupon redeemed',
          jsonb_build_object('coupon', v_c.code, 'user', v_uid, 'days', v_c.days, 'period_end', v_end));

  return jsonb_build_object(
    'result', 'activated',
    'plan', 'premium',
    'days', v_c.days,
    'period_end', v_end
  );
end $$;

revoke all on function public.redeem_coupon(text) from public, anon;
grant execute on function public.redeem_coupon(text) to authenticated;

-- What the signed-in user currently has, for the profile/upgrade screens.
create or replace function public.my_entitlement()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.subscriptions;
begin
  if v_uid is null then
    return jsonb_build_object('plan', 'free', 'period_end', null, 'provider', null);
  end if;
  select * into v_row from public.subscriptions s
   where s.user_id = v_uid and s.status = 'active'
     and (s.current_period_end is null or s.current_period_end > now())
   order by s.current_period_end desc nulls first
   limit 1;
  if not found then
    return jsonb_build_object('plan', 'free', 'period_end', null, 'provider', null);
  end if;
  return jsonb_build_object(
    'plan', v_row.plan,
    'period_end', v_row.current_period_end,
    'provider', v_row.payment_provider
  );
end $$;

revoke all on function public.my_entitlement() from public, anon;
grant execute on function public.my_entitlement() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin side: create a batch of codes after a WhatsApp payment, list, revoke.
-- ---------------------------------------------------------------------------

create or replace function public.admin_create_coupons(
  p_days integer,
  p_count integer default 1,
  p_note text default null,
  p_max_uses integer default 1,
  p_cost_npr integer default 0,
  p_expires_at timestamptz default null
) returns table (code text)
language plpgsql security definer set search_path = public as $$
declare
  v_i integer;
  v_code text;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 3650 then
    raise exception 'invalid days' using errcode = '22023';
  end if;
  if p_count is null or p_count < 1 or p_count > 100 then
    raise exception 'invalid count' using errcode = '22023';
  end if;

  for v_i in 1..p_count loop
    loop
      v_code := public.coupon_code();
      exit when not exists (select 1 from public.coupons c where c.code = v_code);
    end loop;

    insert into public.coupons (code, days, cost_npr, note, max_uses, expires_at, created_by)
    values (v_code, p_days, greatest(coalesce(p_cost_npr, 0), 0), nullif(btrim(coalesce(p_note, '')), ''),
            greatest(coalesce(p_max_uses, 1), 1), p_expires_at, auth.uid());

    code := v_code;
    return next;
  end loop;
end $$;

revoke all on function public.admin_create_coupons(integer, integer, text, integer, integer, timestamptz) from public, anon;
grant execute on function public.admin_create_coupons(integer, integer, text, integer, integer, timestamptz) to authenticated;

create or replace function public.admin_list_coupons(p_limit integer default 100)
returns table (
  code text, days integer, cost_npr integer, max_uses integer, used_count integer,
  note text, expires_at timestamptz, revoked boolean, created_at timestamptz,
  redeemed_by text, redeemed_at timestamptz
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select c.code, c.days, c.cost_npr, c.max_uses, c.used_count,
           c.note, c.expires_at, c.revoked, c.created_at,
           p.email, r.created_at
      from public.coupons c
      left join lateral (
        select cr.user_id, cr.created_at from public.coupon_redemptions cr
         where cr.coupon_id = c.id order by cr.created_at desc limit 1
      ) r on true
      left join public.profiles p on p.id = r.user_id
     order by c.created_at desc
     limit greatest(coalesce(p_limit, 100), 1);
end $$;

revoke all on function public.admin_list_coupons(integer) from public, anon;
grant execute on function public.admin_list_coupons(integer) to authenticated;

create or replace function public.admin_revoke_coupon(p_code text)
returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.coupons set revoked = true where code = upper(btrim(p_code));
  if not found then
    raise exception 'coupon not found' using errcode = 'P0002';
  end if;
  return 'revoked';
end $$;

revoke all on function public.admin_revoke_coupon(text) from public, anon;
grant execute on function public.admin_revoke_coupon(text) to authenticated;
