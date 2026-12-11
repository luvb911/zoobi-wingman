-- Password gate in front of the admin panel.
--
-- The password is never shipped to the browser: only a blowfish hash lives in
-- the database, and the check happens server-side in admin_gate_login(). Five
-- wrong tries lock the gate for 15 minutes.
--
-- This is a second door, not the lock itself. Real authority is the admin role
-- plus RLS: without an admin JWT every admin_* function refuses, whether or not
-- the gate was passed in someone's browser tab.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admin_gate (
  id boolean primary key default true check (id),
  password_hash text not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- No policies on purpose: nobody can read the hash, not even admins. Only the
-- SECURITY DEFINER functions below touch this table.
alter table public.admin_gate enable row level security;
revoke all on table public.admin_gate from anon, authenticated;

insert into public.admin_gate (id, password_hash)
values (true, extensions.crypt('luvb&z00bi', extensions.gen_salt('bf', 12)))
on conflict (id) do nothing;

create or replace function public.admin_gate_state()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'enabled', exists (select 1 from public.admin_gate where id = true)
  );
end $$;

revoke all on function public.admin_gate_state() from public, anon;
grant execute on function public.admin_gate_state() to authenticated;

create or replace function public.admin_gate_login(p_password text)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  g public.admin_gate;
  v_failed integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into g from public.admin_gate where id = true for update;
  if not found then
    return jsonb_build_object('result', 'disabled');
  end if;

  if g.locked_until is not null and g.locked_until > now() then
    return jsonb_build_object(
      'result', 'locked',
      'retry_after_seconds', ceil(extract(epoch from (g.locked_until - now())))::int
    );
  end if;

  if p_password is not null
     and p_password <> ''
     and extensions.crypt(p_password, g.password_hash) = g.password_hash
  then
    update public.admin_gate
       set failed_attempts = 0, locked_until = null, updated_at = now()
     where id = true;
    return jsonb_build_object('result', 'ok');
  end if;

  v_failed := g.failed_attempts + 1;

  update public.admin_gate
     set failed_attempts = v_failed,
         locked_until = case when v_failed >= 5 then now() + interval '15 minutes' else null end,
         updated_at = now()
   where id = true;

  if v_failed >= 5 then
    insert into public.system_events (level, source, message, meta)
    values ('warn', 'admin-gate', 'Admin gate locked after failed attempts',
            jsonb_build_object('user', auth.uid(), 'attempts', v_failed));
    return jsonb_build_object('result', 'locked', 'retry_after_seconds', 900);
  end if;

  return jsonb_build_object('result', 'wrong', 'attempts_left', 5 - v_failed);
end $$;

revoke all on function public.admin_gate_login(text) from public, anon;
grant execute on function public.admin_gate_login(text) to authenticated;

-- Rotate the gate password from the panel or the SQL editor.
create or replace function public.admin_set_gate_password(p_new text)
returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_new is null or length(p_new) < 8 then
    raise exception 'password must be at least 8 characters' using errcode = '22023';
  end if;

  insert into public.admin_gate (id, password_hash, failed_attempts, locked_until)
  values (true, extensions.crypt(p_new, extensions.gen_salt('bf', 12)), 0, null)
  on conflict (id) do update
    set password_hash = excluded.password_hash,
        failed_attempts = 0,
        locked_until = null,
        updated_at = now();

  insert into public.system_events (level, source, message, meta)
  values ('warn', 'admin-gate', 'Admin gate password changed', jsonb_build_object('user', auth.uid()));

  return 'changed';
end $$;

revoke all on function public.admin_set_gate_password(text) from public, anon;
grant execute on function public.admin_set_gate_password(text) to authenticated;
