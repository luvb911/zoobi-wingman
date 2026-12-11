import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { callFunction } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/useAuth'
import { LANGUAGE_META, VIBE_META } from '../../lib/copy'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Dialog } from '../../components/ui/Dialog'
import { Spinner } from '../../components/ui/Spinner'
import { VibePicker } from '../../components/VibePicker'
import { cn } from '../../lib/utils'

export function Settings() {
  const navigate = useNavigate()
  const { profile, session, refresh, signOut } = useApp()
  const [language, setLanguage] = useState(profile?.chatting_language ?? 'nepanglish')
  const [vibes, setVibes] = useState<string[]>(profile?.texting_vibes ?? [])
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function savePreferences() {
    if (!supabase || !session) return
    setBusy('prefs')
    const { error } = await supabase
      .from('profiles')
      .update({ chatting_language: language, texting_vibes: vibes })
      .eq('id', session.user.id)
    await refresh()
    setBusy(null)
    setNotice(error ? error.message : 'Preferences saved.')
  }

  async function clearHistory() {
    if (!supabase || !session) return
    setBusy('history')
    const { error } = await supabase.from('generation_history').delete().eq('user_id', session.user.id)
    setBusy(null)
    setNotice(error ? error.message : 'Generation history cleared.')
  }

  async function deleteAccount() {
    setBusy('delete')
    try {
      await callFunction('account-delete', { confirm: 'DELETE' })
      await signOut()
      navigate('/')
    } catch (err) {
      setNotice((err as Error).message)
    } finally {
      setBusy(null)
      setConfirmDelete(false)
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="display text-2xl text-white">Settings</h1>

      <Card>
        <p className="mb-3 text-sm text-white">Chatting language</p>
        <div className="space-y-2">
          {LANGUAGE_META.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLanguage(item.id)}
              className={cn(
                'w-full rounded-2xl border px-4 py-3 text-left text-sm transition',
                language === item.id ? 'border-punch bg-punch/15 text-white' : 'border-line text-mist',
              )}
            >
              {item.native}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <p className="mb-3 text-sm text-white">Texting vibes</p>
        <VibePicker value={vibes} onChange={setVibes} />
        <p className="mt-3 text-xs text-mist">
          {vibes.length === 0
            ? 'Nothing selected: ZOOBI falls back to flirty.'
            : vibes.map((v) => VIBE_META.find((m) => m.id === v)?.label ?? v).join(' + ')}
        </p>
      </Card>

      <Button full disabled={busy !== null} onClick={() => void savePreferences()}>
        {busy === 'prefs' ? <Spinner /> : 'Save preferences'}
      </Button>

      {notice ? <p className="text-center text-xs text-punch-soft">{notice}</p> : null}

      <Card>
        <p className="text-sm text-white">Your data</p>
        <p className="mt-1 text-xs leading-relaxed text-mist">
          ZOOBI keeps usage counts, your preferences and a generation history with no conversation text. Screenshots are
          never stored.
        </p>
        <div className="mt-3 space-y-2">
          <Button variant="outline" full disabled={busy !== null} onClick={() => void clearHistory()}>
            {busy === 'history' ? <Spinner /> : 'Clear generation history'}
          </Button>
          <Button variant="danger" full onClick={() => setConfirmDelete(true)}>
            Delete my account
          </Button>
        </div>
      </Card>

      <Button variant="ghost" full onClick={() => void signOut()}>
        Log out
      </Button>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} title="Delete your account?">
        <p className="text-sm text-mist">
          This removes your profile, preferences, usage records and history. Payment records are kept only as long as
          Nepali law requires. This cannot be undone.
        </p>
        <div className="mt-5 flex gap-2">
          <Button variant="danger" full disabled={busy !== null} onClick={() => void deleteAccount()}>
            {busy === 'delete' ? <Spinner /> : 'Yes, delete it'}
          </Button>
          <Button variant="ghost" full onClick={() => setConfirmDelete(false)}>
            Keep my account
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
