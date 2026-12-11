import { useEffect, useState } from 'react'
import { supabase } from './supabase'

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

const FALLBACK: Pricing = {
  currency: 'NPR',
  isDraft: true,
  plans: [
    { id: 'premium_monthly', label: 'Monthly', amountNpr: 249, days: 30 },
    { id: 'premium_yearly', label: 'Yearly', amountNpr: 1999, days: 365, badge: 'Best value' },
  ],
}

/** Prices live in the database so they can be changed without a redeploy. */
export function usePricing() {
  const [pricing, setPricing] = useState<Pricing>(FALLBACK)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      if (!supabase) {
        setLoading(false)
        return
      }
      const { data } = await supabase
        .from('app_settings')
        .select('setting_value')
        .eq('setting_key', 'pricing')
        .maybeSingle()
      const value = data?.setting_value as any
      if (active && value?.plans?.length) {
        setPricing({
          currency: 'NPR',
          isDraft: value.is_draft !== false,
          plans: value.plans.map((p: any) => ({
            id: String(p.id),
            label: String(p.label ?? p.id),
            amountNpr: Number(p.amount_npr),
            days: Number(p.days),
            badge: p.badge,
          })),
        })
      }
      if (active) setLoading(false)
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  return { pricing, loading }
}
