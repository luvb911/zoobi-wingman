import { Link } from 'react-router-dom'
import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'
import { Button } from '../../components/ui/Button'
import { Badge, Card } from '../../components/ui/Card'
import { usePricing } from '../../lib/usePricing'
import { formatNpr } from '../../lib/utils'
import { WHATSAPP_DISPLAY, whatsappLink } from '../../lib/copy'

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
          Priced for Nepal, in NPR. Pay over WhatsApp, get a one-use coupon, redeem it in the app. One payment, no
          auto-renew, no drama.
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
            <li>· You message us on WhatsApp at {WHATSAPP_DISPLAY} and pick a plan.</li>
            <li>· You pay once, in NPR, however suits you. No card details ever touch ZOOBI.</li>
            <li>· We send back a one-use coupon code (it looks like ZOOBI-AB12C-DE34F).</li>
            <li>· You redeem that code inside the app and Premium turns on immediately.</li>
            <li>· One coupon = one Premium period. No auto-renew, so nothing is charged again unless you buy again.</li>
            <li>· Something wrong with a payment? WhatsApp us — a human fixes it.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={whatsappLink('Hi ZOOBI! I want to buy Premium. Please send me the plans and how to pay.')} target="_blank" rel="noreferrer">
              <Button variant="solid" size="md">Chat on WhatsApp</Button>
            </a>
            <Link to="/contact">
              <Button variant="outline" size="md">Other questions</Button>
            </Link>
          </div>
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
