export type TextingVibe = 'roast' | 'funny' | 'flirty' | 'cute' | 'confident'

export interface VibeSpec {
  id: TextingVibe
  label: string
  emoji: string
  brief: string
}

export const VIBES: VibeSpec[] = [
  {
    id: 'roast',
    label: 'Roast',
    emoji: '😈',
    brief: 'Playful teasing and witty comebacks. Light sarcasm, never cruel, never about looks, family, caste or body.',
  },
  {
    id: 'funny',
    label: 'Funny',
    emoji: '💀',
    brief: 'Genuinely funny and a little unhinged, absurd comparisons, self-aware humour. Clever, not a dad joke.',
  },
  {
    id: 'flirty',
    label: 'Flirty',
    emoji: '😏',
    brief: 'Smooth and charming with a clear spark of interest. Suggestive but never explicit or pushy.',
  },
  {
    id: 'cute',
    label: 'Cute',
    emoji: '🥹',
    brief: 'Sweet, warm and a bit soft. Wholesome affection, small compliments, gentle teasing.',
  },
  {
    id: 'confident',
    label: 'Confident',
    emoji: '🔥',
    brief: 'Direct, self-assured, zero desperation. Says what it wants without over-explaining or begging.',
  },
]

export const VIBE_IDS = VIBES.map((v) => v.id)

export function isTextingVibe(value: unknown): value is TextingVibe {
  return VIBE_IDS.includes(value as TextingVibe)
}

export function normalizeVibes(input: unknown): TextingVibe[] {
  if (!Array.isArray(input)) return []
  const out: TextingVibe[] = []
  for (const raw of input) {
    if (isTextingVibe(raw) && !out.includes(raw)) out.push(raw)
  }
  return out
}

export const PICKUP_CATEGORIES = ['funny', 'flirty', 'cute', 'bold', 'smooth', 'instagram'] as const
export type PickupCategory = (typeof PICKUP_CATEGORIES)[number]

export function isPickupCategory(value: unknown): value is PickupCategory {
  return PICKUP_CATEGORIES.includes(value as PickupCategory)
}

export const PICKUP_CATEGORY_BRIEF: Record<PickupCategory, string> = {
  funny: 'Make them laugh out loud before they even reply. Absurd, self-aware, meme-adjacent.',
  flirty: 'Clear interest with a teasing edge. Charming, a little bold, never crude.',
  cute: 'Soft, wholesome, disarming. Feels like a small compliment that lands.',
  bold: 'Direct and fearless. Says the thing everyone else is too scared to say.',
  smooth: 'Effortless and classy. Zero cringe, reads like it was written by a person who has done this before.',
  instagram: 'Instagram DM openers for a story reply or a first message. References the story or profile naturally.',
}
