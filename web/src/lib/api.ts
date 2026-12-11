import { functionsUrl, supabase } from './supabase'

export interface UsageInfo {
  used: number
  limit: number
  plan: 'free' | 'premium'
}

export class ApiError extends Error {
  code: string
  status: number
  usage?: UsageInfo
  reason?: string

  constructor(code: string, message: string, status: number, extra: { usage?: UsageInfo; reason?: string } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.usage = extra.usage
    this.reason = extra.reason
  }
}

export async function callFunction<T>(name: string, body: unknown): Promise<T> {
  if (!supabase) throw new ApiError('not_configured', 'ZOOBI is not connected to a backend yet.', 503)
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new ApiError('unauthenticated', 'Please sign in again.', 401)

  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string
  const response = await fetch(`${functionsUrl}/${name}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      apikey: anonKey,
    },
    body: JSON.stringify(body),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(
      payload?.error ?? 'server_error',
      payload?.message ?? 'Something went wrong.',
      response.status,
      { usage: payload?.usage, reason: payload?.reason },
    )
  }
  return payload as T
}

export interface GenerateResponse {
  readable: boolean
  replies: string[]
  angles: string[]
  context: string | null
  latestMessage: string | null
  language: string
  vibes: string[]
  usage: UsageInfo
  duplicate?: boolean
  message?: string
}
