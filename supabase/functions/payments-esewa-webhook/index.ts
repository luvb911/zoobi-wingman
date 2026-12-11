import { assertEsewaPaid, esewaStatusLookup } from '../_shared/esewa.ts'
import { json, preflight } from '../_shared/http.ts'
import { findPlan, readPricing } from '../_shared/plans.ts'
import { env, readSetting, recordEvent, serviceClient } from '../_shared/server.ts'

/**
 * eSewa ePay v2 reports results by redirect, not by a signed webhook. This endpoint
 * is the reconciliation path for "user paid but never came back": it is idempotent
 * and activates only after the eSewa status API says COMPLETE.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ ok: false }, 405)

  const service = serviceClient()
  try {
    const body = await req.json().catch(() => ({}))
    const transactionUuid = String(body?.transaction_uuid ?? body?.transactionUuid ?? '')
    if (!transactionUuid) return json({ ok: true, ignored: 'no transaction_uuid' })

    const { data: pending } = await service
      .from('payment_records')
      .select('user_id, plan_id, amount')
      .eq('provider', 'esewa')
      .eq('transaction_id', transactionUuid)
      .maybeSingle()
    if (!pending) return json({ ok: true, ignored: 'unknown transaction' })

    const cfg = {
      productCode: env('ESEWA_PRODUCT_CODE'),
      secretKey: env('ESEWA_SECRET_KEY'),
      formUrl: env('ESEWA_FORM_URL', 'https://epay.esewa.com.np/api/epay/main/v2/form'),
      statusUrl: env('ESEWA_STATUS_URL', 'https://rc.esewa.com.np/api/epay/transaction/status/'),
    }
    const amountString = Number(pending.amount).toFixed(2)
    const status = await esewaStatusLookup(cfg, { totalAmount: amountString, transactionUuid })
    assertEsewaPaid(status, amountString)

    const pricing = readPricing(await readSetting('pricing'))
    const plan = findPlan(pricing, pending.plan_id)

    const { data, error } = await service.rpc('activate_subscription', {
      p_user: pending.user_id,
      p_provider: 'esewa',
      p_transaction_id: status.refId ?? transactionUuid,
      p_plan_id: plan.id,
      p_amount: Number(pending.amount),
      p_days: plan.days,
      p_provider_payment_id: transactionUuid,
      p_raw: status.raw,
    })
    if (error) throw new Error(error.message)
    return json({ ok: true, subscription: data })
  } catch (err) {
    await recordEvent('error', 'payments-esewa-webhook', String((err as Error)?.message))
    return json({ ok: false }, 200)
  }
})
