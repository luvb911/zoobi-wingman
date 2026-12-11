import { Link } from 'react-router-dom'
import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { COPY, LANGUAGE_META, VIBE_META } from '../../lib/copy'

const TOOLS = [
  {
    title: 'Screenshot Analyzer',
    emoji: '📸',
    free: true,
    points: [
      'Works with WhatsApp, Instagram DMs, Tinder, Bumble and more',
      'Reads only what is actually visible. If it cannot read it, it says so',
      'Three distinct replies every time, in your vibe',
      'Copy, regenerate, send it yourself',
    ],
  },
  {
    title: 'Manual Text Generator',
    emoji: '💬',
    free: false,
    points: [
      'Type the message or paste a short back-and-forth',
      'Same language and vibe as the rest of ZOOBI',
      'Great for bios, story replies and group chat comebacks',
      'Premium feature, enforced on the server',
    ],
  },
  {
    title: 'Pickup Lines',
    emoji: '✨',
    free: true,
    points: [
      'Funny, flirty, cute, bold, smooth, Instagram DM openers',
      'Original lines written fresh each time',
      'Matches your saved language',
      'Copy and regenerate freely',
    ],
  },
]

export function Features() {
  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="display text-4xl text-white">Features</h1>
        <p className="mt-3 max-w-2xl text-mist">
          ZOOBI is an assistant, not a dating app. It helps you find the words, you stay in control of the send button.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {TOOLS.map((tool) => (
            <Card key={tool.title}>
              <div className="flex items-start justify-between">
                <p className="text-2xl">{tool.emoji}</p>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] ${tool.free ? 'border-line text-mist' : 'border-punch/40 text-punch-soft'}`}>
                  {tool.free ? 'Free tier' : 'Premium'}
                </span>
              </div>
              <h2 className="display mt-3 text-lg text-white">{tool.title}</h2>
              <ul className="mt-3 space-y-2 text-sm text-mist">
                {tool.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span className="text-punch">·</span>
                    {point}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <Card>
            <h2 className="display text-lg text-white">Your language, not a translation</h2>
            <p className="mt-2 text-sm text-mist">
              ZOOBI writes the way people actually text in Nepal. Roman letters only, no textbook Devanagari dumps.
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {LANGUAGE_META.map((lang) => (
                <li key={lang.id} className="rounded-xl border border-line px-3 py-2">
                  <span className="text-white">{lang.native}</span>
                  <span className="ml-2 text-xs text-mist">{lang.short}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="display text-lg text-white">Five vibes, blended if you want</h2>
            <p className="mt-2 text-sm text-mist">Pick one, or pick three. ZOOBI blends them instead of flipping between them.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {VIBE_META.map((vibe) => (
                <span key={vibe.id} className="rounded-full border border-line px-3 py-1.5 text-sm text-white">
                  {vibe.emoji} {vibe.label}
                </span>
              ))}
            </div>
          </Card>
        </div>

        <Card className="mt-8 border-line/80">
          <h2 className="display text-lg text-white">What ZOOBI will never do</h2>
          <ul className="mt-3 grid gap-2 text-sm text-mist sm:grid-cols-2">
            <li>· Send messages for you</li>
            <li>· Ask for your Instagram or dating app password</li>
            <li>· Store your screenshots</li>
            <li>· Promise you a date</li>
            <li>· Write anything cruel about someone's body, caste or family</li>
            <li>· Sell your conversations</li>
          </ul>
        </Card>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/signup">
            <Button size="lg">{COPY.ctaPrimary}</Button>
          </Link>
          <Link to="/pricing">
            <Button size="lg" variant="outline">
              See pricing
            </Button>
          </Link>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}
