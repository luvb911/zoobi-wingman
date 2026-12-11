import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { callFunction } from '../../lib/api'
import { useApp } from '../../lib/useAuth'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Spinner } from '../../components/ui/Spinner'

type State = { kind: 'checking' } | { kind: 'ok'; message: string } | { kind: 'failed'; message: string }

export function UpgradeReturn() {
  const [params] = useSearchParams()
  const { refresh } = useApp()
  const [state, setState] = useState<State>({ kind: 'checking' })

  useEffect(() => {
    let active = true
    async function verify() {
      const provider = params.get('provider') ?? (params.get('pidx') ? 'khalti' : 'esewa')
      try {
        if (provider === 'khalti') {
          const pidx = params.get('pidx') ?? localStorage.getItem('zoobi_pending_pidx') ?? ''
          if (!pidx) throw new Error('No payment reference found in this link.')
          const data = await callFunction<{ activated: boolean; status: string }>('payments-khalti', {
            action: 'verify',
            pidx,
          })
          if (!active) return
          if (data.activated) {
            localStorage.removeItem('zoobi_pending_pidx')
            await refresh()
            setState({ kind: 'ok', message: 'Premium is active. Your wingman is fully unlocked.' })
          } else {
            setState({ kind: 'failed', message: `Khalti reports the payment as ${data.status}. If you were charged, contact support and we will fix it.` })
          }
        } else {
          const raw = params.get('data') ?? ''
          if (!raw) throw new Error('eSewa did not return a payment payload.')
          const data = await callFunction<{ activated: boolean; status: string; message?: string }>('payments-esewa', {
            action: 'verify',
            data: raw,
          })
          if (!active) return
          if (data.activated) {
            await refresh()
            setState({ kind: 'ok', message: 'Premium is active. Your wingman is fully unlocked.' })
          } else {
            setState({ kind: 'failed', message: data.message ?? 'eSewa has not confirmed this payment yet.' })
          }
        }
      } catch (err) {
        if (!active) return
        setState({ kind: 'failed', message: (err as Error).message })
      }
    }
    void verify()
    return () => {
      active = false
    }
  }, [params, refresh])

  return (
    <div className="mx-auto max-w-md space-y-4 py-8">
      <Card>
        {state.kind === 'checking' ? (
          <p className="flex items-center gap-2 text-sm text-white">
            <Spinner /> Checking with the payment provider…
          </p>
        ) : null}
        {state.kind === 'ok' ? <p className="text-sm text-white">{state.message}</p> : null}
        {state.kind === 'failed' ? (
          <div>
            <p className="text-sm text-red-200">{state.message}</p>
            <p className="mt-2 text-xs text-mist">
              Nothing activates from a browser redirect alone, so if this is wrong we check again with the provider.
            </p>
          </div>
        ) : null}
      </Card>
      <Link to="/app">
        <Button full>Back to ZOOBI</Button>
      </Link>
    </div>
  )
}
