import { useCallback, useEffect, useState } from 'react'
import { callFunction } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/useAuth'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { Input, Label, Textarea } from '../../components/ui/Field'

interface Stats {
  users_total: number
  users_premium: number
  users_free: number
  signups_7d: number
  onboarded: number
  generations_today: number
  generations_7d: number
  generations_total: number
  by_feature_7d: Record<string, number>
  by_language_7d: Record<string, number>
  revenue_npr_paid: number
  payments_paid: number
  payments_failed: number
  errors_24h: number
}

interface AdminUser {
  id: string
  email: string | null
  display_name: string | null
  plan: 'free' | 'premium'
  onboarding_completed: boolean
  chatting_language: string | null
  generations: number
  created_at: string
}

interface EventRow {
  id: string
  level: string
  source: string
  message: string
  created_at: string
}

const SETTING_KEYS = ['limits', 'pricing', 'languages', 'ai', 'features'] as const

// Per-tab unlock only: closing the tab re-locks the panel.
const GATE_KEY = 'zoobi_admin_unlocked'

interface CouponRow {
  code: string
  days: number
  cost_npr: number
  max_uses: number
  used_count: number
  note: string | null
  expires_at: string | null
  revoked: boolean
  created_at: string
  redeemed_by: string | null
  redeemed_at: string | null
}

export function Admin() {
  const { isAdmin, loading } = useApp()
  const [stats, setStats] = useState<Stats | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [events, setEvents] = useState<EventRow[]>([])
  const [settings, setSettings] = useState<Record<string, any>>({})
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [coupons, setCoupons] = useState<CouponRow[]>([])
  const [couponDays, setCouponDays] = useState('30')
  const [couponCount, setCouponCount] = useState('1')
  const [couponCost, setCouponCost] = useState('249')
  const [couponNote, setCouponNote] = useState('')
  const [freshCodes, setFreshCodes] = useState<string[]>([])
  const [couponBusy, setCouponBusy] = useState(false)
  const [claimState, setClaimState] = useState<'idle' | 'busy' | 'taken' | 'error'>('idle')
  // Password gate. The password itself never exists in this bundle: only a
  // bcrypt hash in the database, checked by admin_gate_login().
  const [gate, setGate] = useState<'checking' | 'locked' | 'open' | 'off'>('checking')
  const [password, setPassword] = useState('')
  const [gateBusy, setGateBusy] = useState(false)
  const [gateMessage, setGateMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [statsRes, usersRes, eventsRes, settingsRes] = await Promise.all([
        callFunction<{ stats: Stats }>('admin', { action: 'stats' }),
        callFunction<{ users: AdminUser[] }>('admin', { action: 'users', limit: 50 }),
        callFunction<{ events: EventRow[] }>('admin', { action: 'events', limit: 30 }),
        callFunction<{ settings: { setting_key: string; setting_value: any }[] }>('admin', { action: 'settings' }),
      ])
      setStats(statsRes.stats)
      setUsers(usersRes.users ?? [])
      setEvents(eventsRes.events ?? [])
      const map: Record<string, any> = {}
      for (const row of settingsRes.settings ?? []) map[row.setting_key] = row.setting_value
      setSettings(map)
      setDraft(Object.fromEntries(SETTING_KEYS.map((key) => [key, JSON.stringify(map[key] ?? {}, null, 2)])))
    } catch (err) {
      setError((err as Error).message)
    }
  }, [])

  useEffect(() => {
    if (!loading && isAdmin && (gate === 'open' || gate === 'off')) void load()
  }, [loading, isAdmin, gate, load])

  const loadCoupons = useCallback(async () => {
    if (!supabase) return
    const { data, error: rpcError } = await supabase.rpc('admin_list_coupons', { p_limit: 60 })
    if (rpcError) setError(rpcError.message)
    else setCoupons((data ?? []) as CouponRow[])
  }, [])

  useEffect(() => {
    if (!loading && isAdmin && (gate === 'open' || gate === 'off')) void loadCoupons()
  }, [loading, isAdmin, gate, loadCoupons])

  useEffect(() => {
    if (loading || !isAdmin || !supabase) return
    if (sessionStorage.getItem(GATE_KEY) === '1') {
      setGate('open')
      return
    }
    void (async () => {
      try {
        const { data } = await supabase.rpc('admin_gate_state')
        const enabled = Boolean((data as { enabled?: boolean } | null)?.enabled)
        setGate(enabled ? 'locked' : 'off')
      } catch {
        setGate('off')
      }
    })()
  }, [loading, isAdmin])

  async function unlockGate() {
    if (!supabase) return
    setGateBusy(true)
    setGateMessage(null)
    try {
      const { data, error: rpcError } = await supabase.rpc('admin_gate_login', { p_password: password })
      if (rpcError) throw rpcError
      const payload = (data ?? {}) as { result?: string; attempts_left?: number; retry_after_seconds?: number }
      if (payload.result === 'ok' || payload.result === 'disabled') {
        sessionStorage.setItem(GATE_KEY, '1')
        setPassword('')
        setGate('open')
        return
      }
      if (payload.result === 'locked') {
        const minutes = Math.max(1, Math.ceil((payload.retry_after_seconds ?? 900) / 60))
        setGateMessage(`Too many wrong tries. Locked for about ${minutes} minute${minutes === 1 ? '' : 's'}.`)
        return
      }
      setGateMessage(
        payload.attempts_left === undefined
          ? 'Wrong password.'
          : `Wrong password. ${payload.attempts_left} attempt${payload.attempts_left === 1 ? '' : 's'} left before a 15 minute lock.`,
      )
    } catch (err) {
      setGateMessage((err as Error).message)
    } finally {
      setGateBusy(false)
    }
  }

  function lockGate() {
    sessionStorage.removeItem(GATE_KEY)
    setGate('locked')
    setPassword('')
    setGateMessage(null)
  }

  async function claimAdmin() {
    if (!supabase) return
    setClaimState('busy')
    const { data, error: rpcError } = await supabase.rpc('claim_admin')
    if (rpcError) {
      setError(rpcError.message)
      setClaimState('error')
      return
    }
    if (data === 'claimed') {
      window.location.reload()
      return
    }
    setClaimState('taken')
  }

  async function createCoupons() {
    if (!supabase) return
    setCouponBusy(true)
    setError(null)
    setNotice(null)
    setFreshCodes([])
    try {
      const { data, error: rpcError } = await supabase.rpc('admin_create_coupons', {
        p_days: Number(couponDays) || 30,
        p_count: Number(couponCount) || 1,
        p_note: couponNote.trim() || null,
        p_max_uses: 1,
        p_cost_npr: Number(couponCost) || 0,
        p_expires_at: null,
      })
      if (rpcError) throw rpcError
      const codes = ((data ?? []) as { code: string }[]).map((row) => row.code)
      setFreshCodes(codes)
      setNotice(codes.length === 1 ? 'Coupon ready to send.' : `${codes.length} coupons ready to send.`)
      await loadCoupons()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setCouponBusy(false)
    }
  }

  async function revokeCoupon(code: string) {
    if (!supabase) return
    setCouponBusy(true)
    setError(null)
    try {
      const { error: rpcError } = await supabase.rpc('admin_revoke_coupon', { p_code: code })
      if (rpcError) throw rpcError
      setNotice(`${code} revoked.`)
      await loadCoupons()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setCouponBusy(false)
    }
  }

  async function saveSetting(key: string) {
    setBusy(key)
    setError(null)
    setNotice(null)
    try {
      const value = JSON.parse(draft[key])
      await callFunction('admin', { action: 'set-setting', key, value })
      setNotice(`${key} saved.`)
      await load()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  if (loading) return <Card><Spinner /> Loading…</Card>
  if (!isAdmin) {
    return (
      <div className="space-y-4">
        <Card>
          <p className="text-sm text-white">This is the admin panel — but you're signed in as a normal user.</p>
          <p className="mt-1 text-xs text-mist">
            If this account is the owner, claim the panel once. It only works while the site has no admin at all.
          </p>
          <Button className="mt-3" disabled={claimState === 'busy'} onClick={() => void claimAdmin()}>
            {claimState === 'busy' ? <Spinner /> : 'Make this account the admin'}
          </Button>
          {claimState === 'taken' ? (
            <p className="mt-3 text-xs text-amber-200/90">
              This site already has an admin, so claiming is closed. Ask that admin to promote you, or run this in the
              Supabase SQL editor:
              <code className="mt-1 block rounded bg-black/40 px-2 py-1 font-mono">
                update public.profiles set role = 'admin' where email = 'you@example.com';
              </code>
            </p>
          ) : null}
          {claimState === 'error' ? <p className="mt-3 text-xs text-red-200">{error}</p> : null}
        </Card>
      </div>
    )
  }

  if (gate === 'checking') {
    return (
      <Card>
        <Spinner /> Checking the admin lock…
      </Card>
    )
  }

  if (gate === 'locked') {
    return (
      <div className="space-y-4">
        <Card className="border-punch/30">
          <p className="text-sm text-white">Admin panel is locked 🔒</p>
          <p className="mt-1 text-xs text-mist">
            Enter the admin password to open it. Five wrong tries lock this for 15 minutes.
          </p>
          <div className="mt-3">
            <Label>Password</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void unlockGate()
              }}
              placeholder="Admin password"
              autoComplete="current-password"
              autoFocus
            />
          </div>
          {gateMessage ? <p className="mt-2 text-xs text-red-200">{gateMessage}</p> : null}
          <Button className="mt-3" disabled={gateBusy || password.length === 0} onClick={() => void unlockGate()}>
            {gateBusy ? <Spinner /> : 'Unlock'}
          </Button>
          <p className="mt-3 text-[11px] text-mist/70">
            The password is checked on the server against a bcrypt hash. It is not part of the site's code, and the
            panel still needs your admin account.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="display text-2xl text-white">Admin</h1>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => void load()} disabled={busy !== null}>
            Refresh
          </Button>
          <Button size="sm" variant="ghost" onClick={lockGate}>
            Lock
          </Button>
        </div>
      </div>

      {error ? <Card className="border-red-500/30 bg-red-950/20"><p className="text-sm text-red-200">{error}</p></Card> : null}
      {notice ? <Card className="border-punch/30 bg-punch/5"><p className="text-sm text-white">{notice}</p></Card> : null}

      {stats ? (
        <div className="grid grid-cols-2 gap-3">
          {[
            ['Users', stats.users_total],
            ['Premium', stats.users_premium],
            ['Free', stats.users_free],
            ['Signups 7d', stats.signups_7d],
            ['Generations today', stats.generations_today],
            ['Generations 7d', stats.generations_7d],
            ['Paid NPR', stats.revenue_npr_paid],
            ['Errors 24h', stats.errors_24h],
          ].map(([label, value]) => (
            <Card key={String(label)} className="p-4">
              <p className="text-xs uppercase tracking-wider text-mist">{label}</p>
              <p className="display mt-1 text-xl text-white">{String(value)}</p>
            </Card>
          ))}
        </div>
      ) : null}

      {stats ? (
        <Card>
          <p className="text-sm text-white">Usage mix (7 days)</p>
          <div className="mt-2 space-y-1 text-xs text-mist">
            {Object.entries(stats.by_feature_7d ?? {}).map(([feature, count]) => (
              <p key={feature}>{feature}: <span className="text-white">{count}</span></p>
            ))}
            {Object.entries(stats.by_language_7d ?? {}).map(([lang, count]) => (
              <p key={lang}>{lang}: <span className="text-white">{count}</span></p>
            ))}
            <p>payments paid: <span className="text-white">{stats.payments_paid}</span> · failed: <span className="text-white">{stats.payments_failed}</span></p>
          </div>
        </Card>
      ) : null}

      <Card>
        <p className="text-sm text-white">Recent users</p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-mist">
              <tr>
                <th className="py-1 pr-3">Email</th>
                <th className="py-1 pr-3">Plan</th>
                <th className="py-1 pr-3">Gens</th>
                <th className="py-1">Joined</th>
              </tr>
            </thead>
            <tbody className="text-white">
              {users.map((user) => (
                <tr key={user.id} className="border-t border-line/60">
                  <td className="py-1.5 pr-3">{user.email ?? '—'}</td>
                  <td className="py-1.5 pr-3">{user.plan}</td>
                  <td className="py-1.5 pr-3">{user.generations}</td>
                  <td className="py-1.5">{new Date(user.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="border-punch/25">
        <p className="text-sm text-white">Coupons (WhatsApp payments)</p>
        <p className="mt-1 text-xs text-mist">
          Sell a period over WhatsApp, then generate a code and send it. One coupon = one period, one use, no
          auto-renew.
        </p>

        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <div>
            <Label>Days</Label>
            <Input value={couponDays} onChange={(e) => setCouponDays(e.target.value)} inputMode="numeric" />
          </div>
          <div>
            <Label>How many</Label>
            <Input value={couponCount} onChange={(e) => setCouponCount(e.target.value)} inputMode="numeric" />
          </div>
          <div>
            <Label>Price NPR</Label>
            <Input value={couponCost} onChange={(e) => setCouponCost(e.target.value)} inputMode="numeric" />
          </div>
          <div>
            <Label>Note</Label>
            <Input value={couponNote} onChange={(e) => setCouponNote(e.target.value)} placeholder="Who paid / txn" />
          </div>
        </div>

        <Button className="mt-3" disabled={couponBusy} onClick={() => void createCoupons()}>
          {couponBusy ? <Spinner /> : 'Generate coupon'}
        </Button>

        {freshCodes.length ? (
          <div className="mt-3 rounded-2xl border border-punch/30 bg-punch/5 p-3">
            <p className="text-xs text-mist">Send this over WhatsApp:</p>
            {freshCodes.map((code) => (
              <p key={code} className="mt-1 font-mono text-sm tracking-wider text-white">
                {code}
              </p>
            ))}
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => void navigator.clipboard?.writeText(freshCodes.join('\n'))}
            >
              Copy
            </Button>
          </div>
        ) : null}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-mist">
              <tr>
                <th className="py-1 pr-3">Code</th>
                <th className="py-1 pr-3">Days</th>
                <th className="py-1 pr-3">Used</th>
                <th className="py-1 pr-3">Redeemed by</th>
                <th className="py-1 pr-3">Created</th>
                <th className="py-1" />
              </tr>
            </thead>
            <tbody className="text-white">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-2 text-mist">
                    No coupons yet.
                  </td>
                </tr>
              ) : null}
              {coupons.map((coupon) => (
                <tr key={coupon.code} className="border-t border-line/60">
                  <td className="py-1.5 pr-3 font-mono">{coupon.code}</td>
                  <td className="py-1.5 pr-3">{coupon.days}</td>
                  <td className="py-1.5 pr-3">
                    {coupon.used_count}/{coupon.max_uses}
                  </td>
                  <td className="py-1.5 pr-3">{coupon.redeemed_by ?? '—'}</td>
                  <td className="py-1.5 pr-3">{new Date(coupon.created_at).toLocaleDateString()}</td>
                  <td className="py-1.5">
                    {coupon.revoked ? (
                      <span className="text-mist">revoked</span>
                    ) : coupon.used_count >= coupon.max_uses ? (
                      <span className="text-mist">spent</span>
                    ) : (
                      <button
                        type="button"
                        className="text-red-300 underline"
                        disabled={couponBusy}
                        onClick={() => void revokeCoupon(coupon.code)}
                      >
                        revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <p className="text-sm text-white">Settings</p>
        <p className="mt-1 text-xs text-mist">JSON, saved straight to the database. Limits, NPR pricing, languages, AI models, feature flags.</p>
        <div className="mt-3 space-y-3">
          {SETTING_KEYS.map((key) => (
            <div key={key}>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-mist">{key}</span>
                <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => void saveSetting(key)}>
                  {busy === key ? <Spinner /> : 'Save'}
                </Button>
              </div>
              <Textarea
                rows={key === 'pricing' || key === 'limits' ? 8 : 5}
                value={draft[key] ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                className="font-mono text-xs"
              />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <p className="text-sm text-white">System events</p>
        <div className="mt-2 space-y-1 text-xs">
          {events.length === 0 ? <p className="text-mist">Nothing logged. Good sign.</p> : null}
          {events.map((event) => (
            <p key={event.id} className={event.level === 'error' ? 'text-red-300' : 'text-mist'}>
              {new Date(event.created_at).toLocaleString()} · {event.source} · {event.message}
            </p>
          ))}
        </div>
      </Card>
    </div>
  )
}
