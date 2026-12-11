import { assertEsewaPaid, buildEsewaForm, decodeEsewaCallback, esewaStatusLookup, verifyEsewaCallback } from '../_shared/esewa.ts'
import { PaymentError } from '../_shared/khalti.ts'
import { errorResponse, json, preflight } from '../_shared/http.ts'
import { findPlan, PricingError, readPricing } from '../_shared/plans.ts'
import { env, readSetting, recordEvent, requireUser, serviceClient } from '../_shared/server.ts'

function esewaConfig() {
  return {
    productCode: env('ESEWA_PRODUCT_CODE'),
    secretKey: env('ESEWA_SECRET_KEY'),
    formUrl: env('ESEWA_FORM_URL', 'https://epay.esewa.com.np/api/epay/main/v2/form'),
    statusUrl: env('ESEWA_STATUS_URL', 'https://rc.esewa.com.np/api/epay/transaction/status/'),
  }
}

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
      const transactionUuid = crypto.randomUUID()

      const { error } = await service.from('payment_records').insert({
        user_id: user.id,
        provider: 'esewa',
        transaction_id: transactionUuid,
        plan_id: plan.id,
        amount: plan.amountNpr,
        currency: 'NPR',
        status: 'pending',
        raw: { transaction_uuid: transactionUuid, plan_id: plan.id },
      })
      if (error) throw new Error(error.message)

      const form = await buildEsewaForm(esewaConfig(), {
        amountNpr: plan.amountNpr,
        transactionUuid,
        successUrl: appUrl('/upgrade/return?provider=esewa'),
        failureUrl: appUrl('/upgrade?status=failed'),
      })
      return json({ action: form.action, fields: form.fields, amountNpr: plan.amountNpr, planId: plan.id })
    }

    if (action === 'verify') {
      const raw = String(body?.data ?? '')
      if (!raw) return errorResponse('invalid_request', 400)

      const fields = decodeEsewaCallback(raw)
      const signature = await verifyEsewaCallback(esewaConfig(), fields)
      if (!signature.ok) {
        await recordEvent('warn', 'payments-esewa', `callback rejected: ${signature.reason}`, { userId: user.id })
        return errorResponse('server_error', 400, { detail: signature.reason })
      }

      const transactionUuid = String(fields.transaction_uuid ?? '')
      const { data: pending } = await service
        .from('payment_records')
        .select('user_id, plan_id, amount')
        .eq('provider', 'esewa')
        .eq('transaction_id', transactionUuid)
        .maybeSingle()
      if (!pending || pending.user_id !== user.id) return errorResponse('invalid_request', 404)

      const pricing = readPricing(await readSetting('pricing'))
      const plan = findPlan(pricing, pending.plan_id)
      const amountString = Number(pending.amount).toFixed(2)

      // Signature proves the redirect is genuine; the status API proves the money moved.
      const status = await esewaStatusLookup(esewaConfig(), { totalAmount: amountString, transactionUuid })
      assertEsewaPaid(status, amountString)

      const { data, error } = await service.rpc('activate_subscription', {
        p_user: user.id,
        p_provider: 'esewa',
        p_transaction_id: status.refId ?? transactionUuid,
        p_plan_id: plan.id,
        p_amount: Number(pending.amount),
        p_days: plan.days,
        p_provider_payment_id: transactionUuid,
        p_raw: status.raw,
      })
      if (error) throw new Error(error.message)
      return json({ status: 'COMPLETE', activated: true, subscription: data })
    }

    return errorResponse('invalid_request', 400)
  } catch (err) {
    if (err instanceof PricingError) return errorResponse(err.code, 400)
    if (err instanceof PaymentError) {
      await recordEvent('error', 'payments-esewa', err.message, { userId: user.id, code: err.code })
      if (err.code === 'not_configured') return errorResponse('not_configured', 503, { detail: err.code })
      return json({ activated: false, status: 'PENDING', message: err.message, detail: err.code }, 200)
    }
    await recordEvent('error', 'payments-esewa', String((err as Error)?.message), { userId: user.id })
    return errorResponse('server_error', 500)
  }
})
