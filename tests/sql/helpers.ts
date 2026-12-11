import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const MIGRATIONS = join(process.cwd(), 'supabase', 'migrations')

/** Minimal Supabase-compatible auth schema so migrations and RLS run for real. */
const AUTH_BOOTSTRAP = `
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb
);
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
`

export async function makeDb() {
  const db = await PGlite.create()
  await db.exec(AUTH_BOOTSTRAP)
  const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()
  for (const f of files) {
    const sql = readFileSync(join(MIGRATIONS, f), 'utf8')
    try {
      await db.exec(sql)
    } catch (err) {
      throw new Error(`migration ${f} failed: ${(err as Error).message}`)
    }
  }
  return { db, files }
}

export const uid = {
  alice: '11111111-1111-1111-1111-111111111111',
  bob: '22222222-2222-2222-2222-222222222222',
  admin: '33333333-3333-3333-3333-333333333333',
}

export async function asUser(db: PGlite, id: string | null, role = 'authenticated') {
  await db.exec(`set role ${role}`)
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id ?? ''])
}

export async function asService(db: PGlite) {
  await db.exec(`reset role`)
  await db.query(`select set_config('request.jwt.claim.sub', '', false)`)
}

export async function signUp(db: PGlite, id: string, email: string) {
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1,$2,$3)`, [
    id,
    email,
    JSON.stringify({ full_name: email.split('@')[0] }),
  ])
}
