import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { useApp } from '../../lib/useAuth'
import { LANGUAGE_META, VIBE_META } from '../../lib/copy'
import { Button } from '../../components/ui/Button'
import { Logo } from '../../components/brand/Logo'
import { Spinner } from '../../components/ui/Spinner'
import { cn } from '../../lib/utils'

export function Onboarding() {
  const navigate = useNavigate()
  const { session, profile, refresh } = useApp()
  const [step, setStep] = useState(0)
  const [language, setLanguage] = useState<string>(profile?.chatting_language ?? '')
  const [vibes, setVibes] = useState<string[]>(profile?.texting_vibes ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(complete: boolean) {
    if (!supabase || !session) {
      navigate('/app')
      return
    }
    setBusy(true)
    setError(null)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        chatting_language: language || null,
        texting_vibes: vibes,
        onboarding_completed: complete,
      })
      .eq('id', session.user.id)
    setBusy(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    await refresh()
    navigate('/app')
  }

  return (
    <div className="min-h-dvh bg-ink px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-8 text-center">
          <Logo className="mx-auto h-14 w-14 rounded-2xl" />
          <p className="mt-3 text-xs uppercase tracking-wider text-mist">
            Step {step + 1} of 2
          </p>
        </div>

        <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {step === 0 ? (
            <>
              <h1 className="display text-2xl leading-tight text-white">
                What language do you usually chat with your partner or crush in?
              </h1>
              <p className="mt-2 text-sm text-mist">You can change this any time in Settings.</p>
              <div className="mt-5 space-y-2">
                {LANGUAGE_META.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setLanguage(lang.id)}
                    className={cn(
                      'w-full rounded-2xl border px-4 py-4 text-left transition',
                      language === lang.id
                        ? 'border-punch bg-punch/15'
                        : 'border-line bg-charcoal hover:border-punch/50',
                    )}
                  >
                    <p className="text-[15px] text-white">{lang.native}</p>
                    <p className="mt-0.5 text-xs text-mist">{lang.short}</p>
                  </button>
                ))}
              </div>
              <Button full size="lg" className="mt-5" disabled={!language} onClick={() => setStep(1)}>
                Next
              </Button>
            </>
          ) : (
            <>
              <h1 className="display text-2xl leading-tight text-white">What's your texting vibe? 😏</h1>
              <p className="mt-2 text-sm text-mist">Pick as many as you want. ZOOBI blends them.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {VIBE_META.map((vibe) => {
                  const active = vibes.includes(vibe.id)
                  return (
                    <button
                      key={vibe.id}
                      type="button"
                      onClick={() =>
                        setVibes(active ? vibes.filter((v) => v !== vibe.id) : [...vibes, vibe.id])
                      }
                      className={cn(
                        'rounded-full border px-4 py-2.5 text-sm transition',
                        active ? 'border-punch bg-punch/20 text-white' : 'border-line bg-charcoal text-mist',
                      )}
                    >
                      {vibe.emoji} {vibe.label}
                    </button>
                  )
                })}
              </div>
              {error ? <p className="mt-3 text-xs text-red-300">{error}</p> : null}
              <div className="mt-6 space-y-2">
                <Button full size="lg" disabled={busy} onClick={() => void save(true)}>
                  {busy ? <Spinner /> : 'Start cooking 🔥'}
                </Button>
                <Button variant="ghost" full disabled={busy} onClick={() => void save(true)}>
                  Skip for now
                </Button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  )
}
