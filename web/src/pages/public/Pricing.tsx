import { Link } from 'react-router-dom'
import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'
import { Button } from '../../components/ui/Button'
import { Badge, Card } from '../../components/ui/Card'
import { usePricing } from '../../lib/usePricing'
import { formatNpr } from '../../lib/utils'

const FREE = ['3 screenshot analyses a day', '10 pickup lines a day', 'All five vibes', 'All three languages', 'Basic reply generation']
const PREMIUM = [
  'Everything in Free',
  'Manual text generator unlocked',
  'Higher screenshot limits',
  'Higher pickup line limits',
  'Advanced personalization',
  'Priority support',
]

export function Pricing() {
  const { pricing } = usePricing()

  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="display text-4xl text-white">Pricing</h1>
        <p className="mt-3 max-w-2xl text-mist">
          Priced for Nepal, in NPR. Pay with Khalti or eSewa. Cancel whenever, no drama.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card>
            <h2 className="display text-lg text-white">Free</h2>
            <p className="display mt-2 text-3xl text-white">NPR 0</p>
            <p className="text-xs text-mist">forever</p>
            <ul className="mt-4 space-y-2 text-sm text-mist">
              {FREE.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-mist">✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <Link to="/signup">
              <Button variant="outline" full className="mt-5">
                Start free
              </Button>
            </Link>
          </Card>

          {pricing.plans.map((plan, index) => (
            <Card key={plan.id} className={index === pricing.plans.length - 1 ? 'border-punch/40 bg-punch/5' : ''}>
              <div className="flex items-center justify-between">
                <h2 className="display text-lg text-white">{plan.label}</h2>
                {plan.badge ? <Badge tone="blush">{plan.badge}</Badge> : null}
              </div>
              <p className="display mt-2 text-3xl text-white">{formatNpr(plan.amountNpr)}</p>
              <p className="text-xs text-mist">per {plan.days <= 31 ? 'month' : `${plan.days} days`}</p>
              <ul className="mt-4 space-y-2 text-sm text-mist">
                {PREMIUM.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-punch">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/signup">
                <Button full className="mt-5">
                  Go Premium
                </Button>
              </Link>
            </Card>
          ))}
        </div>

        {pricing.isDraft ? (
          <p className="mt-4 text-xs text-amber-200/80">
            Launch pricing is still a draft and can change before public launch. Existing paid periods are never cut short.
          </p>
        ) : null}

        <Card className="mt-8">
          <h2 className="display text-lg text-white">How payments work here</h2>
          <ul className="mt-3 space-y-2 text-sm text-mist">
            <li>· You pay in NPR through Khalti or eSewa. No card details touch ZOOBI.</li>
            <li>· Premium turns on only after the provider itself confirms the payment on our server.</li>
            <li>· Nepali wallets don't reliably support auto-renew, so Premium is a verified one-time period. You renew when it ends, and we remind you first.</li>
            <li>· Payment problems? Support fixes it manually, no questions.</li>
          </ul>
        </Card>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/signup">
            <Button size="lg">Try ZOOBI</Button>
          </Link>
          <Link to="/contact">
            <Button size="lg" variant="outline">
              Ask a question
            </Button>
          </Link>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}
