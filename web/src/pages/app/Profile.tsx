import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/useAuth'
import { LANGUAGE_META, VIBE_META } from '../../lib/copy'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Label } from '../../components/ui/Field'
import { Spinner } from '../../components/ui/Spinner'
import { CouponRedeem } from '../../components/CouponRedeem'

export function Profile() {
  const { profile, session, plan, usage, refresh, signOut } = useApp()
  const [name, setName] = useState(profile?.display_name ?? '')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  async function saveName() {
    if (!supabase || !session) return
    setBusy(true)
    await supabase.from('profiles').update({ display_name: name.trim() || null }).eq('id', session.user.id)
    await refresh()
    setBusy(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  const language = LANGUAGE_META.find((l) => l.id === profile?.chatting_language)

  return (
    <div className="space-y-4">
      <h1 className="display text-2xl text-white">You</h1>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white">{profile?.display_name ?? 'No name yet'}</p>
            <p className="text-xs text-mist">{profile?.email ?? session?.user.email}</p>
          </div>
          {plan === 'premium' ? <Badge tone="blush">Premium</Badge> : <Badge tone="punch">Free</Badge>}
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <Label>Display name</Label>
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="What should ZOOBI call you?" />
              <Button onClick={() => void saveName()} disabled={busy}>
                {busy ? <Spinner /> : saved ? 'Saved' : 'Save'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <p className="text-sm text-white">Your setup</p>
        <div className="mt-2 space-y-1 text-sm text-mist">
          <p>Language: <span className="text-white">{language?.native ?? 'Not set'}</span></p>
          <p>
            Vibes:{' '}
            <span className="text-white">
              {profile?.texting_vibes?.length
                ? profile.texting_vibes
                    .map((v) => VIBE_META.find((meta) => meta.id === v)?.label ?? v)
                    .join(', ')
                : 'Not set'}
            </span>
          </p>
          <p>Screenshots used today: <span className="text-white">{usage.screenshot}</span></p>
          <p>Pickup lines used today: <span className="text-white">{usage.pickup}</span></p>
        </div>
        <Link to="/app/settings">
          <Button variant="outline" full className="mt-4">
            Edit preferences
          </Button>
        </Link>
      </Card>

      {plan === 'free' ? (
        <Link to="/app/upgrade">
          <Button full size="lg">
            Unlock Premium
          </Button>
        </Link>
      ) : (
        <Link to="/app/upgrade">
          <Button full size="lg" variant="outline">
            Extend Premium
          </Button>
        </Link>
      )}

      <CouponRedeem compact />

      <Button variant="ghost" full onClick={() => void signOut()}>
        Log out
      </Button>
      <p className="text-center text-[11px] text-mist/60">Rizz responsibly.</p>
    </div>
  )
}
