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
