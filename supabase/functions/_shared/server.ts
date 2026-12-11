import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import type { AiConfig, AiProvider } from './ai.ts'

export function env(name: string, fallback = ''): string {
  return Deno.env.get(name) ?? fallback
}

export function requireEnv(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing required secret: ${name}`)
  return value
}

export const SUPABASE_URL = env('SUPABASE_URL')
const ANON_KEY = env('SUPABASE_ANON_KEY')
const SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY')

/** Acts as the caller: RLS applies, auth.uid() works inside SQL functions. */
export function userClient(req: Request): SupabaseClient {
  const authorization = req.headers.get('Authorization') ?? ''
  return createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  })
}

/** Bypasses RLS. Only for server-verified money and housekeeping. */
export function serviceClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
}

export async function requireUser(req: Request): Promise<{ id: string; email: string | null }> {
  const client = userClient(req)
  const { data, error } = await client.auth.getUser()
  if (error || !data?.user) throw new Error('unauthenticated')
  return { id: data.user.id, email: data.user.email ?? null }
}

export interface AiSettings {
  provider?: string
  text_model?: string
  vision_model?: string
  max_output_tokens?: number
}

export async function readAiConfig(): Promise<AiConfig> {
  const supabase = serviceClient()
  const { data } = await supabase.from('app_settings').select('setting_value').eq('setting_key', 'ai').maybeSingle()
  const settings = (data?.setting_value ?? {}) as AiSettings
  const provider = (settings.provider ?? env('AI_PROVIDER', 'openai_compatible')) as AiProvider
  return {
    provider,
    baseUrl: env('AI_BASE_URL', provider === 'gemini' ? 'https://generativelanguage.googleapis.com/v1beta' : 'https://api.openai.com/v1'),
    apiKey: env('AI_API_KEY'),
    textModel: settings.text_model ?? env('AI_TEXT_MODEL', 'gpt-4o-mini'),
    visionModel: settings.vision_model ?? env('AI_VISION_MODEL', settings.text_model ?? 'gpt-4o-mini'),
    maxOutputTokens: Number(settings.max_output_tokens ?? 700),
  }
}

export async function readSetting<T>(key: string): Promise<T | null> {
  const supabase = serviceClient()
  const { data } = await supabase.from('app_settings').select('setting_value').eq('setting_key', key).maybeSingle()
  return (data?.setting_value ?? null) as T | null
}

export async function recordEvent(level: 'info' | 'warn' | 'error', source: string, message: string, meta: Record<string, unknown> = {}) {
  try {
    const supabase = serviceClient()
    await supabase.from('system_events').insert({ level, source, message: message.slice(0, 800), meta })
  } catch {
    /* logging must never break the request */
  }
}
