import { describe, expect, it } from 'vitest'
import {
  MAX_IMAGE_BYTES,
  sniffImageType,
  validateImage,
  validateRequestId,
  validateText,
} from '../../supabase/functions/_shared/validate.ts'

function pngBase64(padding = 200): string {
  const header = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const bytes = new Uint8Array(header.length + padding)
  bytes.set(header)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

describe('image validation', () => {
  it('accepts a real PNG data URL', () => {
    const result = validateImage(`data:image/png;base64,${pngBase64()}`)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value.mimeType).toBe('image/png')
  })

  it('rejects a file whose bytes are not the type it claims', () => {
    const result = validateImage(`data:image/png;base64,${btoa('this is really a text file pretending to be png')}`)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('unsupported_image_type')
  })

  it('rejects an oversized screenshot', () => {
    const result = validateImage(`data:image/png;base64,${pngBase64(MAX_IMAGE_BYTES + 1024)}`)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('image_too_large')
  })

  it('rejects garbage and empty input', () => {
    expect(validateImage('not-an-image').ok).toBe(false)
    expect(validateImage('').ok).toBe(false)
    expect(validateImage(undefined).ok).toBe(false)
  })

  it('sniffs jpeg and webp', () => {
    expect(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    const webp = new Uint8Array(16)
    webp.set([0x52, 0x49, 0x46, 0x46], 0)
    webp.set([0x57, 0x45, 0x42, 0x50], 8)
    expect(sniffImageType(webp)).toBe('image/webp')
  })
})

describe('text validation', () => {
  it('accepts and trims a real message', () => {
    const result = validateText('  She said she is bored.  ')
    expect(result).toEqual({ ok: true, value: 'She said she is bored.' })
  })

  it('rejects empty and oversized input', () => {
    expect(validateText(' ').ok).toBe(false)
    expect(validateText('x'.repeat(2001)).ok).toBe(false)
  })

  it('strips control characters', () => {
    const result = validateText('hello\u0000 world')
    if (result.ok) expect(result.value).toBe('hello world')
  })
})

describe('request id', () => {
  it('accepts uuid-ish ids and rejects short or unsafe ones', () => {
    expect(validateRequestId('a1b2c3d4-e5f6-7890').ok).toBe(true)
    expect(validateRequestId('short').ok).toBe(false)
    expect(validateRequestId('has spaces in it').ok).toBe(false)
    expect(validateRequestId(undefined).ok).toBe(false)
  })
})
