import { useEffect, useState } from 'react'
import { Admin } from '../pages/app/Admin'
import { Logo } from './brand/Logo'
import { Button } from './ui/Button'
import { Input, Label } from './ui/Field'
import { Spinner } from './ui/Spinner'
import { useApp } from '../lib/useAuth'
import { supabase } from '../lib/supabase'
import { PUBLIC_SITE_URL } from '../lib/hosts'

/**
 * The whole of zoobi-admin.vercel.app.
 *
 * This host has no public routes: no landing page, no signup, no app. It shows
 * a sign-in form until there is a session, then the panel. Protected routes on
 * the public site would bounce to /login, which does not exist here — so the
 * sign-in lives on this host instead of redirecting off it.
 */
export function AdminHostEntry() {
  const { session, loading } = useApp()

  useNoIndex()

  if (loading) {
    return (
      <Chrome>
        <div className="flex items-center gap-2 text-sm text-mist">
          <Spinner /> Loading…
        </div>
      </Chrome>
    )
  }

  if (!session) return <AdminSignIn />

  return (
    <Chrome>
      <Admin />
    </Chrome>
  )
}

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => {
      meta.remove()
    }
  }, [])
}

function Chrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ink">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Logo className="h-8 w-8 rounded-lg" />
            <span className="display text-base text-white">ZOOBI Admin</span>
          </div>
          <a
            href={PUBLIC_SITE_URL}
            className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:border-punch/60 hover:text-white"
          >
            Public site ↗
          </a>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-5">{children}</main>
    </div>
  )
}

function AdminSignIn() {
  const { refresh } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase) return setError('This deployment is not connected to a backend.')
    setBusy(true)
    setError(null)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Chrome>
      <div className="mx-auto max-w-sm pt-6">
        <h1 className="display text-2xl text-white">Admin sign in</h1>
        <p className="mt-1 text-sm text-mist">
          Same account as the app. Only accounts with the admin role get past the panel's own lock.
        </p>

        <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-3">
          <div>
            <Label>Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <Label>Password</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Your account password"
              required
            />
          </div>
          {error ? <p className="text-sm text-red-200">{error}</p> : null}
          <Button type="submit" full size="lg" disabled={busy}>
            {busy ? <Spinner /> : 'Sign in'}
          </Button>
        </form>

        <p className="mt-4 text-xs text-mist/80">
          Need an account? Sign up on the{' '}
          <a href={PUBLIC_SITE_URL} className="text-punch-soft underline decoration-punch/40 underline-offset-2">
            public site
          </a>
          , then come back and claim the admin role once.
        </p>
      </div>
    </Chrome>
  )
}
