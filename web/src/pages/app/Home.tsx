import { Link } from 'react-router-dom'
import { useApp } from '../../lib/useAuth'
import { COPY } from '../../lib/copy'
import { Badge, Card } from '../../components/ui/Card'
import { UsageMeter } from '../../components/UsageMeter'
import { Button } from '../../components/ui/Button'

const TOOLS = [
  {
    to: '/app/screenshot',
    emoji: '📸',
    title: 'Screenshot Analyzer',
    body: 'Drop the chat. Get three replies that fit.',
    feature: 'screenshot' as const,
  },
  {
    to: '/app/manual',
    emoji: '💬',
    title: 'Manual Text',
    body: 'Type what they said. Premium.',
    feature: 'manual' as const,
  },
  {
    to: '/app/pickup',
    emoji: '✨',
    title: 'Pickup Lines',
    body: 'Openers that do not sound copy-pasted.',
    feature: 'pickup' as const,
  },
]

export function Home() {
  const { profile, plan, limits, usage } = useApp()
  const name = profile?.display_name?.split(' ')[0]

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-mist">
          {name ? `Hey ${name}.` : 'Hey.'} {COPY.nudge.empty}
        </p>
        <h1 className="display mt-1 text-2xl text-white">
          What are we not fumbling today?
        </h1>
      </div>

      <Card className="border-punch/25 bg-gradient-to-br from-punch/10 to-transparent">
        <div className="flex items-center justify-between">
          <p className="text-sm text-white">
            {plan === 'premium' ? 'Premium wingman active' : 'Free wingman'}
          </p>
          {plan === 'premium' ? <Badge tone="blush">Premium</Badge> : <Badge tone="punch">3 free a day</Badge>}
        </div>
        <div className="mt-4 space-y-2">
          <UsageMeter used={usage.screenshot} limit={limits.screenshot} label="Screenshots" />
          <UsageMeter used={usage.pickup} limit={limits.pickup} label="Pickup lines" />
          {plan === 'premium' ? <UsageMeter used={usage.manual} limit={limits.manual} label="Manual text" /> : null}
        </div>
        {plan === 'free' ? (
          <Link to="/app/upgrade">
            <Button size="sm" className="mt-4">
              Unlock Premium
            </Button>
          </Link>
        ) : null}
      </Card>

      <div className="grid gap-3">
        {TOOLS.map((tool) => (
          <Link key={tool.to} to={tool.to}>
            <Card className="flex items-center gap-4 transition hover:border-punch/50">
              <span className="text-2xl">{tool.emoji}</span>
              <div className="flex-1">
                <p className="text-[15px] text-white">{tool.title}</p>
                <p className="text-xs text-mist">{tool.body}</p>
              </div>
              <span className="text-mist">→</span>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="border-line/70">
        <p className="text-sm text-white">How ZOOBI behaves</p>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-mist">
          <li>· {COPY.disclaimers.noAutoSend}</li>
          <li>· {COPY.disclaimers.privacy}</li>
          <li>· {COPY.disclaimers.adults}</li>
        </ul>
      </Card>
    </div>
  )
}
