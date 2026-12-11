import { AiError, completeJson, type AiConfig, type AiDeps } from './ai.ts'
import { cleanReplies, extractJsonObject } from './guard.ts'
import type { ChatLanguage } from './languages.ts'
import {
  manualPrompt,
  pickupPrompt,
  repairPrompt,
  screenshotPrompt,
  systemPrompt,
  type ReplyPromptInput,
} from './prompts.ts'
import type { PickupCategory, TextingVibe } from './vibes.ts'
import type { ImagePayload } from './validate.ts'

export type Feature = 'screenshot' | 'manual' | 'pickup'

export interface GenerationInput {
  feature: Feature
  language: ChatLanguage
  vibes: TextingVibe[]
  text?: string
  image?: ImagePayload
  category?: PickupCategory
  extraInstruction?: string
  count?: number
}

export interface GenerationOutput {
  readable: boolean
  reason: string | null
  latestMessage: string | null
  context: string | null
  replies: string[]
  angles: string[]
  model: string
}

interface ParsedPayload {
  readable: boolean
  reason: string | null
  latestMessage: string | null
  context: string | null
  items: { text: string; angle: string }[]
}

function parsePayload(raw: string, feature: Feature): ParsedPayload {
  const json = extractJsonObject(raw)
  if (!json) throw new AiError('bad_response', 'AI reply was not valid JSON')

  if (feature === 'pickup') {
    const lines = Array.isArray(json.lines) ? json.lines : []
    const items = lines.map((line: any) =>
      typeof line === 'string'
        ? { text: line, angle: '' }
        : { text: String(line?.text ?? ''), angle: String(line?.angle ?? '') },
    )
    return { readable: true, reason: null, latestMessage: null, context: null, items }
  }

  const replies = Array.isArray(json.replies) ? json.replies : []
  const items = replies.map((reply: any) =>
    typeof reply === 'string'
      ? { text: reply, angle: '' }
      : { text: String(reply?.text ?? ''), angle: String(reply?.angle ?? '') },
  )
  return {
    readable: json.readable !== false,
    reason: typeof json.reason === 'string' ? json.reason.slice(0, 200) : null,
    latestMessage: typeof json.latest_message === 'string' ? json.latest_message.slice(0, 500) : null,
    context: typeof json.context === 'string' ? json.context.slice(0, 200) : null,
    items,
  }
}

function assemble(parsed: ParsedPayload, max: number): { replies: string[]; angles: string[] } {
  const byText = new Map<string, string>()
  for (const item of parsed.items) byText.set(item.text, item.angle)
  const cleaned = cleanReplies(
    parsed.items.map((i) => i.text),
    max,
  )
  return { replies: cleaned, angles: cleaned.map((t) => byText.get(t) ?? '') }
}

/**
 * Runs one generation: prompt -> provider -> validated replies.
 * Never returns invented context: an unreadable screenshot comes back as readable:false.
 */
export async function runGeneration(
  config: AiConfig,
  input: GenerationInput,
  deps: AiDeps = {},
): Promise<GenerationOutput> {
  const replyInput: ReplyPromptInput = {
    language: input.language,
    vibes: input.vibes,
    extraInstruction: input.extraInstruction,
  }
  const system = systemPrompt(replyInput)
  const max = input.feature === 'pickup' ? (input.count ?? 6) : 3

  let user: string
  if (input.feature === 'screenshot') user = screenshotPrompt(replyInput)
  else if (input.feature === 'manual') user = manualPrompt({ ...replyInput, text: input.text ?? '' })
  else user = pickupPrompt({ language: input.language, category: input.category ?? 'flirty', count: max })

  const first = await completeJson(
    config,
    { system, user, image: input.feature === 'screenshot' ? input.image : undefined },
    deps,
  )
  let parsed = parsePayload(first.text, input.feature)
  let { replies, angles } = assemble(parsed, max)

  if (parsed.readable === false) {
    return {
      readable: false,
      reason: parsed.reason ?? 'ZOOBI could not read that screenshot. Try a clearer crop of the chat.',
      latestMessage: null,
      context: null,
      replies: [],
      angles: [],
      model: first.model,
    }
  }

  // A reply containing Devanagari is dropped by the guard; if too much was dropped,
  // ask once more rather than shipping a thin result.
  if (replies.length < Math.min(2, max)) {
    const repaired = await completeJson(
      config,
      {
        system,
        user: `${user}\n\n${repairPrompt()}`,
        image: input.feature === 'screenshot' ? input.image : undefined,
      },
      deps,
    )
    parsed = parsePayload(repaired.text, input.feature)
    if (parsed.readable === false) {
      return {
        readable: false,
        reason: parsed.reason ?? 'ZOOBI could not read that screenshot. Try a clearer crop of the chat.',
        latestMessage: null,
        context: null,
        replies: [],
        angles: [],
        model: repaired.model,
      }
    }
    const retry = assemble(parsed, max)
    replies = retry.replies
    angles = retry.angles
  }

  if (replies.length === 0) throw new AiError('empty', 'ZOOBI could not produce a usable reply')

  return {
    readable: true,
    reason: null,
    latestMessage: parsed.latestMessage,
    context: parsed.context,
    replies,
    angles,
    model: first.model,
  }
}
