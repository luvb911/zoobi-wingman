import { createHmac } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import {
  assertKhaltiPaid,
  khaltiInitiate,
  khaltiLookup,
  PaymentError,
} from '../../supabase/functions/_shared/khalti.ts'
import {
  assertEsewaPaid,
  buildEsewaForm,
  decodeEsewaCallback,
  esewaSignature,
  verifyEsewaCallback,
} from '../../supabase/functions/_shared/esewa.ts'
import { findPlan, formatNpr, nprToPaisa, PricingError, readPricing } from '../../supabase/functions/_shared/plans.ts'

const khaltiCfg = { secretKey: 'live-secret', baseUrl: 'https://khalti.example.com/api/v2' }

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

describe('khalti', () => {
  it('initiates in paisa with the merchant key header', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ pidx: 'pidx_123', payment_url: 'https://pay.khalti/x' })) as unknown as typeof fetch
    const out = await khaltiInitiate(
      khaltiCfg,
      {
        amountNpr: 249,
        returnUrl: 'https://app/return',
        websiteUrl: 'https://app',
        purchaseOrderId: 'order-1',
        purchaseOrderName: 'ZOOBI Premium Monthly',
        customer: { name: 'Sita', email: 'sita@example.com' },
      },
      fetchImpl,
    )
    expect(out).toEqual({ pidx: 'pidx_123', paymentUrl: 'https://pay.khalti/x', raw: expect.anything() })
    const [url, init] = (fetchImpl as any).mock.calls[0]
    expect(url).toBe('https://khalti.example.com/api/v2/epayment/initiate/')
    expect(init.headers.authorization).toBe('Key live-secret')
    expect(JSON.parse(init.body).amount).toBe(24900)
  })

  it('surfaces a provider refusal as a payment error', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ error_key: 'validation_error', detail: 'bad amount' }, 400)) as unknown as typeof fetch
    await expect(
      khaltiInitiate(khaltiCfg, {
        amountNpr: 1, returnUrl: 'r', websiteUrl: 'w', purchaseOrderId: 'o', purchaseOrderName: 'n', customer: {},
      }, fetchImpl),
    ).rejects.toBeInstanceOf(PaymentError)
  })

  it('refuses to run without a configured key', async () => {
    await expect(
      khaltiInitiate({ secretKey: '', baseUrl: 'x' }, {
        amountNpr: 1, returnUrl: 'r', websiteUrl: 'w', purchaseOrderId: 'o', purchaseOrderName: 'n', customer: {},
      }),
    ).rejects.toMatchObject({ code: 'not_configured' })
  })

  it('maps a lookup and only accepts Completed at the exact amount', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ pidx: 'pidx_123', status: 'Completed', total_amount: 24900, transaction_id: 'txn_1' }),
    ) as unknown as typeof fetch
    const lookup = await khaltiLookup(khaltiCfg, 'pidx_123', fetchImpl)
    expect(lookup).toMatchObject({ status: 'Completed', totalAmountPaisa: 24900, transactionId: 'txn_1' })
    expect(() => assertKhaltiPaid(lookup, 24900)).not.toThrow()
  })

  it('rejects a pending payment, a wrong amount and a missing transaction', () => {
    expect(() => assertKhaltiPaid({ pidx: 'p', status: 'Pending', totalAmountPaisa: 24900, transactionId: 't', raw: {} }, 24900)).toThrow(
      /status is Pending/,
    )
    expect(() => assertKhaltiPaid({ pidx: 'p', status: 'Completed', totalAmountPaisa: 100, transactionId: 't', raw: {} }, 24900)).toThrow(
      /does not match/,
    )
    expect(() => assertKhaltiPaid({ pidx: 'p', status: 'Completed', totalAmountPaisa: 24900, transactionId: null, raw: {} }, 24900)).toThrow(
      /transaction id/,
    )
  })
})

describe('esewa', () => {
  const cfg = {
    productCode: 'EPAYTEST',
    secretKey: '8gBm/:&EnhH.1/q',
    formUrl: 'https://epay.esewa.com.np/api/epay/main/v2/form',
    statusUrl: 'https://rc.esewa.com.np/api/epay/transaction/status/',
  }

  it('produces the documented HMAC-SHA256 base64 signature', async () => {
    const message = 'total_amount=249.00,transaction_uuid=abc-123,product_code=EPAYTEST'
    const expected = createHmac('sha256', cfg.secretKey).update(message).digest('base64')
    expect(await esewaSignature(cfg.secretKey, message)).toBe(expected)
  })

  it('builds the signed form with NPR amount and correct field order', async () => {
    const form = await buildEsewaForm(cfg, {
      amountNpr: 249,
      transactionUuid: 'abc-123',
      successUrl: 'https://app/success',
      failureUrl: 'https://app/failure',
    })
    expect(form.action).toBe(cfg.formUrl)
    expect(form.fields.total_amount).toBe('249.00')
    expect(form.fields.signed_field_names).toBe('total_amount,transaction_uuid,product_code')
    const expected = createHmac('sha256', cfg.secretKey)
      .update('total_amount=249.00,transaction_uuid=abc-123,product_code=EPAYTEST')
      .digest('base64')
    expect(form.fields.signature).toBe(expected)
  })

  it('verifies a genuine callback and rejects a tampered one', async () => {
    const fields: Record<string, string> = {
      transaction_code: '0ABC',
      status: 'COMPLETE',
      total_amount: '249.00',
      transaction_uuid: 'abc-123',
      product_code: 'EPAYTEST',
      signed_field_names: 'transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names',
    }
    const message = `${fields.transaction_code},${fields.status},${fields.total_amount},${fields.transaction_uuid},${fields.product_code},${fields.signed_field_names}`
    fields.signature = createHmac('sha256', cfg.secretKey).update(message).digest('base64')

    const encoded = Buffer.from(JSON.stringify(fields)).toString('base64')
    const decoded = decodeEsewaCallback(encoded)
    expect(await verifyEsewaCallback(cfg, decoded)).toEqual({ ok: true })

    const tampered = { ...decoded, total_amount: '1.00' }
    expect((await verifyEsewaCallback(cfg, tampered)).ok).toBe(false)
    expect((await verifyEsewaCallback(cfg, { ...decoded, signature: undefined })).reason).toBe('missing_signature')
  })

  it('rejects an undecodable callback', () => {
    expect(() => decodeEsewaCallback('!!!not-base64!!!')).toThrow(PaymentError)
  })

  it('accepts only a COMPLETE status at the expected amount', () => {
    expect(() =>
      assertEsewaPaid({ status: 'COMPLETE', refId: 'r', raw: { total_amount: 249 } }, '249.00'),
    ).not.toThrow()
    expect(() => assertEsewaPaid({ status: 'PENDING', refId: null, raw: {} }, '249.00')).toThrow(/status is PENDING/)
    expect(() => assertEsewaPaid({ status: 'COMPLETE', refId: 'r', raw: { total_amount: 1 } }, '249.00')).toThrow(/does not match/)
  })
})

describe('pricing config', () => {
  const raw = {
    currency: 'NPR',
    is_draft: true,
    plans: [
      { id: 'premium_monthly', label: 'Monthly', amount_npr: 249, days: 30 },
      { id: 'premium_yearly', label: 'Yearly', amount_npr: 1999, days: 365, badge: 'Best value' },
    ],
  }

  it('reads editable NPR plans', () => {
    const pricing = readPricing(raw)
    expect(pricing.currency).toBe('NPR')
    expect(pricing.plans).toHaveLength(2)
    expect(findPlan(pricing, 'premium_yearly').amountNpr).toBe(1999)
  })

  it('rejects an unknown or empty plan set', () => {
    expect(() => findPlan(readPricing(raw), 'premium_weekly')).toThrow(PricingError)
    expect(() => readPricing({ plans: [] })).toThrow(PricingError)
  })

  it('converts NPR to paisa without floating point drift', () => {
    expect(nprToPaisa(249)).toBe(24900)
    expect(nprToPaisa(249.5)).toBe(24950)
    expect(formatNpr(1999)).toBe('NPR 1,999')
  })
})
