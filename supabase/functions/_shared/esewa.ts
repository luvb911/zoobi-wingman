import { PaymentError } from './khalti.ts'

export interface EsewaConfig {
  productCode: string
  secretKey: string
  formUrl: string
  statusUrl: string
}

export interface EsewaOrder {
  amountNpr: number
  transactionUuid: string
  successUrl: string
  failureUrl: string
}

const encoder = new TextEncoder()

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return globalThis.btoa(binary)
}

function fromBase64(value: string): string {
  return globalThis.atob(value)
}

export async function esewaSignature(secretKey: string, message: string): Promise<string> {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secretKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(message))
  return toBase64(new Uint8Array(signature))
}

/** eSewa signs "total_amount=..,transaction_uuid=..,product_code=.." exactly as sent. */
export function esewaRequestMessage(order: { totalAmount: string; transactionUuid: string; productCode: string }): string {
  return `total_amount=${order.totalAmount},transaction_uuid=${order.transactionUuid},product_code=${order.productCode}`
}

export async function buildEsewaForm(cfg: EsewaConfig, order: EsewaOrder) {
  if (!cfg.productCode || !cfg.secretKey) {
    throw new PaymentError('not_configured', 'eSewa product code or secret key is not configured')
  }
  const totalAmount = order.amountNpr.toFixed(2)
  const signature = await esewaSignature(
    cfg.secretKey,
    esewaRequestMessage({ totalAmount, transactionUuid: order.transactionUuid, productCode: cfg.productCode }),
  )
  return {
    action: cfg.formUrl,
    fields: {
      amount: totalAmount,
      tax_amount: '0',
      total_amount: totalAmount,
      transaction_uuid: order.transactionUuid,
      product_code: cfg.productCode,
      product_service_charge: '0',
      product_delivery_charge: '0',
      success_url: order.successUrl,
      failure_url: order.failureUrl,
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature,
    },
  }
}

export interface EsewaCallbackFields {
  transaction_code?: string
  status?: string
  total_amount?: string
  transaction_uuid?: string
  product_code?: string
  signed_field_names?: string
  signature?: string
  [key: string]: string | undefined
}

export function decodeEsewaCallback(data: string): EsewaCallbackFields {
  try {
    const json = fromBase64(data)
    const parsed = JSON.parse(json)
    if (!parsed || typeof parsed !== 'object') throw new Error('not an object')
    const fields: EsewaCallbackFields = {}
    for (const [k, v] of Object.entries(parsed)) fields[k] = String(v)
    return fields
  } catch {
    throw new PaymentError('bad_callback', 'eSewa callback payload could not be decoded')
  }
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Verifies the HMAC eSewa sends back, over the field order it declares. */
export async function verifyEsewaCallback(
  cfg: EsewaConfig,
  fields: EsewaCallbackFields,
): Promise<{ ok: boolean; reason?: string }> {
  const signedFieldNames = fields.signed_field_names
  if (!signedFieldNames || !fields.signature) return { ok: false, reason: 'missing_signature' }

  const names = signedFieldNames.split(',').map((n) => n.trim())
  const message = names.map((name) => fields[name] ?? '').join(',')
  const expected = await esewaSignature(cfg.secretKey, message)
  if (!timingSafeEqual(expected, fields.signature)) return { ok: false, reason: 'signature_mismatch' }
  return { ok: true }
}

export interface EsewaStatusResult {
  status: string
  refId: string | null
  raw: unknown
}

/** Server-to-server truth: what eSewa says about the transaction itself. */
export async function esewaStatusLookup(
  cfg: EsewaConfig,
  params: { totalAmount: string; transactionUuid: string },
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<EsewaStatusResult> {
  if (!cfg.productCode) throw new PaymentError('not_configured', 'eSewa product code is not configured')
  const url = new URL(cfg.statusUrl)
  url.searchParams.set('product_code', cfg.productCode)
  url.searchParams.set('total_amount', params.totalAmount)
  url.searchParams.set('transaction_uuid', params.transactionUuid)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const res = await fetchImpl(url.toString(), { method: 'GET', signal: controller.signal })
    const text = await res.text()
    let payload: any = null
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { raw: text }
    }
    if (!res.ok) {
      throw new PaymentError('provider_error', `eSewa status lookup failed: HTTP ${res.status}`)
    }
    return {
      status: String(payload?.status ?? 'UNKNOWN'),
      refId: payload?.ref_id ? String(payload.ref_id) : null,
      raw: payload,
    }
  } catch (err) {
    if (err instanceof PaymentError) throw err
    const message = (err as Error)?.name === 'AbortError' ? 'eSewa did not respond in time' : String((err as Error)?.message)
    throw new PaymentError('network', message)
  } finally {
    clearTimeout(timer)
  }
}

export function assertEsewaPaid(status: EsewaStatusResult, expectedAmount: string): void {
  if (status.status !== 'COMPLETE') {
    throw new PaymentError('not_paid', `eSewa status is ${status.status}`)
  }
  const raw = status.raw as any
  const amount = raw?.total_amount != null ? Number(raw.total_amount) : NaN
  if (!Number.isFinite(amount) || Math.abs(amount - Number(expectedAmount)) > 0.01) {
    throw new PaymentError('amount_mismatch', `eSewa amount ${raw?.total_amount} does not match ${expectedAmount}`)
  }
}
