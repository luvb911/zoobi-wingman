import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PaywallDialog } from '../../components/PaywallDialog'
import { ReplyCard } from '../../components/ReplyCard'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Label, Textarea } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { UsageMeter } from '../../components/UsageMeter'
import { VibePicker } from '../../components/VibePicker'
import { COPY } from '../../lib/copy'
import { useApp } from '../../lib/useAuth'
import { useGenerate } from '../../lib/useGenerate'

export function ManualTool() {
  const navigate = useNavigate()
  const { profile, plan, limits, usage } = useApp()
  const [text, setText] = useState('')
  const [vibes, setVibes] = useState<string[]>(profile?.texting_vibes ?? ['flirty'])
  const [lockedOpen, setLockedOpen] = useState(false)
  const { run, busy, error, paywall, setPaywall, result, preview } = useGenerate()

  const language = profile?.chatting_language ?? 'nepanglish'
  const locked = plan === 'free'

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-white">Manual Text Generator</h1>
        <p className="mt-1 text-sm text-mist">Type what they said. ZOOBI writes the reply.</p>
      </div>

      {locked ? (
        <Card className="border-punch/30 bg-punch/5">
          <p className="display text-lg text-white">{COPY.paywall.title}</p>
          <p className="mt-2 text-sm text-mist">{COPY.paywall.body}</p>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => navigate('/app/upgrade')}>{COPY.paywall.primary}</Button>
            <Button variant="ghost" onClick={() => navigate('/app')}>
              {COPY.paywall.secondary}
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <Card>
            <Label hint={`${text.length}/2000`}>What did they say?</Label>
            <Textarea
              rows={5}
              maxLength={2000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="She said she is bored."
            />
          </Card>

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
            <UsageMeter used={usage.manual} limit={limits.manual} label="Today" />
            <Button
              disabled={busy || text.trim().length < 2 || vibes.length === 0}
              onClick={() => void run({ feature: 'manual', text, vibes, language })}
            >
              {busy ? <Spinner /> : 'Get Replies'}
            </Button>
          </div>

          {result?.replies?.length ? (
            <div className="space-y-3">
              {preview ? <p className="text-xs text-amber-200">Sample replies (preview mode).</p> : null}
              {result.replies.map((reply, index) => (
                <ReplyCard
                  key={`${reply}-${index}`}
                  text={reply}
                  angle={result.angles?.[index]}
                  index={index}
                  regenerating={busy}
                  onRegenerate={() => void run({ feature: 'manual', text, vibes, language })}
                />
              ))}
              <Button variant="outline" full disabled={busy} onClick={() => void run({ feature: 'manual', text, vibes, language })}>
                Gimme another
              </Button>
            </div>
          ) : null}
        </>
      )}

      <button type="button" onClick={() => setLockedOpen(true)} className="w-full text-center text-xs text-mist/60">
        Why is this Premium?
      </button>

      <PaywallDialog open={lockedOpen || paywall !== null} onOpenChange={(open) => { setLockedOpen(open); if (!open) setPaywall(null) }} reason={paywall ?? 'manual'} />
    </div>
  )
}
