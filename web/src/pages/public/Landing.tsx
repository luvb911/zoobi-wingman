import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { COPY } from '../../lib/copy'
import { Button } from '../../components/ui/Button'
import { Badge, Card } from '../../components/ui/Card'
import { DemoStrip } from '../../components/DemoStrip'
import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'
import { Logo } from '../../components/brand/Logo'
import { usePricing } from '../../lib/usePricing'
import { formatNpr } from '../../lib/utils'

const FEATURES = [
  {
    emoji: '📸',
    title: 'Screenshot Analyzer',
    body: 'Drop a screenshot from WhatsApp, Instagram, Tinder or Bumble. ZOOBI reads the actual messages and replies to the latest one.',
  },
  {
    emoji: '💬',
    title: 'Manual Text',
    body: 'Type what they said. Get replies in your language and your vibe. Premium.',
  },
  {
    emoji: '✨',
    title: 'Pickup Lines',
    body: 'Funny, flirty, cute, bold, smooth or Instagram DM openers. Never the same line twice.',
  },
]

const VIBES = [
  ['😈', 'Roast'],
  ['💀', 'Funny'],
  ['😏', 'Flirty'],
  ['🥹', 'Cute'],
  ['🔥', 'Confident'],
]

export function Landing() {
  const { pricing } = usePricing()
  const monthly = pricing.plans.find((p) => p.days <= 31) ?? pricing.plans[0]

  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-2 md:pt-20">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Badge tone="blush">Nepal-first · Nepanglish, Hindi-English, Maithili-English</Badge>
          <h1 className="display mt-5 text-[clamp(2.6rem,7vw,4.4rem)] leading-[0.95] text-white">
            Never Fumble
            <br />
            the <span className="text-punch">Conversation.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-mist">{COPY.description}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/signup">
              <Button size="lg">{COPY.ctaPrimary}</Button>
            </Link>
            <Link to="/how-it-works">
              <Button size="lg" variant="outline">
                {COPY.ctaSecondary}
              </Button>
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {VIBES.map(([emoji, label]) => (
              <span key={label} className="rounded-full border border-line px-3 py-1 text-xs text-mist">
                {emoji} {label}
              </span>
            ))}
          </div>
          <p className="mt-6 text-xs text-mist/80">{COPY.disclaimers.noAutoSend}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, delay: 0.1 }}>
          <DemoStrip />
        </motion.div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="display text-2xl text-white">Three ways to not fumble</h2>
          <Link to="/features" className="text-sm text-punch-soft hover:text-white">
            All features →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card key={feature.title}>
              <p className="text-2xl">{feature.emoji}</p>
              <h3 className="display mt-3 text-lg text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">{feature.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <Card className="flex flex-col items-start justify-between gap-5 border-punch/25 bg-gradient-to-br from-punch/12 to-transparent md:flex-row md:items-center">
          <div>
            <h2 className="display text-2xl text-white">Free to start. Premium when you're hooked.</h2>
            <p className="mt-2 max-w-xl text-sm text-mist">
              3 screenshot analyses and 10 pickup lines a day, free. Premium unlocks manual text, higher limits and the
              full wingman.
            </p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-xs uppercase tracking-wider text-mist">From</p>
            <p className="display text-3xl text-white">{formatNpr(monthly.amountNpr)}</p>
            <p className="text-xs text-mist">per {monthly.days <= 31 ? 'month' : `${monthly.days} days`}</p>
            <Link to="/pricing">
              <Button className="mt-3" variant="solid">
                See pricing
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 text-center">
        <Logo className="mx-auto h-16 w-16 rounded-2xl" />
        <h2 className="display mt-5 text-3xl text-white">Your wingman just arrived. 👀</h2>
        <p className="mt-2 text-sm text-mist">{COPY.welcomeSub}</p>
        <Link to="/signup">
          <Button size="lg" className="mt-6">
            {COPY.ctaPrimary}
          </Button>
        </Link>
        <p className="mt-4 text-xs text-mist/80">{COPY.disclaimers.adults}</p>
      </section>

      <PublicFooter />
    </div>
  )
}
