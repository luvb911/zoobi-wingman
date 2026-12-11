//
import { createClient } from 'npm:@supabase/supabase-js@2'

type Feature = 'screenshot' | 'manual' | 'pickup'
type Lang = 'nepanglish' | 'hindi_english' | 'maithili_english'
type Vibe = 'roast' | 'funny' | 'flirty' | 'cute' | 'confident'
type Pickup = 'funny' | 'flirty' | 'cute' | 'bold' | 'smooth' | 'instagram'

const CORS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-max-age': '86400',
}
const MSG: Record<string, string> = {
  unauthenticated: 'Please sign in again.',
  invalid_request: 'That request looked malformed. Try again.',
  quota_exceeded: "You've used all your free rizz today 💀",
  premium_required: 'Manual chat generation is a Premium feature.',
  disabled: 'That feature is turned off right now.',
  rate_limited: 'Slow down a second, then try again.',
  missing_image: 'Attach a screenshot first.',
  invalid_image: "That file didn't look like an image.",
  image_too_large: 'That screenshot is too big. Try a smaller crop.',
  unsupported_image_type: 'Use a PNG, JPG or WebP screenshot.',
  image_type_mismatch: 'That file is not the type it claims to be.',
  missing_text: 'Type the message you want help with.',
  text_too_short: 'Add a bit more of the conversation.',
  text_too_long: 'Keep it under 2000 characters.',
  missing_request_id: 'Missing request id.',
  invalid_request_id: 'Malformed request id.',
  unreadable: "ZOOBI couldn't read that screenshot. Try a cleaner crop.",
  ai_timeout: 'The AI took too long. Nothing was charged, try again.',
  ai_rate_limited: 'The AI is busy. Nothing was charged, try again.',
  ai_auth: 'AI is not configured yet.',
  ai_failed: 'Something went wrong generating that. Nothing was charged.',
  server_error: 'Something went wrong on our side.',
}
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })
const fail = (code: string, s = 400, extra: Record<string, unknown> = {}) => json({ error: code, message: MSG[code] ?? 'Something went wrong.', ...extra }, s)

const LANGS: Record<Lang, { label: string; short: string; brief: string; example: string }> = {
  nepanglish: {
    label: 'Nepali + English Text',
    short: 'Nepanglish',
    brief: 'Nepali mixed with English, written in Roman letters the way Kathmandu college students actually text. Short, casual, code-switched mid-sentence when it feels natural ("k gardai chau", "aaja ta free chhu", "lol"). Never stiff, never translated-from-a-textbook.',
    example: 'K gardai chau? Aaja timro yaad aayo haha.',
  },
  hindi_english: {
    label: 'Hindi + English Text',
    short: 'Hindi-English',
    brief: 'Hindi mixed with English in Roman letters, the way urban Indian and Nepali Hindi speakers text. Relaxed Hinglish: "arey", "yaar", "matlab", "sach mein", with English words dropped in naturally. No formal shudh Hindi, no filmy overacting.',
    example: 'Arey, tumse baat karke mood automatically better ho jata hai.',
  },
  maithili_english: {
    label: 'Maithili + English Text',
    short: 'Maithili-English',
    brief: 'Maithili mixed with English in Roman letters, natural for Mithila / Janakpur speakers. Everyday Maithili markers like "ki karait chhi", "tohar", "nhi", "bhale" with English mixed in. Warm and familiar, never a literal translation.',
    example: 'Ki karait chhi? Tohar message dekh ke smile aa gel.',
  },
}
const VIBES: Record<Vibe, { label: string; emoji: string; brief: string }> = {
  roast: { label: 'Roast', emoji: '😈', brief: 'Playful teasing and witty comebacks. Light sarcasm, never cruel, never about looks, family, caste or body.' },
  funny: { label: 'Funny', emoji: '💀', brief: 'Genuinely funny and a little unhinged, absurd comparisons, self-aware humour. Clever, not a dad joke.' },
  flirty: { label: 'Flirty', emoji: '😏', brief: 'Smooth and charming with a clear spark of interest. Suggestive but never explicit or pushy.' },
  cute: { label: 'Cute', emoji: '🥹', brief: 'Sweet, warm and a bit soft. Wholesome affection, small compliments, gentle teasing.' },
  confident: { label: 'Confident', emoji: '🔥', brief: 'Direct, self-assured, zero desperation. Says what it wants without over-explaining or begging.' },
}
const PICKUPS: Pickup[] = ['funny', 'flirty', 'cute', 'bold', 'smooth', 'instagram']
const PICKUP_BRIEF: Record<Pickup, string> = {
  funny: 'Make them laugh out loud before they even reply. Absurd, self-aware, meme-adjacent.',
  flirty: 'Clear interest with a teasing edge. Charming, a little bold, never crude.',
  cute: 'Soft, wholesome, disarming. Feels like a small compliment that lands.',
  bold: 'Direct and fearless. Says the thing everyone else is too scared to say.',
  smooth: 'Effortless and classy. Zero cringe, reads like it was written by a person who has done this before.',
  instagram: 'Instagram DM openers for a story reply or a first message. References the story or profile naturally.',
}

const SAFETY = `Hard rules, no exceptions:
- Adults only. Keep everything PG-13: no explicit sexual content, no sexting, no requests for photos.
- No manipulation, negging, guilt-tripping, love-bombing, or pressure. No pretending to be someone else.
- No slurs, no body-shaming, no comments about caste, religion, skin colour or family.
- Never claim guaranteed romantic success. Never write as if you are the user's dating profile.`
const OUTPUT = `Output rules:
- Roman letters only. Never write Devanagari, Tamil, Bengali or any other non-Latin script, not even one word.
- Sound like a real 20-something person texting, not an assistant. No "As an AI", no labels, no explanations inside the reply.
- 1-2 short sentences per reply, under 200 characters. Lowercase is fine. Emoji only if it fits naturally.
- Every reply must be genuinely different in angle, not a reworded twin. Never repeat the same opener across replies.
- No hashtags, no quotes around the reply, no numbered lists.
- Reply to what was actually said. Never invent messages that are not there.`
const SHAPE = `{"readable": true, "reason": null, "latest_message": "<the message being replied to, verbatim>", "context": "<one short line on the tone, max 120 chars>", "replies": [{"text": "<reply>", "angle": "<2-4 words>"}, {"text": "<reply>", "angle": "<2-4 words>"}, {"text": "<reply>", "angle": "<2-4 words>"}]}`

function systemPrompt(language: Lang, vibes: Vibe[]): string {
  const lang = LANGS[language]
  const list = vibes.length ? vibes : (['flirty'] as Vibe[])
  const lines = list.map((v) => `- ${VIBES[v].label} ${VIBES[v].emoji}: ${VIBES[v].brief}`).join('\n')
  return `You are ZOOBI, an AI wingman for adults in Nepal. Your job is to help a person write the reply they actually want to send in a chat.

LANGUAGE — ${lang.label} (${lang.short}):
${lang.brief}
Example of the register: "${lang.example}"

TEXTING VIBE${list.length > 1 ? 'S (blend these naturally, do not switch between them sentence by sentence)' : ''}:
${lines}

${OUTPUT}

${SAFETY}`
}

function promptFor(feature: Feature, language: Lang, vibes: Vibe[], extra: string | undefined, text: string, category: Pickup, count: number): string {
  if (feature === 'screenshot') {
    return `The attached image is a screenshot of a chat from WhatsApp, Instagram, Tinder, Bumble or a similar app.

Work through this silently before answering:
1. Read the visible bubbles and work out which side is the ZOOBI user and which side is the other person.
2. Transcribe only the messages you can actually see.
3. Find the latest message the user has to reply to.
4. If the screenshot is not a chat, is blurred, is cropped so the messages cannot be read, or contains no message to reply to, set "readable" to false and explain why in "reason". Never guess or invent a conversation.

Return JSON exactly in this shape:
${SHAPE}

Give exactly 3 replies.${extra ? `\nExtra instruction from the user: ${extra}` : ''}`
  }
  if (feature === 'manual') {
    return `The user typed this themselves. It may be one message they received, or a short back-and-forth.

"""
${text}
"""

Work out the latest message that needs a reply, then write 3 distinct replies to it.

Return JSON exactly in this shape:
${SHAPE}

If the text is gibberish or has nothing to reply to, set "readable" to false with a short "reason".${extra ? `\nExtra instruction from the user: ${extra}` : ''}`
  }
  const lang = LANGS[language]
  return `Write ${count} original pickup lines / conversation openers in ${lang.label} (${lang.short}).
${lang.brief}
Register example: "${lang.example}"

Category — ${category}: ${PICKUP_BRIEF[category]}

Rules: every line must work as a first message or a reply to a story. No recycled lines from the internet. No lines about looks alone. Nothing that would embarrass the sender if it were screenshotted.

Return JSON exactly in this shape:
{"lines": [{"text": "<line>", "angle": "<2-4 words>"}]}

${OUTPUT}`
}

const BANNED = /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0C00-\u0C7F\u0D00-\u0D7F]/

function cleanReplies(raw: string[], max = 3): string[] {
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const text = item
      .replace(/^\s*(?:\d+[).\]]|[-*•])\s*/, '')
      .replace(/^["'“”](.*)["'“”]$/s, '$1')
      .replace(/\s+/g, ' ')
      .trim()
    if (!text || BANNED.test(text)) continue
    if (text.length < 2 || text.length > 400) continue
    const key = text.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (out.some((o) => o.toLowerCase().replace(/[^a-z0-9]/g, '') === key)) continue
    out.push(text)
    if (out.length >= max) break
  }
  return out
}

function extractJson(raw: string): Record<string, any> | null {
  if (!raw) return null
  const cleaned = raw.replace(/```json/gi, '```').trim()
  const fenced = cleaned.match(/```([\s\S]*?)```/)
  for (const candidate of [fenced?.[1], cleaned]) {
    if (!candidate) continue
    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start === -1 || end <= start) continue
    try {
      const parsed = JSON.parse(candidate.slice(start, end + 1))
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch {
      /* next candidate */
    }
  }
  return null
}

class AiError extends Error {
  code: string
  status?: number
  constructor(code: string, message: string, status?: number) {
    super(message)
    this.name = 'AiError'
    this.code = code
    this.status = status
  }
}

interface AiConfig {
  baseUrl: string
  apiKey: string
  textModel: string
  visionModel: string
  maxOutputTokens: number
}

interface ImagePayload {
  mimeType: string
  base64: string
}

function readGemini(payload: any): string {
  const parts = payload?.candidates?.[0]?.content?.parts
  return Array.isArray(parts) ? parts.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join('') : ''
}

async function complete(cfg: AiConfig, system: string, user: string, image?: ImagePayload): Promise<{ text: string; model: string }> {
  const model = image ? cfg.visionModel : cfg.textModel
  if (!cfg.apiKey) throw new AiError('auth', 'AI provider key is not configured')

  let last: AiError | null = null
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const parts: any[] = [{ text: user }]
      if (image) parts.push({ inline_data: { mime_type: image.mimeType, data: image.base64 } })
      const res = await fetch(`${cfg.baseUrl.replace(/\/+$/, '')}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': cfg.apiKey },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { temperature: 0.95, maxOutputTokens: cfg.maxOutputTokens, responseMimeType: 'application/json' },
        }),
      })

      if (res.status === 401 || res.status === 403) throw new AiError('auth', `AI provider rejected the key (${res.status})`, res.status)
      if (res.status === 429) throw new AiError('rate_limited', 'AI provider is rate limiting us', 429)
      if (!res.ok) {
        const body = await res.text().catch(() => '')
        throw new AiError('provider', `AI provider error ${res.status}: ${body.slice(0, 300)}`, res.status)
      }
      const payload = await res.json().catch(() => null)
      if (!payload) throw new AiError('bad_response', 'AI provider returned a non-JSON body', res.status)
      const text = readGemini(payload)
      if (!text.trim()) throw new AiError('empty', 'AI provider returned an empty completion')
      return { text, model }
    } catch (err) {
      const error =
        err instanceof AiError
          ? err
          : (err as Error)?.name === 'AbortError'
            ? new AiError('timeout', 'AI provider timed out')
            : new AiError('network', (err as Error)?.message ?? 'AI provider unreachable')
      last = error
      const retryable = error.code === 'rate_limited' || error.code === 'provider' || error.code === 'network'
      if (!retryable || attempt === 2) throw error
      await new Promise((r) => setTimeout(r, 500 * attempt))
    } finally {
      clearTimeout(timer)
    }
  }
  throw last ?? new AiError('provider', 'AI provider call failed')
}

interface Parsed {
  readable: boolean
  reason: string | null
  latestMessage: string | null
  context: string | null
  items: { text: string; angle: string }[]
}

function parsePayload(raw: string, feature: Feature): Parsed {
  const data = extractJson(raw)
  if (!data) throw new AiError('bad_response', 'AI reply was not valid JSON')
  const pick = (list: any) =>
    (Array.isArray(list) ? list : []).map((i: any) =>
      typeof i === 'string' ? { text: i, angle: '' } : { text: String(i?.text ?? ''), angle: String(i?.angle ?? '') },
    )
  if (feature === 'pickup') {
    return { readable: true, reason: null, latestMessage: null, context: null, items: pick(data.lines) }
  }
  return {
    readable: data.readable !== false,
    reason: typeof data.reason === 'string' ? data.reason.slice(0, 200) : null,
    latestMessage: typeof data.latest_message === 'string' ? data.latest_message.slice(0, 500) : null,
    context: typeof data.context === 'string' ? data.context.slice(0, 200) : null,
    items: pick(data.replies),
  }
}

function assemble(parsed: Parsed, max: number) {
  const byText = new Map<string, string>()
  for (const item of parsed.items) byText.set(item.text, item.angle)
  const replies = cleanReplies(parsed.items.map((i) => i.text), max)
  return { replies, angles: replies.map((t) => byText.get(t) ?? '') }
}

const UNREADABLE = 'ZOOBI could not read that screenshot. Try a clearer crop of the chat.'

/** prompt -> provider -> guarded replies. A bad screenshot comes back readable:false, never invented. */
async function runGeneration(cfg: AiConfig, input: {
  feature: Feature
  language: Lang
  vibes: Vibe[]
  text: string
  image?: ImagePayload
  category: Pickup
  extra?: string
  count: number
}) {
  const system = systemPrompt(input.language, input.vibes)
  const user = promptFor(input.feature, input.language, input.vibes, input.extra, input.text, input.category, input.count)
  const image = input.feature === 'screenshot' ? input.image : undefined

  const first = await complete(cfg, system, user, image)
  let parsed = parsePayload(first.text, input.feature)
  let out = assemble(parsed, input.count)

  if (parsed.readable === false) {
    return { readable: false, reason: parsed.reason ?? UNREADABLE, latestMessage: null, context: null, replies: [] as string[], angles: [] as string[], model: first.model }
  }

  if (out.replies.length < Math.min(2, input.count)) {
    const again = await complete(
      cfg,
      system,
      `${user}\n\nYour previous answer broke a rule. Rewrite it and return the same JSON shape.\nEverything must be in Roman letters only. No Devanagari or any other non-Latin script at all. Keep every other rule.`,
      image,
    )
    parsed = parsePayload(again.text, input.feature)
    if (parsed.readable === false) {
      return { readable: false, reason: parsed.reason ?? UNREADABLE, latestMessage: null, context: null, replies: [] as string[], angles: [] as string[], model: again.model }
    }
    out = assemble(parsed, input.count)
  }

  if (out.replies.length === 0) throw new AiError('empty', 'ZOOBI could not produce a usable reply')
  return { readable: true, reason: null, latestMessage: parsed.latestMessage, context: parsed.context, replies: out.replies, angles: out.angles, model: first.model }
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const asUser = (req: Request) =>
  createClient(SUPABASE_URL, ANON, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false },
  })
const asService = () => createClient(SUPABASE_URL, SERVICE, { auth: { persistSession: false } })

async function readAiConfig(): Promise<AiConfig> {
  const { data } = await asService().from('app_settings').select('setting_value').eq('setting_key', 'ai').maybeSingle()
  const s = (data?.setting_value ?? {}) as Record<string, any>
  return {
    provider,
    baseUrl: Deno.env.get('AI_BASE_URL') ?? 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: Deno.env.get('AI_API_KEY') ?? '',
    textModel: s.text_model ?? Deno.env.get('AI_TEXT_MODEL') ?? 'gpt-4o-mini',
    visionModel: s.vision_model ?? Deno.env.get('AI_VISION_MODEL') ?? s.text_model ?? 'gpt-4o-mini',
    maxOutputTokens: Number(s.max_output_tokens ?? 700),
  }
}

async function recordEvent(message: string, meta: Record<string, unknown>) {
  try {
    await asService().from('system_events').insert({ level: 'error', source: 'generate', message: message.slice(0, 800), meta })
  } catch {
    /* logging must never break a request */
  }
}

const FEATURES: Feature[] = ['screenshot', 'manual', 'pickup']

function validateImage(input: unknown): { ok: true; value: ImagePayload } | { ok: false; error: string } {
  if (typeof input !== 'string' || !input) return { ok: false, error: 'missing_image' }
  const match = input.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/)
  const base64 = (match ? match[2] : input).replace(/\s/g, '')
  if (base64.length < 64) return { ok: false, error: 'invalid_image' }
  let binary: string
  try {
    binary = atob(base64)
  } catch {
    return { ok: false, error: 'invalid_image' }
  }
  if (binary.length > 4 * 1024 * 1024) return { ok: false, error: 'image_too_large' }
  const b = (i: number) => binary.charCodeAt(i)
  let sniffed: string | null = null
  if (binary.length > 8 && b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) sniffed = 'image/png'
  else if (binary.length > 3 && b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) sniffed = 'image/jpeg'
  else if (binary.length > 12 && b(0) === 0x52 && b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50) sniffed = 'image/webp'
  if (!sniffed) return { ok: false, error: 'unsupported_image_type' }
  if (match && match[1] !== sniffed) return { ok: false, error: 'image_type_mismatch' }
  return { ok: true, value: { mimeType: sniffed, base64 } }
}

function validateText(input: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof input !== 'string') return { ok: false, error: 'missing_text' }
  const text = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim()
  if (text.length < 2) return { ok: false, error: 'text_too_short' }
  if (text.length > 2000) return { ok: false, error: 'text_too_long' }
  return { ok: true, value: text }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { status: 204, headers: CORS })

  // Cheap health probe: proves the function booted, without touching the AI or the DB.
  if (req.method === 'GET') {
    return json({
      ok: true,
      fn: 'generate',
      ai_configured: Boolean(Deno.env.get('AI_API_KEY')),
      text_model: Deno.env.get('AI_TEXT_MODEL') ?? null,
      vision_model: Deno.env.get('AI_VISION_MODEL') ?? null,
    })
  }
  if (req.method !== 'POST') return fail('server_error', 405)

  let user: { id: string; email: string | null }
  try {
    const client = asUser(req)
    const { data, error } = await client.auth.getUser()
    if (error || !data?.user) throw new Error('unauthenticated')
    user = { id: data.user.id, email: data.user.email ?? null }
  } catch {
    return fail('unauthenticated', 401)
  }

  let body: any
  try {
    body = await req.json()
  } catch {
    return fail('invalid_request', 400)
  }

  const feature = body?.feature as Feature
  if (!FEATURES.includes(feature)) return fail('invalid_request', 400)

  const requestId = typeof body?.requestId === 'string' ? body.requestId.trim() : ''
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(requestId)) return fail(requestId ? 'invalid_request_id' : 'missing_request_id', 400)

  const service = asService()
  const { data: flagRow } = await service.from('app_settings').select('setting_value').eq('setting_key', 'features').maybeSingle()
  const flags = (flagRow?.setting_value ?? {}) as Record<string, boolean>
  const flagName = feature === 'screenshot' ? 'screenshot_enabled' : feature === 'manual' ? 'manual_text_enabled' : 'pickup_enabled'
  if (flags[flagName] === false) return fail('disabled', 403)

  const client = asUser(req)
  const { data: profile } = await client.from('profiles').select('chatting_language, texting_vibes').eq('id', user.id).maybeSingle()

  const language: Lang =
    typeof body?.language === 'string' && body.language in LANGS
      ? (body.language as Lang)
      : typeof profile?.chatting_language === 'string' && profile.chatting_language in LANGS
        ? (profile.chatting_language as Lang)
        : 'nepanglish'
  const rawVibes = Array.isArray(body?.vibes) && body.vibes.length ? body.vibes : (profile?.texting_vibes ?? [])
  const vibes = (Array.isArray(rawVibes) ? rawVibes : []).filter((v: unknown): v is Vibe => typeof v === 'string' && v in VIBES)
  const category: Pickup = PICKUPS.includes(body?.category) ? (body.category as Pickup) : 'flirty'

  let image: ImagePayload | undefined
  let text = ''
  if (feature === 'screenshot') {
    const checked = validateImage(body?.image)
    if (!checked.ok) return fail(checked.error, 400)
    image = checked.value
  }
  if (feature === 'manual') {
    const checked = validateText(body?.text)
    if (!checked.ok) return fail(checked.error, 400)
    text = checked.value
  }

  const extra = typeof body?.extraInstruction === 'string' ? body.extraInstruction.trim().slice(0, 200) || undefined : undefined
  const count = feature === 'pickup' ? Math.min(Math.max(Number(body?.count ?? 6), 3), 8) : 3

  const { data: reserved, error: reserveError } = await client.rpc('reserve_generation', { p_feature: feature, p_request_id: requestId })
  if (reserveError) {
    await recordEvent(`reserve_generation failed: ${reserveError.message}`, { userId: user.id, feature })
    return fail('server_error', 500)
  }
  const quota = (Array.isArray(reserved) ? reserved[0] : reserved) as { outcome: string; used: number; daily_limit: number; plan: string }
  if (!quota) return fail('server_error', 500)
  const usage = { used: Number(quota.used ?? 0), limit: Number(quota.daily_limit ?? 0), plan: quota.plan === 'premium' ? 'premium' : 'free' }

  if (quota.outcome !== 'reserved') {
    const map: Record<string, number> = { premium_required: 402, rate_limited: 429, quota_exceeded: 429 }
    const status = map[quota.outcome] ?? 409
    if (quota.outcome === 'duplicate') return json({ duplicate: true, message: 'That one is already generating.' })
    return fail(quota.outcome, status, { usage })
  }

  const finalize = (status: 'succeeded' | 'failed', model?: string) =>
    client
      .rpc('finalize_generation', {
        p_request_id: requestId,
        p_status: status,
        p_language: status === 'succeeded' ? language : null,
        p_vibes: status === 'succeeded' ? vibes : [],
        p_model: model ?? null,
      })
      .then(() => undefined)
      .catch(() => undefined)

  try {
    const cfg = await readAiConfig()
    const result = await runGeneration(cfg, { feature, language, vibes, text, image, category, extra, count })

    if (!result.readable) {
      await finalize('failed')
      return fail('unreadable', 422, { reason: result.reason })
    }

    await finalize('succeeded', result.model)
    return json({
      readable: true,
      replies: result.replies,
      angles: result.angles,
      context: result.context,
      latestMessage: result.latestMessage,
      language,
      vibes,
      usage,
    })
  } catch (err) {
    const error = err instanceof AiError ? err : null
    await finalize('failed')
    await recordEvent(error?.message ?? String((err as Error)?.message), { userId: user.id, feature })
    if (error?.code === 'timeout') return fail('ai_timeout', 504)
    if (error?.code === 'rate_limited') return fail('ai_rate_limited', 503)
    if (error?.code === 'auth') return fail('ai_auth', 500)
    return fail('ai_failed', 502)
  }
})
