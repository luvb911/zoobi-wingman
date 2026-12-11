import { useState } from 'react'
import { PaywallDialog } from '../../components/PaywallDialog'
import { ReplyCard } from '../../components/ReplyCard'
import { UploadZone } from '../../components/UploadZone'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'
import { UsageMeter } from '../../components/UsageMeter'
import { VibePicker } from '../../components/VibePicker'
import { COPY } from '../../lib/copy'
import { useApp } from '../../lib/useAuth'
import { useGenerate } from '../../lib/useGenerate'

export function ScreenshotTool() {
  const { profile, plan, limits, usage } = useApp()
  const [image, setImage] = useState<string | null>(null)
  const [vibes, setVibes] = useState<string[]>(profile?.texting_vibes ?? ['flirty'])
  const { run, busy, error, paywall, setPaywall, result, preview } = useGenerate()

  const language = profile?.chatting_language ?? 'nepanglish'

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-white">Screenshot Analyzer</h1>
        <p className="mt-1 text-sm text-mist">{COPY.nudge.upload}</p>
      </div>

      <UploadZone onImage={setImage} busy={busy} />

      <Card>
        <p className="mb-2 text-sm text-white">Texting vibe</p>
        <VibePicker value={vibes} onChange={setVibes} />
      </Card>

      {error ? (
        <Card className="border-red-500/30 bg-red-950/20">
          <p className="text-sm text-red-200">{error}</p>
        </Card>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <UsageMeter used={usage.screenshot} limit={limits.screenshot} label="Today" />
        <Button
          disabled={!image || busy || vibes.length === 0}
          onClick={() => image && void run({ feature: 'screenshot', image, vibes, language })}
        >
          {busy ? <Spinner /> : 'Get Replies'}
        </Button>
      </div>

      {busy ? (
        <Card className="text-center text-sm text-mist">
          <Spinner className="mr-2" /> {COPY.nudge.thinking}
        </Card>
      ) : null}

      {result?.replies?.length ? (
        <div className="space-y-3">
          {preview ? (
            <p className="text-xs text-amber-200">Sample replies (preview mode, no backend connected).</p>
          ) : null}
          {result.context ? <p className="text-xs text-mist">read as: {result.context}</p> : null}
          {result.replies.map((reply, index) => (
            <ReplyCard
              key={`${reply}-${index}`}
              text={reply}
              angle={result.angles?.[index]}
              index={index}
              regenerating={busy}
              onRegenerate={() => image && void run({ feature: 'screenshot', image, vibes, language })}
            />
          ))}
          <Button
            variant="outline"
            full
            disabled={busy}
            onClick={() => image && void run({ feature: 'screenshot', image, vibes, language })}
          >
            Gimme another
          </Button>
        </div>
      ) : null}

      {plan === 'free' ? (
        <p className="text-center text-xs text-mist">
          Free plan: {limits.screenshot} screenshot analyses a day. Failed reads are not charged.
        </p>
      ) : null}

      <PaywallDialog open={paywall !== null} onOpenChange={(open) => !open && setPaywall(null)} reason={paywall ?? 'quota'} />
    </div>
  )
}
