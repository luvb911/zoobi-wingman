import { describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { asUser, makeDb, signUp, uid } from './helpers'

/** Promote someone to admin the way an operator would: trusted SQL, not the app. */
async function promote(db: PGlite, id: string) {
  await db.query(`update public.profiles set role = 'admin' where id = $1`, [id])
}

describe('admin console actions', () => {
  it('comp Premium by hand and record a zero-amount audit row', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.admin, 'boss@example.com')
    await signUp(db, uid.alice, 'alice@example.com')
    await promote(db, uid.admin)
    await asUser(db, uid.admin)

    const r = await db.query<{ result: string }>('select result from public.admin_set_plan($1, 30)', [uid.alice])
    expect(r.rows[0].result).toBe('ok')

    // plan_of is not exposed to clients; the console reads it through admin_list_users.
    const plan = await db.query<{ plan: string }>("select plan from public.admin_list_users('alice', 5)")
    expect(plan.rows[0].plan).toBe('premium')

    const pay = await db.query<{ amount: string; provider: string; status: string }>(
      "select amount, provider, status from public.payment_records where user_id = $1 and provider = 'admin'",
      [uid.alice],
    )
    expect(pay.rows[0]).toMatchObject({ amount: '0.00', provider: 'admin', status: 'paid' })
  })

  it('refuses comps, role changes and money lists from a normal user', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await signUp(db, uid.bob, 'bob@example.com')
    await asUser(db, uid.alice)

    await expect(db.query('select public.admin_set_plan($1, 30)', [uid.alice])).rejects.toThrow()
    await expect(db.query("select public.admin_set_role($1, 'admin')", [uid.alice])).rejects.toThrow()
    await expect(db.query('select * from public.admin_payments(10)')).rejects.toThrow()
    await expect(db.query('select * from public.admin_list_users(null, 10)')).rejects.toThrow()
  })

  it('lists users with plan and usage for admins only', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.admin, 'boss@example.com')
    await signUp(db, uid.alice, 'alice@example.com')
    await promote(db, uid.admin)
    await asUser(db, uid.admin)

    const rows = await db.query<{ email: string; plan: string }>(
      "select email, plan from public.admin_list_users('alice', 10)",
    )
    expect(rows.rows).toHaveLength(1)
    expect(rows.rows[0]).toMatchObject({ email: 'alice@example.com', plan: 'free' })
  })

  it('will not let an admin demote themselves out of the console', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.admin, 'boss@example.com')
    await promote(db, uid.admin)
    await asUser(db, uid.admin)
    await expect(db.query("select public.admin_set_role($1, 'user')", [uid.admin])).rejects.toThrow(/demote/)
  })
})
