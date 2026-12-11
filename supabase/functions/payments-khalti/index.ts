import { assertKhaltiPaid, khaltiInitiate, khaltiLookup, PaymentError } from '../_shared/khalti.ts'
import { errorResponse, json, preflight } from '../_shared/http.ts'
import { findPlan, nprToPaisa, PricingError, readPricing } from '../_shared/plans.ts'
import { env, readSetting, recordEvent, requireUser, serviceClient } from '../_shared/server.ts'

function appUrl(path: string): string {
  const base = env('APP_URL', 'https://luvb911.github.io/zoobi-wingman')
  return `${base.replace(/\/+$/, '')}/#${path}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return errorResponse('server_error', 405)

  let user
  try {
    user = await requireUser(req)
  } catch {
    return errorResponse('unauthenticated', 401)
  }

  const body = await req.json().catch(() => ({}))
  const action = String(body?.action ?? '')
  const service = serviceClient()

  try {
    if (action === 'initiate') {
      const pricing = readPricing(await readSetting('pricing'))
      const plan = findPlan(pricing, body?.planId)
      const orderId = crypto.randomUUID()

      // The amount is recorded server-side first; verification reads it back from here.
      const { error } = await service.from('payment_records').insert({
        user_id: user.id,
        provider: 'khalti',
        transaction_id: orderId,
        plan_id: plan.id,
        amount: plan.amountNpr,
        currency: 'NPR',
        status: 'pending',
        raw: { purchase_order_id: orderId, plan_id: plan.id },
      })
      if (error) throw new Error(error.message)

      const initiated = await khaltiInitiate(
        { secretKey: env('KHALTI_SECRET_KEY'), baseUrl: env('KHALTI_BASE_URL', 'https://a.khalti.com/api/v2') },
        {
          amountNpr: plan.amountNpr,
          returnUrl: appUrl('/upgrade/return?provider=khalti'),
          websiteUrl: appUrl('/'),
          purchaseOrderId: orderId,
          purchaseOrderName: `ZOOBI Premium ${plan.label}`,
          customer: { name: null, email: user.email },
        },
      )

      await service
        .from('payment_records')
        .update({ provider_payment_id: initiated.pidx, raw: { purchase_order_id: orderId, pidx: initiated.pidx } })
        .eq('provider', 'khalti')
        .eq('transaction_id', orderId)

      return json({ paymentUrl: initiated.paymentUrl, pidx: initiated.pidx, amountNpr: plan.amountNpr, planId: plan.id })
    }

    if (action === 'verify') {
      const pidx = String(body?.pidx ?? '')
      if (!pidx) return errorResponse('invalid_request', 400)

      const { data: pending } = await service
        .from('payment_records')
        .select('transaction_id, plan_id, amount, user_id, status')
        .eq('provider', 'khalti')
        .eq('provider_payment_id', pidx)
        .maybeSingle()
      if (!pending || pending.user_id !== user.id) return errorResponse('invalid_request', 404)

      const lookup = await khaltiLookup(
        { secretKey: env('KHALTI_SECRET_KEY'), baseUrl: env('KHALTI_BASE_URL', 'https://a.khalti.com/api/v2') },
        pidx,
      )

      if (lookup.status !== 'Completed') {
        return json({ status: lookup.status, activated: false, message: 'Payment is not complete yet.' }, 200)
      }

      const pricing = readPricing(await readSetting('pricing'))
      const plan = findPlan(pricing, pending.plan_id)
      assertKhaltiPaid(lookup, nprToPaisa(Number(pending.amount)))

      const { data, error } = await service.rpc('activate_subscription', {
        p_user: user.id,
        p_provider: 'khalti',
        p_transaction_id: lookup.transactionId,
        p_plan_id: plan.id,
        p_amount: Number(pending.amount),
        p_days: plan.days,
        p_provider_payment_id: pidx,
        p_raw: lookup.raw,
      })
      if (error) throw new Error(error.message)

      return json({ status: 'Completed', activated: true, subscription: data })
    }

    return errorResponse('invalid_request', 400)
  } catch (err) {
    if (err instanceof PricingError) return errorResponse(err.code, 400)
    if (err instanceof PaymentError) {
      await recordEvent('error', 'payments-khalti', err.message, { userId: user.id, code: err.code })
      return errorResponse(err.code === 'not_configured' ? 'not_configured' : 'server_error', err.code === 'not_configured' ? 503 : 502, {
        detail: err.code,
      })
    }
    await recordEvent('error', 'payments-khalti', String((err as Error)?.message), { userId: user.id })
    return errorResponse('server_error', 500)
  }
})
