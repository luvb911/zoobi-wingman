export interface PricingPlan {
  id: string
  label: string
  amountNpr: number
  days: number
  badge?: string
}

export interface Pricing {
  currency: 'NPR'
  isDraft: boolean
  plans: PricingPlan[]
}

export class PricingError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
    this.name = 'PricingError'
  }
}

export function readPricing(raw: unknown): Pricing {
  const source = (raw ?? {}) as any
  const plans: PricingPlan[] = Array.isArray(source.plans)
    ? source.plans
        .filter((p: any) => p && typeof p.id === 'string' && Number(p.amount_npr) > 0 && Number(p.days) > 0)
        .map((p: any) => ({
          id: p.id,
          label: String(p.label ?? p.id),
          amountNpr: Number(p.amount_npr),
          days: Math.round(Number(p.days)),
          badge: typeof p.badge === 'string' ? p.badge : undefined,
        }))
    : []
  if (plans.length === 0) throw new PricingError('no_plans', 'No subscription plans are configured')
  return { currency: 'NPR', isDraft: source.is_draft !== false, plans }
}

export function findPlan(pricing: Pricing, planId: unknown): PricingPlan {
  const plan = pricing.plans.find((p) => p.id === planId)
  if (!plan) throw new PricingError('unknown_plan', 'That plan does not exist')
  return plan
}

/** Khalti bills in paisa (1 NPR = 100 paisa). */
export function nprToPaisa(amountNpr: number): number {
  return Math.round(amountNpr * 100)
}

export function nprAmountString(amountNpr: number): string {
  return amountNpr.toFixed(2)
}

export function formatNpr(amountNpr: number): string {
  return `NPR ${amountNpr.toLocaleString('en-NP')}`
}
