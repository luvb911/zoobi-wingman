import { describe, expect, it } from 'vitest'
import { makeDb, uid, asUser, asService, signUp } from './helpers.ts'

describe('migrations', () => {
  it('apply cleanly in order', async () => {
    const { files } = await makeDb()
    expect(files.length).toBeGreaterThanOrEqual(8)
  })

  it('creates a profile for every new auth user', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    const r = await db.query<{ email: string; display_name: string; role: string }>(
      'select email, display_name, role from public.profiles where id = $1',
      [uid.alice],
    )
    expect(r.rows[0]).toEqual({ email: 'alice@example.com', display_name: 'alice', role: 'user' })
  })
})

describe('quota', () => {
  it('gives a free user exactly 3 screenshot generations a day', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)

    const outcomes: string[] = []
    for (let i = 0; i < 4; i++) {
      const r = await db.query<{ outcome: string; used: number }>(
        `select outcome, used from public.reserve_generation('screenshot', $1)`,
        [`req-000000${i}`],
      )
      outcomes.push(r.rows[0].outcome)
    }
    expect(outcomes).toEqual(['reserved', 'reserved', 'reserved', 'quota_exceeded'])
  })

  it('never charges twice for the same request id', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)

    const first = await db.query<{ outcome: string; used: number }>(
      `select outcome, used from public.reserve_generation('pickup', 'same-request-id')`,
    )
    const second = await db.query<{ outcome: string; used: number }>(
      `select outcome, used from public.reserve_generation('pickup', 'same-request-id')`,
    )
    expect(first.rows[0]).toMatchObject({ outcome: 'reserved', used: 1 })
    expect(second.rows[0]).toMatchObject({ outcome: 'duplicate', used: 1 })
  })

  it('refunds the unit when the generation fails, and is idempotent', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)

    await db.query(`select * from public.reserve_generation('screenshot', 'fail-once')`)
    const failed = await db.query<{ finalize_generation: string }>(
      `select public.finalize_generation('fail-once', 'failed')`,
    )
    expect(failed.rows[0].finalize_generation).toBe('ok')

    const usage = await db.query<{ usage_count: number }>(
      'select usage_count from public.usage_records where user_id = $1',
      [uid.alice],
    )
    expect(usage.rows[0].usage_count).toBe(0)

    const again = await db.query<{ finalize_generation: string }>(
      `select public.finalize_generation('fail-once', 'failed')`,
    )
    expect(again.rows[0].finalize_generation).toBe('noop')

    const usage2 = await db.query<{ usage_count: number }>(
      'select usage_count from public.usage_records where user_id = $1',
      [uid.alice],
    )
    expect(usage2.rows[0].usage_count).toBe(0)
  })

  it('records history only on success', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)
    await db.query(`select * from public.reserve_generation('screenshot', 'ok-request')`)
    await db.query(
      `select public.finalize_generation('ok-request', 'succeeded', 'nepanglish', array['flirty','funny']::public.texting_vibe[], 'gpt-4o-mini')`,
    )
    const h = await db.query<{ feature: string; language: string; texting_vibe: string }>(
      'select feature, language, texting_vibe::text as texting_vibe from public.generation_history',
    )
    expect(h.rows[0]).toMatchObject({ feature: 'screenshot', language: 'nepanglish' })
    expect(h.rows[0].texting_vibe).toBe('{flirty,funny}')
  })

  it('refuses the premium-only manual feature to a free user', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)
    const r = await db.query<{ outcome: string }>(
      `select outcome from public.reserve_generation('manual', 'manual-attempt')`,
    )
    expect(r.rows[0].outcome).toBe('premium_required')
  })

  it('lets a verified payment unlock manual generation, and applies premium limits', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')

    const activated = await db.query<{ activate_subscription: any }>(
      `select public.activate_subscription($1, 'khalti', 'khalti-txn-1', 'premium_monthly', 249, 30, 'pidx-1', '{}'::jsonb)`,
      [uid.alice],
    )
    expect(activated.rows[0].activate_subscription.result).toBe('activated')

    await asUser(db, uid.alice)
    const plan = await db.query<{ current_plan: string }>('select public.current_plan()')
    expect(plan.rows[0].current_plan).toBe('premium')

    const r = await db.query<{ outcome: string; daily_limit: number }>(
      `select outcome, daily_limit from public.reserve_generation('manual', 'manual-premium')`,
    )
    expect(r.rows[0]).toMatchObject({ outcome: 'reserved', daily_limit: 100 })
  })

  it('does not double-activate on a replayed provider transaction', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asService(db)
    const a = await db.query<{ activate_subscription: any }>(
      `select public.activate_subscription($1, 'esewa', 'esewa-ref-9', 'premium_monthly', 249, 30)`,
      [uid.alice],
    )
    const b = await db.query<{ activate_subscription: any }>(
      `select public.activate_subscription($1, 'esewa', 'esewa-ref-9', 'premium_monthly', 249, 30)`,
      [uid.alice],
    )
    expect(a.rows[0].activate_subscription.result).toBe('activated')
    expect(b.rows[0].activate_subscription.result).toBe('already_processed')

    const subs = await db.query<{ count: string }>(
      `select count(*)::text from public.subscriptions where user_id = $1 and status = 'active'`,
      [uid.alice],
    )
    expect(subs.rows[0].count).toBe('1')
  })

  it('lets the service role, and only the service role, grant Premium', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')

    // A signed-in browser cannot call the money function at all.
    await asUser(db, uid.alice)
    await expect(
      db.query(`select public.activate_subscription($1, 'khalti', 'self-grant', 'premium_monthly', 1, 30)`, [uid.alice]),
    ).rejects.toThrow()

    // The service role can.
    await asService(db)
    await db.exec('set role service_role')
    const r = await db.query<{ activate_subscription: any }>(
      `select public.activate_subscription($1, 'khalti', 'svc-grant', 'premium_monthly', 249, 30)`,
      [uid.alice],
    )
    expect(r.rows[0].activate_subscription.result).toBe('activated')
  })

  it('expires premium when the paid period ends', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asService(db)
    await db.query(
      `insert into public.subscriptions (user_id, plan, status, current_period_start, current_period_end)
       values ($1, 'premium', 'active', now() - interval '40 days', now() - interval '1 day')`,
      [uid.alice],
    )
    const r = await db.query<{ plan_of: string }>(`select public.plan_of($1)`, [uid.alice])
    expect(r.rows[0].plan_of).toBe('free')
  })
})

describe('row level security', () => {
  it('hides other users rows', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await signUp(db, uid.bob, 'bob@example.com')

    await asUser(db, uid.alice)
    await db.query(`select * from public.reserve_generation('screenshot', 'alice-req-1')`)

    await asUser(db, uid.bob)
    const profiles = await db.query('select id from public.profiles')
    const usage = await db.query('select id from public.usage_records')
    expect(profiles.rows).toHaveLength(1)
    expect(usage.rows).toHaveLength(0)
  })

  it('stops a user from promoting themselves to admin', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)
    await expect(
      db.query(`update public.profiles set role = 'admin' where id = $1`, [uid.alice]),
    ).rejects.toThrow()
  })

  it('stops a user from writing their own quota or payments', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)
    await expect(
      db.query(
        `insert into public.usage_records (user_id, feature, usage_count) values ($1, 'screenshot', 0)`,
        [uid.alice],
      ),
    ).rejects.toThrow()
    await expect(
      db.query(
        `insert into public.payment_records (user_id, provider, transaction_id, plan_id, amount)
         values ($1, 'khalti', 'fake', 'premium_monthly', 249)`,
        [uid.alice],
      ),
    ).rejects.toThrow()
    await expect(
      db.query(
        `insert into public.subscriptions (user_id, plan, status) values ($1, 'premium', 'active')`,
        [uid.alice],
      ),
    ).rejects.toThrow()
  })

  it('lets the marketing site read pricing but not the AI config', async () => {
    const { db } = await makeDb()
    await asUser(db, null, 'anon')
    const pricing = await db.query(`select setting_key from public.app_settings`)
    const keys = pricing.rows.map((r: any) => r.setting_key)
    expect(keys).toContain('pricing')
    expect(keys).not.toContain('ai')
  })

  it('keeps admin functions closed to normal users', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await asUser(db, uid.alice)
    await expect(db.query('select public.admin_stats()')).rejects.toThrow()
  })

  it('lets an admin read aggregate stats', async () => {
    const { db } = await makeDb()
    await signUp(db, uid.alice, 'alice@example.com')
    await signUp(db, uid.admin, 'admin@example.com')
    await asService(db)
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [uid.admin])
    await asUser(db, uid.admin)
    const r = await db.query<{ admin_stats: any }>('select public.admin_stats()')
    expect(r.rows[0].admin_stats.users_total).toBe(2)
    expect(r.rows[0].admin_stats.users_free).toBe(2)
  })
})
