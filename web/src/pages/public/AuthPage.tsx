import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input, Label } from '../../components/ui/Field'
import { Logo } from '../../components/brand/Logo'
import { Spinner } from '../../components/ui/Spinner'
import { COPY } from '../../lib/copy'
import { PublicNav } from '../../components/PublicNav'

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const isSignup = mode === 'signup'

  async function withOAuth(provider: 'google' | 'apple') {
    if (!supabase) return setError('ZOOBI is not connected to a backend yet.')
    setBusy(provider)
    setError(null)
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}app` },
    })
    if (oauthError) {
      setBusy(null)
      setError(
        `${provider === 'google' ? 'Google' : 'Apple'} sign-in is not enabled on this deployment yet. Use email below, or enable it in Supabase Auth providers.`,
      )
    }
  }

  async function withEmail(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase) return setError('ZOOBI is not connected to a backend yet.')
    setBusy('email')
    setError(null)
    setNotice(null)
    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}app` },
        })
        if (signUpError) throw signUpError
        if (!data.session) {
          setNotice('Check your email for the confirmation link, then log in.')
          return
        }
        navigate('/onboarding')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
        navigate(from, { replace: true })
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto flex max-w-md flex-col px-4 py-10">
        <div className="mb-6 text-center">
          <Logo className="mx-auto h-14 w-14 rounded-2xl" />
          <h1 className="display mt-4 text-2xl text-white">
            {isSignup ? COPY.welcomeTitle : 'Welcome back.'}
          </h1>
          <p className="mt-2 text-sm text-mist">{isSignup ? COPY.welcomeSub : 'Your wingman kept your spot.'}</p>
        </div>

        <Card>
          <div className="grid gap-2">
            <Button variant="outline" full onClick={() => void withOAuth('google')} disabled={busy !== null}>
              {busy === 'google' ? <Spinner /> : 'G'} Continue with Google
            </Button>
            <Button variant="outline" full onClick={() => void withOAuth('apple')} disabled={busy !== null}>
              {busy === 'apple' ? <Spinner /> : ''} Continue with Apple
            </Button>
          </div>

          <div className="my-4 flex items-center gap-3 text-xs text-mist">
            <span className="h-px flex-1 bg-line" />
            or use email
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={withEmail} className="space-y-3">
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <Label hint={isSignup ? 'at least 8 characters' : undefined}>Password</Label>
              <Input
                type="password"
                required
                minLength={8}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {error ? <p className="text-xs leading-relaxed text-red-300">{error}</p> : null}
            {notice ? <p className="text-xs leading-relaxed text-amber-200">{notice}</p> : null}
            <Button type="submit" full disabled={busy !== null}>
              {busy === 'email' ? <Spinner /> : isSignup ? 'Create account' : 'Log in'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-mist">
            {isSignup ? 'Already have an account? ' : 'New here? '}
            <Link to={isSignup ? '/login' : '/signup'} className="text-punch-soft hover:text-white">
              {isSignup ? 'Log in' : 'Create one'}
            </Link>
          </p>
          <p className="mt-4 text-center text-[11px] leading-relaxed text-mist/70">
            By continuing you agree to the{' '}
            <Link to="/terms" className="underline">Terms</Link> and{' '}
            <Link to="/privacy" className="underline">Privacy Policy</Link>. Adults 18+.
          </p>
        </Card>
      </div>
    </div>
  )
}
