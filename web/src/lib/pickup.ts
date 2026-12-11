import { ApiError, type GenerateResponse } from './api'
import { supabase } from './supabase'
import { newRequestId } from './utils'

/**
 * Pickup lines come from the curated library in `public.pickup_lines`, not from
 * the model. One call = one quota unit, exactly like a generation, so the daily
 * limit and the usage meter behave the same on both paths.
 */
interface DrawRow {
  outcome: string
  used: number | null
  daily_limit: number | null
  plan: string | null
  line: string | null
  angle: string | null
}

const REFUSALS: Record<string, string> = {
  unauthenticated: 'Please sign in again.',
  quota_exceeded: "You've used all your free rizz today 💀",
  rate_limited: 'Slow down a second, then try again.',
  unavailable: 'No lines in that category yet. Try another one.',
}

export async function drawPickupLines(input: { language: string; category: string; count: number }): Promise<GenerateResponse> {
  if (!supabase) throw new ApiError('not_configured', 'ZOOBI is not connected to a backend yet.', 503)

  const { data, error } = await supabase.rpc('draw_pickup_lines', {
    p_request_id: newRequestId(),
    p_language: input.language,
    p_category: input.category,
    p_count: input.count,
  })

  if (error) throw new ApiError('server_error', 'Could not load lines just now. Try again.', 500)

  const rows = (data ?? []) as DrawRow[]
  const head = rows[0]
  if (!head) throw new ApiError('server_error', 'Could not load lines just now. Try again.', 500)

  const usage = {
    used: Number(head.used ?? 0),
    limit: Number(head.daily_limit ?? 0),
    plan: head.plan === 'premium' ? ('premium' as const) : ('free' as const),
  }

  if (head.outcome !== 'reserved') {
    const status = head.outcome === 'quota_exceeded' || head.outcome === 'rate_limited' ? 429 : head.outcome === 'unauthenticated' ? 401 : 409
    throw new ApiError(head.outcome, REFUSALS[head.outcome] ?? 'Something went wrong.', status, { usage })
  }

  const replies = rows.map((row) => row.line ?? '').filter((line) => line.length > 0)
  const angles = rows.filter((row) => (row.line ?? '').length > 0).map((row) => row.angle ?? '')

  return {
    readable: true,
    replies,
    angles,
    context: null,
    latestMessage: null,
    language: input.language,
    vibes: [],
    usage,
  }
}
