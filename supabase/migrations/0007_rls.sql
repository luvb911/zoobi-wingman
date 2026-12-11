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
