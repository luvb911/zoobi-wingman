import { useState } from 'react'
import { PaywallDialog } from '../../components/PaywallDialog'
import { ReplyCard } from '../../components/ReplyCard'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { UsageMeter } from '../../components/UsageMeter'
import { PICKUP_CATEGORIES } from '../../lib/copy'
import { useApp } from '../../lib/useAuth'
import { useGenerate } from '../../lib/useGenerate'
import { cn } from '../../lib/utils'

export function PickupTool() {
  const { profile, limits, usage } = useApp()
  const [category, setCategory] = useState<string>('flirty')
  const { run, busy, error, paywall, setPaywall, result, preview } = useGenerate()

  const language = profile?.chatting_language ?? 'nepanglish'

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-white">Pickup Lines</h1>
        <p className="mt-1 text-sm text-mist">Hand-picked lines, shuffled fresh every time.</p>
      </div>

      <div className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {PICKUP_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            className={cn(
              'shrink-0 rounded-full border px-4 py-2 text-sm transition',
              category === item.id ? 'border-punch bg-punch/20 text-white' : 'border-line bg-charcoal text-mist',
            )}
          >
            {item.emoji} {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <Card className="border-red-500/30 bg-red-950/20">
          <p className="text-sm text-red-200">{error}</p>
        </Card>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <UsageMeter used={usage.pickup} limit={limits.pickup} label="Today" />
        <Button disabled={busy} onClick={() => void run({ feature: 'pickup', category, language, count: 6 })}>
          {busy ? <Spinner /> : 'Generate'}
        </Button>
      </div>

      {result?.replies?.length ? (
        <div className="space-y-3">
          {preview ? <p className="text-xs text-amber-200">Sample lines (preview mode).</p> : null}
          {result.replies.map((line, index) => (
            <ReplyCard
              key={`${line}-${index}`}
              text={line}
              angle={result.angles?.[index]}
              index={index}
              regenerating={busy}
              onRegenerate={() => void run({ feature: 'pickup', category, language, count: 6 })}
            />
          ))}
          <Button variant="outline" full disabled={busy} onClick={() => void run({ feature: 'pickup', category, language, count: 6 })}>
            Gimme another
          </Button>
        </div>
      ) : null}

      <PaywallDialog open={paywall !== null} onOpenChange={(open) => !open && setPaywall(null)} reason={paywall ?? 'quota'} />
    </div>
  )
}
