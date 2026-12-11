import { assertKhaltiPaid, khaltiLookup } from '../_shared/khalti.ts'
import { json, preflight } from '../_shared/http.ts'
import { findPlan, nprToPaisa, readPricing } from '../_shared/plans.ts'
import { env, readSetting, recordEvent, serviceClient } from '../_shared/server.ts'

/**
 * Khalti calls this when a payment settles. The payload is treated as a hint only:
 * activation always requires our own server-to-server lookup.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ ok: false }, 405)

  const service = serviceClient()
  try {
    const body = await req.json().catch(() => ({}))
    const pidx = String(body?.pidx ?? '')
    if (!pidx) return json({ ok: true, ignored: 'no pidx' })

    const { data: pending } = await service
      .from('payment_records')
      .select('user_id, plan_id, amount, status')
      .eq('provider', 'khalti')
      .eq('provider_payment_id', pidx)
      .maybeSingle()
    if (!pending) return json({ ok: true, ignored: 'unknown pidx' })

    const lookup = await khaltiLookup(
      { secretKey: env('KHALTI_SECRET_KEY'), baseUrl: env('KHALTI_BASE_URL', 'https://a.khalti.com/api/v2') },
      pidx,
    )
    if (lookup.status !== 'Completed') return json({ ok: true, status: lookup.status })

    const pricing = readPricing(await readSetting('pricing'))
    const plan = findPlan(pricing, pending.plan_id)
    assertKhaltiPaid(lookup, nprToPaisa(Number(pending.amount)))

    const { data, error } = await service.rpc('activate_subscription', {
      p_user: pending.user_id,
      p_provider: 'khalti',
      p_transaction_id: lookup.transactionId,
      p_plan_id: plan.id,
      p_amount: Number(pending.amount),
      p_days: plan.days,
      p_provider_payment_id: pidx,
      p_raw: lookup.raw,
    })
    if (error) throw new Error(error.message)
    return json({ ok: true, subscription: data })
  } catch (err) {
    await recordEvent('error', 'payments-khalti-webhook', String((err as Error)?.message))
    return json({ ok: false }, 200)
  }
})
