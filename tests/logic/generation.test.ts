import { describe, expect, it, vi } from 'vitest'
import { runGeneration } from '../../supabase/functions/_shared/generation.ts'
import type { AiConfig } from '../../supabase/functions/_shared/ai.ts'

const config: AiConfig = {
  provider: 'openai_compatible',
  baseUrl: 'https://ai.example.com/v1',
  apiKey: 'k',
  textModel: 't',
  visionModel: 'v',
  maxOutputTokens: 700,
}

function respond(payload: unknown, times = 1) {
  let calls = 0
  return vi.fn(async () => {
    calls++
    const body = Array.isArray(payload) ? payload[Math.min(calls - 1, payload.length - 1)] : payload
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(body) } }] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }) as unknown as typeof fetch
}

describe('screenshot generation', () => {
  it('returns three distinct roman replies with context', async () => {
    const fetchImpl = respond({
      readable: true,
      reason: null,
      latest_message: 'ma ta bored chhu',
      context: 'she is bored and testing you',
      replies: [
        { text: 'bore bhayesi malai call gara, problem solved 😏', angle: 'smooth save' },
        { text: 'bored? ma pani, lets fix that tonight', angle: 'direct' },
        { text: 'timro boredom ko treatment ma expert chhu', angle: 'playful' },
      ],
    })
    const out = await runGeneration(
      config,
      { feature: 'screenshot', language: 'nepanglish', vibes: ['flirty'], image: { mimeType: 'image/png', base64: 'AA', bytes: 10 } },
      { fetchImpl },
    )
    expect(out.readable).toBe(true)
    expect(out.replies).toHaveLength(3)
    expect(out.latestMessage).toBe('ma ta bored chhu')
    expect(out.context).toContain('bored')
  })

  it('honestly reports an unreadable screenshot and generates nothing', async () => {
    const fetchImpl = respond({ readable: false, reason: 'the image is a blurry photo of a wall', replies: [] })
    const out = await runGeneration(
      config,
      { feature: 'screenshot', language: 'nepanglish', vibes: ['funny'], image: { mimeType: 'image/png', base64: 'AA', bytes: 10 } },
      { fetchImpl },
    )
    expect(out.readable).toBe(false)
    expect(out.replies).toHaveLength(0)
    expect(out.reason).toContain('blurry')
  })

  it('asks again when the model answers in Devanagari', async () => {
    const fetchImpl = respond([
      { readable: true, replies: [{ text: 'नमस्ते के छ खबर' }, { text: 'अर्को' }] },
      { readable: true, replies: [{ text: 'k cha khabar, free chhau?' }, { text: 'bored bhaye malai bolau' }] },
    ])
    const out = await runGeneration(
      config,
      { feature: 'manual', language: 'nepanglish', vibes: ['cute'], text: 'k cha khabar' },
      { fetchImpl },
    )
    expect((fetchImpl as any).mock.calls).toHaveLength(2)
    expect(out.replies.every((r) => !/[\u0900-\u097F]/.test(r))).toBe(true)
    expect(out.replies.length).toBeGreaterThanOrEqual(2)
  })

  it('throws rather than returning nothing usable', async () => {
    const fetchImpl = respond([{ readable: true, replies: [{ text: 'नमस्ते' }] }, { readable: true, replies: [{ text: 'नमस्ते' }] }])
    await expect(
      runGeneration(config, { feature: 'manual', language: 'nepanglish', vibes: ['cute'], text: 'hi there' }, { fetchImpl }),
    ).rejects.toMatchObject({ code: 'empty' })
  })
})

describe('pickup generation', () => {
  it('parses lines and keeps the requested count', async () => {
    const fetchImpl = respond({
      lines: [
        { text: 'timro story herera din nai ramro bhayo', angle: 'story reply' },
        { text: 'yo photo ma light le competition haryo', angle: 'compliment' },
        { text: 'ek coffee, ek conversation, deal?', angle: 'direct ask' },
      ],
    })
    const out = await runGeneration(
      config,
      { feature: 'pickup', language: 'nepanglish', vibes: [], category: 'instagram', count: 3 },
      { fetchImpl },
    )
    expect(out.replies).toHaveLength(3)
    expect(out.readable).toBe(true)
  })
})
