import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/useAuth'
import { usePricing } from '../../lib/usePricing'
import { formatNpr } from '../../lib/utils'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { CouponRedeem } from '../../components/CouponRedeem'
import { COPY, WHATSAPP_DISPLAY, whatsappLink } from '../../lib/copy'
import { cn } from '../../lib/utils'

interface Entitlement {
  plan: 'free' | 'premium'
  period_end: string | null
  provider: string | null
}

export function Upgrade() {
  const { plan, profile, session } = useApp()
  const { pricing } = usePricing()
  const [planId, setPlanId] = useState(pricing.plans[0]?.id ?? 'premium_monthly')
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null)

  useEffect(() => {
    if (!supabase) return
    void supabase
      .rpc('my_entitlement')
      .then(({ data }) => {
        if (data) setEntitlement(data as Entitlement)
      })
  }, [plan])

  const chosen = pricing.plans.find((item) => item.id === planId) ?? pricing.plans[0]
  const email = profile?.email ?? session?.user.email ?? 'my account'
  const until = entitlement?.period_end ? new Date(entitlement.period_end).toLocaleDateString() : null

  const orderMessage =
    `Hi ZOOBI! I want to buy Premium.\n` +
    `Plan: ${chosen?.label ?? 'Premium'} (${chosen?.days ?? 30} days, ${formatNpr(chosen?.amountNpr ?? 0)})\n` +
    `My account: ${email}\n` +
    `How do I pay and get my coupon code?`

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-white">{COPY.paywall.title}</h1>
        <p className="mt-1 text-sm text-mist">
          {plan === 'premium'
            ? `You're Premium${until ? ` until ${until}` : ''}. Buying again stacks the time on top — nothing is lost.`
            : COPY.paywall.body}
        </p>
      </div>

      {plan === 'premium' ? (
        <Card className="border-punch/30 bg-punch/5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-white">Premium is active</p>
            <Badge tone="blush">Premium</Badge>
          </div>
          <p className="mt-1 text-xs text-mist">
            {until ? `Runs until ${until}.` : 'Active.'} No auto-renew — there is no card on file to charge.
          </p>
          {entitlement?.provider === 'coupon' ? <p className="mt-1 text-xs text-mist">Activated with a coupon.</p> : null}
        </Card>
      ) : null}

      <Card>
        <p className="text-sm text-white">1. Pay on WhatsApp</p>
        <p className="mt-1 text-xs leading-relaxed text-mist">
          Payments are handled personally over WhatsApp — no card details, no wallet checkout to break. Pay for the
          plan you pick, and we send a one-use coupon code back.
        </p>

        <div className="mt-3 grid gap-2">
          {pricing.plans.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPlanId(item.id)}
              className={cn(
                'flex items-center justify-between rounded-2xl border p-3 text-left transition',
                planId === item.id ? 'border-punch bg-punch/10' : 'border-line bg-charcoal',
              )}
            >
              <div>
                <p className="text-sm text-white">
                  {item.label} {item.badge ? <Badge tone="blush">{item.badge}</Badge> : null}
                </p>
                <p className="text-xs text-mist">{item.days} days of Premium, one-time</p>
              </div>
              <p className="display text-base text-white">{formatNpr(item.amountNpr)}</p>
            </button>
          ))}
        </div>

        <a href={whatsappLink(orderMessage)} target="_blank" rel="noreferrer" className="mt-3 block">
          <Button full size="lg">
            WhatsApp {WHATSAPP_DISPLAY} for {formatNpr(chosen?.amountNpr ?? 0)}
          </Button>
        </a>
        <p className="mt-2 text-center text-xs text-mist/80">
          The message opens with your plan and account email already filled in.
        </p>
      </Card>

      <div>
        <p className="mb-2 text-sm text-white">2. Redeem the coupon you were sent</p>
        <CouponRedeem compact />
      </div>

      <Card>
        <p className="text-sm text-white">What you're buying</p>
        <ul className="mt-2 space-y-1 text-xs text-mist">
          <li>· One period of Premium, paid once. No auto-renew, ever.</li>
          <li>· Manual text generation unlocked, plus higher screenshot and pickup limits.</li>
          <li>· One coupon works once. Buying again means a new coupon.</li>
          <li>· Renewing before the period ends stacks the new days on top.</li>
          <li>· Something wrong with a payment? WhatsApp us, we fix it by hand.</li>
        </ul>
        {pricing.isDraft ? (
          <p className="mt-3 text-xs text-amber-200/80">
            Launch pricing is still a draft and can change. Periods already paid for are never cut short.
          </p>
        ) : null}
      </Card>
    </div>
  )
}
