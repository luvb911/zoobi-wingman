export interface QuotaRpcRow {
  outcome: string
  used: number
  daily_limit: number
  plan: 'free' | 'premium'
}

export interface QuotaClient {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>
}

export interface QuotaResult {
  outcome: string
  used: number
  dailyLimit: number
  plan: 'free' | 'premium'
}

export async function reserveQuota(
  client: QuotaClient,
  feature: 'screenshot' | 'manual' | 'pickup',
  requestId: string,
): Promise<QuotaResult> {
  const { data, error } = await client.rpc('reserve_generation', {
    p_feature: feature,
    p_request_id: requestId,
  })
  if (error) throw new Error(`reserve_generation failed: ${error.message}`)
  const row = (Array.isArray(data) ? data[0] : data) as QuotaRpcRow | null
  if (!row) throw new Error('reserve_generation returned no row')
  return {
    outcome: row.outcome,
    used: Number(row.used ?? 0),
    dailyLimit: Number(row.daily_limit ?? 0),
    plan: row.plan === 'premium' ? 'premium' : 'free',
  }
}

export async function finalizeQuota(
  client: QuotaClient,
  requestId: string,
  status: 'succeeded' | 'failed',
  meta: { language?: string; vibes?: string[]; model?: string } = {},
): Promise<string> {
  const { data, error } = await client.rpc('finalize_generation', {
    p_request_id: requestId,
    p_status: status,
    p_language: meta.language ?? null,
    p_vibes: meta.vibes ?? [],
    p_model: meta.model ?? null,
  })
  if (error) throw new Error(`finalize_generation failed: ${error.message}`)
  return String(data ?? 'unknown')
}
