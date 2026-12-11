export const MAX_IMAGE_BYTES = 4 * 1024 * 1024
export const MAX_TEXT_CHARS = 2000
export const MIN_TEXT_CHARS = 2
export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const

export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number]

export interface ImagePayload {
  mimeType: AllowedImageType
  base64: string
  bytes: number
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string }

function decodeBase64(base64: string): Uint8Array | null {
  try {
    const binary = globalThis.atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

/** Magic-byte sniffing: the declared mime type alone is never trusted. */
export function sniffImageType(bytes: Uint8Array): AllowedImageType | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (
    bytes.length > 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return 'image/webp'
  return null
}

export function validateImage(input: unknown): ValidationResult<ImagePayload> {
  if (typeof input !== 'string' || input.length === 0) return { ok: false, error: 'missing_image' }
  const match = input.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/)
  const base64 = match ? match[2].replace(/\s/g, '') : input.replace(/\s/g, '')
  if (!base64 || base64.length < 64) return { ok: false, error: 'invalid_image' }

  const bytes = decodeBase64(base64)
  if (!bytes) return { ok: false, error: 'invalid_image' }
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, error: 'image_too_large' }
  const sniffed = sniffImageType(bytes)
  if (!sniffed) return { ok: false, error: 'unsupported_image_type' }
  if (match && match[1] !== sniffed) return { ok: false, error: 'image_type_mismatch' }

  return { ok: true, value: { mimeType: sniffed, base64, bytes: bytes.length } }
}

export function validateText(input: unknown): ValidationResult<string> {
  if (typeof input !== 'string') return { ok: false, error: 'missing_text' }
  const text = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim()
  if (text.length < MIN_TEXT_CHARS) return { ok: false, error: 'text_too_short' }
  if (text.length > MAX_TEXT_CHARS) return { ok: false, error: 'text_too_long' }
  return { ok: true, value: text }
}

export function validateRequestId(input: unknown): ValidationResult<string> {
  if (typeof input !== 'string') return { ok: false, error: 'missing_request_id' }
  const id = input.trim()
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(id)) return { ok: false, error: 'invalid_request_id' }
  return { ok: true, value: id }
}

export function validateExtraInstruction(input: unknown): string | undefined {
  if (typeof input !== 'string') return undefined
  const trimmed = input.trim()
  if (!trimmed) return undefined
  return trimmed.slice(0, 200)
}
