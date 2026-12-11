/** Devanagari and other non-Roman scripts are banned in generated messages. */
const DISALLOWED_SCRIPTS = /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0C00-\u0C7F\u0D00-\u0D7F]/

export function hasDisallowedScript(text: string): boolean {
  return DISALLOWED_SCRIPTS.test(text)
}

/** True when the text is Roman script (allows emoji, punctuation, digits). */
export function isRomanScript(text: string): boolean {
  return !hasDisallowedScript(text)
}

/**
 * Drops any line the model wrote in a non-Roman script, and trims chatter like
 * "Here are your replies:". Returns [] when nothing usable is left.
 */
export function cleanReplies(raw: string[], max = 3): string[] {
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const text = item
      .replace(/^\s*(?:\d+[).\]]|[-*•])\s*/, '')
      .replace(/^["'“”](.*)["'“”]$/s, '$1')
      .replace(/\s+/g, ' ')
      .trim()
    if (!text) continue
    if (hasDisallowedScript(text)) continue
    if (text.length < 2 || text.length > 400) continue
    const key = text.toLowerCase().replace(/[^a-z0-9]/g, '')
    if (out.some((o) => o.toLowerCase().replace(/[^a-z0-9]/g, '') === key)) continue
    out.push(text)
    if (out.length >= max) break
  }
  return out
}

/** Tolerant JSON extraction: models sometimes wrap JSON in prose or fences. */
export function extractJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null
  const cleaned = raw.replace(/```json/gi, '```').trim()
  const fenced = cleaned.match(/```([\s\S]*?)```/)
  const candidates = [fenced?.[1], cleaned]
  for (const candidate of candidates) {
    if (!candidate) continue
    const start = candidate.indexOf('{')
    const end = candidate.lastIndexOf('}')
    if (start === -1 || end <= start) continue
    try {
      const parsed = JSON.parse(candidate.slice(start, end + 1))
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      /* try the next candidate */
    }
  }
  return null
}
