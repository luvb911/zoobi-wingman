import { describe, expect, it } from 'vitest'
import { manualPrompt, pickupPrompt, screenshotPrompt, systemPrompt } from '../../supabase/functions/_shared/prompts.ts'

describe('system prompt', () => {
  it('carries the chosen language register and every selected vibe', () => {
    const prompt = systemPrompt({ language: 'nepanglish', vibes: ['roast', 'cute'] })
    expect(prompt).toContain('Nepanglish')
    expect(prompt).toContain('k gardai chau')
    expect(prompt).toContain('Roast')
    expect(prompt).toContain('Cute')
    expect(prompt).toContain('blend these naturally')
  })

  it('bans non-Roman scripts and keeps the 18+ guardrails', () => {
    const prompt = systemPrompt({ language: 'hindi_english', vibes: [] })
    expect(prompt).toMatch(/Never write Devanagari/)
    expect(prompt).toMatch(/Adults only/)
    expect(prompt).toMatch(/No manipulation/)
  })

  it('uses the Maithili register when chosen', () => {
    const prompt = systemPrompt({ language: 'maithili_english', vibes: ['flirty'] })
    expect(prompt).toContain('ki karait chhi')
  })
})

describe('feature prompts', () => {
  it('tells the vision model to refuse an unreadable screenshot', () => {
    const prompt = screenshotPrompt({ language: 'nepanglish', vibes: ['funny'] })
    expect(prompt).toContain('"readable" to false')
    expect(prompt).toContain('Never guess')
    expect(prompt).toContain('exactly 3 replies')
  })

  it('embeds the manually typed conversation verbatim', () => {
    const prompt = manualPrompt({ language: 'nepanglish', vibes: ['flirty'], text: 'She said she is bored.' })
    expect(prompt).toContain('She said she is bored.')
  })

  it('names the pickup category and count', () => {
    const prompt = pickupPrompt({ language: 'nepanglish', category: 'instagram', count: 6 })
    expect(prompt).toContain('Instagram DM openers')
    expect(prompt).toContain('Write 6 original pickup lines')
  })
})
