import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../lib/useAuth'
import { COUPON_COPY, WHATSAPP_DISPLAY, whatsappLink } from '../lib/copy'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { Input, Label } from './ui/Field'
import { Spinner } from './ui/Spinner'

interface RedeemResult {
  ok: boolean
  text: string
}

const FAILURES: Record<string, string> = {
  invalid_code: "That code doesn't exist. Check for a typo — codes look like ZOOBI-AB12C-DE34F.",
  already_redeemed: 'This coupon is already on your account. Each code works once per person.',
  used_up: 'This coupon has already been used. Message us on WhatsApp and we will sort it out.',
  expired: 'This coupon expired before it was redeemed. Message us on WhatsApp.',
  revoked: 'This coupon was cancelled. Message us on WhatsApp.',
}

export function CouponRedeem({ compact = false }: { compact?: boolean }) {
  const { refresh } = useApp()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<RedeemResult | null>(null)

  async function redeem() {
    if (!supabase) return
    const trimmed = code.trim()
    if (trimmed.length < 4) return setResult({ ok: false, text: 'Type the whole code first.' })

    setBusy(true)
    setResult(null)
    try {
      const { data, error } = await supabase.rpc('redeem_coupon', { p_code: trimmed })
      if (error) throw error

      const payload = (data ?? {}) as { result?: string; days?: number; period_end?: string }
      if (payload.result === 'activated') {
        await refresh()
        setCode('')
        const until = payload.period_end ? new Date(payload.period_end).toLocaleDateString() : ''
        setResult({
          ok: true,
          text: `Premium unlocked for ${payload.days} days${until ? `, until ${until}` : ''}. No auto-renew — when it ends, you simply drop back to Free.`,
        })
      } else {
        setResult({ ok: false, text: FAILURES[payload.result ?? 'invalid_code'] ?? 'That coupon did not work.' })
      }
    } catch (err) {
      setResult({ ok: false, text: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className={compact ? '' : 'border-punch/25'}>
      <p className="text-sm text-white">{COUPON_COPY.title}</p>
      <p className="mt-1 text-xs text-mist">{COUPON_COPY.hint}</p>

      <div className="mt-3">
        <Label>Coupon code</Label>
        <div className="flex gap-2">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void redeem()
            }}
            placeholder={COUPON_COPY.placeholder}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="font-mono tracking-wider"
          />
          <Button onClick={() => void redeem()} disabled={busy || code.trim().length < 4}>
            {busy ? <Spinner /> : 'Redeem'}
          </Button>
        </div>
      </div>

      {result ? (
        <p className={result.ok ? 'mt-3 text-sm text-white' : 'mt-3 text-sm text-red-200'}>{result.text}</p>
      ) : null}

      <p className="mt-3 text-xs text-mist/80">
        No code yet?{' '}
        <a
          href={whatsappLink('Hi ZOOBI! I want to buy Premium. Please send me a coupon code.')}
          target="_blank"
          rel="noreferrer"
          className="text-punch-soft underline decoration-punch/40 underline-offset-2"
        >
          Message {WHATSAPP_DISPLAY} on WhatsApp
        </a>{' '}
        — we reply and send a coupon after payment.
      </p>
    </Card>
  )
}
