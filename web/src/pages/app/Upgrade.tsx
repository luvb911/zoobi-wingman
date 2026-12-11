import { useState } from 'react'
import { ApiError, callFunction } from '../../lib/api'
import { useApp } from '../../lib/useAuth'
import { usePricing } from '../../lib/usePricing'
import { formatNpr } from '../../lib/utils'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { COPY } from '../../lib/copy'
import { cn } from '../../lib/utils'

const PENDING_KEY = 'zoobi_pending_pidx'

interface KhaltiInitiate {
  paymentUrl: string
  pidx: string
  amountNpr: number
}

interface EsewaInitiate {
  action: string
  fields: Record<string, string>
  amountNpr: number
}

export function Upgrade() {
  const { plan, refresh } = useApp()
  const { pricing } = usePricing()
  const [planId, setPlanId] = useState(pricing.plans[0]?.id ?? 'premium_monthly')
  const [provider, setProvider] = useState<'khalti' | 'esewa'>('khalti')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function pay() {
    setError(null)
    setNotice(null)
    setBusy('pay')
    try {
      if (provider === 'khalti') {
        const data = await callFunction<KhaltiInitiate>('payments-khalti', { action: 'initiate', planId })
        localStorage.setItem(PENDING_KEY, data.pidx)
        window.location.assign(data.paymentUrl)
        return
      }
      const data = await callFunction<EsewaInitiate>('payments-esewa', { action: 'initiate', planId })
      submitForm(data.action, data.fields)
    } catch (err) {
      const apiError = err as ApiError
      setError(
        apiError.code === 'not_configured'
          ? 'Payments are not configured on this deployment yet. Add the Khalti/eSewa merchant credentials on the server.'
          : apiError.message,
      )
      setBusy(null)
    }
  }

  async function checkPending() {
    const pidx = localStorage.getItem(PENDING_KEY)
    if (!pidx) return setNotice('No pending Khalti payment on this device. Use the link from your payment receipt.')
    setBusy('check')
    setError(null)
    try {
      const data = await callFunction<{ activated: boolean; status: string }>('payments-khalti', {
        action: 'verify',
        pidx,
      })
      if (data.activated) {
        localStorage.removeItem(PENDING_KEY)
        await refresh()
        setNotice('Premium is active. Go fumble nothing.')
      } else {
        setNotice(`Khalti says: ${data.status}. Nothing was charged twice, try again in a minute.`)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl text-white">{COPY.paywall.title}</h1>
        <p className="mt-1 text-sm text-mist">
          {plan === 'premium' ? 'You are already Premium. Renewing adds more time.' : COPY.paywall.body}
        </p>
      </div>

      <div className="grid gap-3">
        {pricing.plans.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPlanId(item.id)}
            className={cn(
              'flex items-center justify-between rounded-3xl border p-4 text-left transition',
              planId === item.id ? 'border-punch bg-punch/10' : 'border-line bg-charcoal',
            )}
          >
            <div>
              <p className="text-[15px] text-white">
                {item.label} {item.badge ? <Badge tone="blush">{item.badge}</Badge> : null}
              </p>
              <p className="text-xs text-mist">{item.days} days of Premium</p>
            </div>
            <p className="display text-lg text-white">{formatNpr(item.amountNpr)}</p>
          </button>
        ))}
      </div>

      <Card>
        <p className="mb-2 text-sm text-white">Pay with</p>
        <div className="grid grid-cols-2 gap-2">
          {(['khalti', 'esewa'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setProvider(option)}
              className={cn(
                'rounded-2xl border px-4 py-3 text-sm capitalize transition',
                provider === option ? 'border-punch bg-punch/15 text-white' : 'border-line text-mist',
              )}
            >
              {option === 'khalti' ? 'Khalti' : 'eSewa'}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-mist">
          One-time payment in NPR. Premium turns on only after {provider === 'khalti' ? 'Khalti' : 'eSewa'} confirms it
          on our server. Nepali wallets don't do reliable auto-renew, so you renew when the period ends.
        </p>
      </Card>

      {error ? (
        <Card className="border-red-500/30 bg-red-950/20">
          <p className="text-sm text-red-200">{error}</p>
        </Card>
      ) : null}
      {notice ? (
        <Card className="border-punch/30 bg-punch/5">
          <p className="text-sm text-white">{notice}</p>
        </Card>
      ) : null}

      <Button full size="lg" disabled={busy !== null} onClick={() => void pay()}>
        {busy === 'pay' ? <Spinner /> : `Pay ${formatNpr(pricing.plans.find((p) => p.id === planId)?.amountNpr ?? 0)}`}
      </Button>
      <Button variant="outline" full disabled={busy !== null} onClick={() => void checkPending()}>
        {busy === 'check' ? <Spinner /> : 'I already paid'}
      </Button>

      <p className="text-center text-xs text-mist/70">
        Problems with a payment? Support fixes it, see Contact.
      </p>
    </div>
  )
}

function submitForm(action: string, fields: Record<string, string>) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = action
  for (const [key, value] of Object.entries(fields)) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = key
    input.value = value
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
}
