import { AiError } from '../_shared/ai.ts'
import { runGeneration, type Feature } from '../_shared/generation.ts'
import { errorResponse, json, log, preflight } from '../_shared/http.ts'
import { isChatLanguage, DEFAULT_LANGUAGE } from '../_shared/languages.ts'
import { isPickupCategory, normalizeVibes } from '../_shared/vibes.ts'
import { readAiConfig, readSetting, recordEvent, requireUser, serviceClient, userClient } from '../_shared/server.ts'
import { validateExtraInstruction, validateImage, validateRequestId, validateText } from '../_shared/validate.ts'
import { finalizeQuota, reserveQuota } from '../_shared/usage.ts'

const FEATURES: Feature[] = ['screenshot', 'manual', 'pickup']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return errorResponse('server_error', 405)

  let user: { id: string; email: string | null }
  try {
    user = await requireUser(req)
  } catch {
    return errorResponse('unauthenticated', 401)
  }

  let body: any
  try {
    body = await req.json()
  } catch {
    return errorResponse('invalid_request', 400)
  }

  const feature = body?.feature as Feature
  if (!FEATURES.includes(feature)) return errorResponse('invalid_request', 400)

  const requestId = validateRequestId(body?.requestId)
  if (!requestId.ok) return errorResponse(requestId.error, 400)

  const flags = await readSetting<Record<string, boolean>>('features')
  const flagName = feature === 'screenshot' ? 'screenshot_enabled' : feature === 'manual' ? 'manual_text_enabled' : 'pickup_enabled'
  if (flags && flags[flagName] === false) return errorResponse('disabled', 403)

  // Preferences come from the database, not from whatever the client claims.
  const supabase = userClient(req)
  const { data: profile } = await supabase
    .from('profiles')
    .select('chatting_language, texting_vibes')
    .eq('id', user.id)
    .maybeSingle()

  const language = isChatLanguage(body?.language)
    ? body.language
    : isChatLanguage(profile?.chatting_language)
      ? profile.chatting_language
      : DEFAULT_LANGUAGE
  const vibes = normalizeVibes(body?.vibes).length ? normalizeVibes(body?.vibes) : normalizeVibes(profile?.texting_vibes)

  let image
  let text: string | undefined
  let category
  if (feature === 'screenshot') {
    const validated = validateImage(body?.image)
    if (!validated.ok) return errorResponse(validated.error, 400)
    image = validated.value
  }
  if (feature === 'manual') {
    const validated = validateText(body?.text)
    if (!validated.ok) return errorResponse(validated.error, 400)
    text = validated.value
  }
  if (feature === 'pickup') {
    category = isPickupCategory(body?.category) ? body.category : 'flirty'
  }

  const quota = await reserveQuota(supabase, feature, requestId.value)
  if (quota.outcome !== 'reserved') {
    const status = quota.outcome === 'premium_required' ? 402 : quota.outcome === 'rate_limited' || quota.outcome === 'quota_exceeded' ? 429 : 409
    if (quota.outcome === 'duplicate') return json({ duplicate: true, message: 'That one is already generating.' })
    return errorResponse(quota.outcome, status, {
      usage: { used: quota.used, limit: quota.dailyLimit, plan: quota.plan },
    })
  }

  try {
    const config = await readAiConfig()
    const result = await runGeneration(config, {
      feature,
      language,
      vibes,
      text,
      image,
      category,
      extraInstruction: validateExtraInstruction(body?.extraInstruction),
      count: feature === 'pickup' ? Math.min(Math.max(Number(body?.count ?? 6), 3), 8) : undefined,
    })

    if (!result.readable) {
      await finalizeQuota(supabase, requestId.value, 'failed')
      return errorResponse('unreadable', 422, { reason: result.reason })
    }

    await finalizeQuota(supabase, requestId.value, 'succeeded', {
      language,
      vibes,
      model: result.model,
    })

    return json({
      readable: true,
      replies: result.replies,
      angles: result.angles,
      context: result.context,
      latestMessage: result.latestMessage,
      language,
      vibes,
      usage: { used: quota.used, limit: quota.dailyLimit, plan: quota.plan },
    })
  } catch (err) {
    const error = err instanceof AiError ? err : null
    await finalizeQuota(supabase, requestId.value, 'failed').catch(() => {})
    log('error', 'generate', error?.message ?? String((err as Error)?.message), { userId: user.id, feature })
    await recordEvent('error', 'generate', error?.message ?? String((err as Error)?.message), { userId: user.id, feature })

    if (error?.code === 'timeout') return errorResponse('ai_timeout', 504)
    if (error?.code === 'rate_limited') return errorResponse('ai_rate_limited', 503)
    if (error?.code === 'auth') return errorResponse('ai_auth', 500)
    return errorResponse('ai_failed', 502)
  }
})
