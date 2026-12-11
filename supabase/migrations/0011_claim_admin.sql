-- First-admin bootstrap.
--
-- A fresh install has no admin, so nobody can open /app/admin to appoint one.
-- claim_admin() lets the very first signed-in account take the role exactly
-- once: as soon as any admin exists, the call is a no-op. After that, roles are
-- changed only by an existing admin, as before.

create or replace function public.guard_profile_update()
returns trigger language plpgsql as $$
begin
  if new.id is distinct from old.id then
    raise exception 'id is immutable' using errcode = '42501';
  end if;

  if new.role is distinct from old.role and not public.is_admin() then
    -- The only self-promotion ever allowed: the first account on an install
    -- with no admins at all. Everything else stays admin-only.
    if new.role = 'admin'
       and old.role <> 'admin'
       and new.id = auth.uid()
       and not exists (select 1 from public.profiles p where p.role = 'admin')
    then
      return new;
    end if;
    raise exception 'role is not user-editable' using errcode = '42501';
  end if;

  return new;
end $$;

create or replace function public.claim_admin()
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_admins integer;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  -- Serialise concurrent claims so two people cannot both win.
  perform pg_advisory_xact_lock(918273645);

  select count(*) into v_admins from public.profiles where role = 'admin';
  if v_admins > 0 then
    return 'already_has_admin';
  end if;

  update public.profiles set role = 'admin' where id = v_uid;

  insert into public.system_events (level, source, message, meta)
  values ('warn', 'admin', 'First admin claimed the panel', jsonb_build_object('user', v_uid));

  return 'claimed';
end $$;

revoke all on function public.claim_admin() from public, anon;
grant execute on function public.claim_admin() to authenticated;
