import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

export const functionsUrl = import.meta.env.VITE_FUNCTIONS_URL ?? (url ? `${url}/functions/v1` : '')

export const appUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : ''
