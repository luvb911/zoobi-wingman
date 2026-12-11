import { describe, expect, it } from 'vitest'
import { cleanReplies, extractJsonObject, hasDisallowedScript, isRomanScript } from '../../supabase/functions/_shared/guard.ts'

describe('script guard', () => {
  it('flags Devanagari, including a single leaked word', () => {
    expect(hasDisallowedScript('k gardai chau?')).toBe(false)
    expect(hasDisallowedScript('k gardai chau? नमस्ते')).toBe(true)
    expect(isRomanScript('Tohar message dekh ke smile aa gel 😏')).toBe(true)
  })

  it('drops non-Roman replies instead of shipping them', () => {
    const out = cleanReplies(['k gardai chau? aaja free chhu', 'मैथिली मे लिखा हुआ', 'lol same here'])
    expect(out).toEqual(['k gardai chau? aaja free chhu', 'lol same here'])
  })

  it('strips numbering, quotes and duplicate rewordings', () => {
    const out = cleanReplies(['1. "Sach mein? 😏"', 'sach mein 😏', '  ', 'ok ok, fair enough'])
    expect(out).toEqual(['Sach mein? 😏', 'ok ok, fair enough'])
  })

  it('caps the number of replies', () => {
    expect(cleanReplies(['a one', 'b two', 'c three', 'd four'], 3)).toHaveLength(3)
  })
})

describe('json extraction', () => {
  it('reads fenced JSON', () => {
    const parsed = extractJsonObject('```json\n{"readable":true,"replies":["hi"]}\n```')
    expect(parsed?.readable).toBe(true)
  })

  it('reads JSON buried in prose', () => {
    const parsed = extractJsonObject('Sure! Here you go:\n{"readable":false,"reason":"blurry"}\nHope that helps.')
    expect(parsed?.reason).toBe('blurry')
  })

  it('returns null for junk', () => {
    expect(extractJsonObject('no json at all')).toBeNull()
    expect(extractJsonObject('{"broken": ')).toBeNull()
  })
})
