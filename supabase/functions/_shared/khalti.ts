export interface KhaltiConfig {
  secretKey: string
  baseUrl: string
}

export interface KhaltiOrder {
  amountNpr: number
  returnUrl: string
  websiteUrl: string
  purchaseOrderId: string
  purchaseOrderName: string
  customer: { name?: string | null; email?: string | null; phone?: string | null }
}

export interface KhaltiInitiateResult {
  pidx: string
  paymentUrl: string
  raw: unknown
}

export interface KhaltiLookupResult {
  pidx: string
  status: string
  totalAmountPaisa: number
  transactionId: string | null
  raw: unknown
}

export class PaymentError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
    this.name = 'PaymentError'
  }
}

const TIMEOUT_MS = 20000

function withSlash(base: string): string {
  return base.endsWith('/') ? base : `${base}/`
}

async function post(cfg: KhaltiConfig, path: string, body: unknown, fetchImpl: typeof fetch): Promise<any> {
  if (!cfg.secretKey) throw new PaymentError('not_configured', 'Khalti merchant key is not configured')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetchImpl(`${withSlash(cfg.baseUrl)}${path}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Key ${cfg.secretKey}`,
      },
      body: JSON.stringify(body),
    })
    const text = await res.text()
    let payload: any = null
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { raw: text }
    }
    if (!res.ok) {
      const detail =
        payload?.error_key || payload?.detail || payload?.message || payload?.raw || `HTTP ${res.status}`
      throw new PaymentError('provider_error', `Khalti refused the request: ${String(detail).slice(0, 300)}`)
    }
    return payload
  } catch (err) {
    if (err instanceof PaymentError) throw err
    const message = (err as Error)?.name === 'AbortError' ? 'Khalti did not respond in time' : String((err as Error)?.message)
    throw new PaymentError('network', message)
  } finally {
    clearTimeout(timer)
  }
}

export async function khaltiInitiate(
  cfg: KhaltiConfig,
  order: KhaltiOrder,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<KhaltiInitiateResult> {
  const payload = await post(
    cfg,
    'epayment/initiate/',
    {
      return_url: order.returnUrl,
      website_url: order.websiteUrl,
      amount: Math.round(order.amountNpr * 100),
      purchase_order_id: order.purchaseOrderId,
      purchase_order_name: order.purchaseOrderName.slice(0, 100),
      customer_info: {
        name: order.customer.name ?? 'ZOOBI user',
        email: order.customer.email ?? undefined,
        phone: order.customer.phone ?? undefined,
      },
    },
    fetchImpl,
  )
  if (!payload?.pidx || !payload?.payment_url) {
    throw new PaymentError('provider_error', 'Khalti did not return a payment link')
  }
  return { pidx: String(payload.pidx), paymentUrl: String(payload.payment_url), raw: payload }
}

export async function khaltiLookup(
  cfg: KhaltiConfig,
  pidx: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<KhaltiLookupResult> {
  const payload = await post(cfg, 'epayment/lookup/', { pidx }, fetchImpl)
  return {
    pidx: String(payload?.pidx ?? pidx),
    status: String(payload?.status ?? 'Unknown'),
    totalAmountPaisa: Number(payload?.total_amount ?? 0),
    transactionId: payload?.transaction_id ? String(payload.transaction_id) : null,
    raw: payload,
  }
}

/**
 * A payment only counts when the provider itself says Completed and the amount
 * matches what we asked for. A frontend redirect proves nothing.
 */
export function assertKhaltiPaid(lookup: KhaltiLookupResult, expectedPaisa: number): void {
  if (lookup.status !== 'Completed') {
    throw new PaymentError('not_paid', `Khalti status is ${lookup.status}`)
  }
  if (!Number.isFinite(lookup.totalAmountPaisa) || lookup.totalAmountPaisa !== expectedPaisa) {
    throw new PaymentError(
      'amount_mismatch',
      `Khalti amount ${lookup.totalAmountPaisa} does not match expected ${expectedPaisa}`,
    )
  }
  if (!lookup.transactionId) {
    throw new PaymentError('missing_transaction', 'Khalti did not return a transaction id')
  }
}
