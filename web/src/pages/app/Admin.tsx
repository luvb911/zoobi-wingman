import { useCallback, useEffect, useState } from 'react'
import { callFunction } from '../../lib/api'
import { useApp } from '../../lib/useAuth'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { Textarea } from '../../components/ui/Field'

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
    if (!loading && isAdmin) void load()
  }, [loading, isAdmin, load])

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
      <Card>
        <p className="text-sm text-white">Admin only</p>
        <p className="mt-1 text-xs text-mist">
          This account is not an administrator. Set the role in Supabase with{' '}
          <code className="rounded bg-black/40 px-1">update public.profiles set role = 'admin' where email = 'you@example.com';</code>
        </p>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="display text-2xl text-white">Admin</h1>
        <Button size="sm" variant="outline" onClick={() => void load()} disabled={busy !== null}>
          Refresh
        </Button>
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
