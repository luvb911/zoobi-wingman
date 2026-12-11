import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isConfigured, supabase } from './supabase'
import { nepalToday } from './utils'

export interface Profile {
  id: string
  display_name: string | null
  email: string | null
  chatting_language: 'nepanglish' | 'hindi_english' | 'maithili_english' | null
  texting_vibes: string[] | null
  onboarding_completed: boolean
  timezone: string
  role: 'user' | 'admin'
}

export interface Limits {
  screenshot: number
  pickup: number
  manual: number
}

export interface Usage {
  screenshot: number
  pickup: number
  manual: number
}

interface AppState {
  session: Session | null
  profile: Profile | null
  plan: 'free' | 'premium'
  limits: Limits
  usage: Usage
  loading: boolean
  error: string | null
  isAdmin: boolean
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}

const FREE_LIMITS: Limits = { screenshot: 3, pickup: 10, manual: 0 }
const PREMIUM_LIMITS: Limits = { screenshot: 100, pickup: 200, manual: 100 }
const ZERO: Usage = { screenshot: 0, pickup: 0, manual: 0 }

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [plan, setPlan] = useState<'free' | 'premium'>('free')
  const [limits, setLimits] = useState<{ free: Limits; premium: Limits }>({ free: FREE_LIMITS, premium: PREMIUM_LIMITS })
  const [usage, setUsage] = useState<Usage>(ZERO)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      return
    }
    setError(null)
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const activeSession = sessionData.session
      setSession(activeSession)
      if (!activeSession) {
        setProfile(null)
        setPlan('free')
        setUsage(ZERO)
        setLoading(false)
        return
      }

      const [profileResult, planResult, usageResult, settingsResult] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', activeSession.user.id).maybeSingle(),
        supabase.rpc('current_plan'),
        supabase.from('usage_records').select('feature, usage_count').eq('usage_date', nepalToday()),
        supabase.from('app_settings').select('setting_key, setting_value').eq('setting_key', 'limits').maybeSingle(),
      ])

      setProfile((profileResult.data as Profile) ?? null)
      setPlan(planResult.data === 'premium' ? 'premium' : 'free')

      const nextUsage: Usage = { ...ZERO }
      for (const row of usageResult.data ?? []) {
        if (row.feature in nextUsage) nextUsage[row.feature as keyof Usage] = Number(row.usage_count ?? 0)
      }
      setUsage(nextUsage)

      const configured = settingsResult.data?.setting_value as { free?: Limits; premium?: Limits } | undefined
      if (configured?.free && configured?.premium) {
        setLimits({ free: { ...FREE_LIMITS, ...configured.free }, premium: { ...PREMIUM_LIMITS, ...configured.premium } })
      }
    } catch (err) {
      setError((err as Error)?.message ?? 'Could not load your account.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null)
        setProfile(null)
        setPlan('free')
        setUsage(ZERO)
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') void load()
    })
    return () => data.subscription.unsubscribe()
  }, [load])

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setUsage(ZERO)
  }, [])

  const value = useMemo<AppState>(
    () => ({
      session,
      profile,
      plan,
      limits: plan === 'premium' ? limits.premium : limits.free,
      usage,
      loading,
      error,
      isAdmin: profile?.role === 'admin',
      refresh: load,
      signOut,
    }),
    [session, profile, plan, limits, usage, loading, error, load, signOut],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export const backendConfigured = isConfigured
