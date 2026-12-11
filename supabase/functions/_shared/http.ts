export const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-max-age': '86400',
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json; charset=utf-8' },
  })
}

export function preflight(): Response {
  return new Response('ok', { status: 204, headers: CORS_HEADERS })
}

export const ERROR_MESSAGES: Record<string, string> = {
  unauthenticated: 'Please sign in again.',
  invalid_request: 'That request looked malformed. Try again.',
  duplicate: 'That reply is already on its way.',
  quota_exceeded: "You've used all your free rizz today 💀",
  premium_required: 'Manual chat generation is a Premium feature. Upgrade to unlock your full AI wingman.',
  disabled: 'That feature is turned off right now.',
  rate_limited: 'Slow down a second, then try again.',
  missing_image: 'Attach a screenshot first.',
  invalid_image: "That file didn't look like an image.",
  image_too_large: 'That screenshot is too big. Try a smaller crop.',
  unsupported_image_type: 'Use a PNG, JPG or WebP screenshot.',
  image_type_mismatch: 'That file is not the image type it claims to be.',
  missing_text: 'Type the message you want help with.',
  text_too_short: 'Add a bit more of the conversation.',
  text_too_long: 'Keep it under 2000 characters.',
  missing_request_id: 'Missing request id.',
  invalid_request_id: 'Malformed request id.',
  unreadable: "ZOOBI couldn't read that screenshot. Try a clearer crop of the chat.",
  ai_timeout: 'The AI took too long. Nothing was charged, try again.',
  ai_rate_limited: 'The AI is busy right now. Nothing was charged, try again in a moment.',
  ai_auth: 'AI is not configured yet. Add the provider key on the server.',
  ai_failed: 'Something went wrong generating that. Nothing was charged, try again.',
  server_error: 'Something went wrong on our side.',
  not_configured: 'Payments are not configured yet.',
  unknown_plan: 'That plan no longer exists.',
}

export function errorResponse(code: string, status = 400, extra: Record<string, unknown> = {}): Response {
  return json({ error: code, message: ERROR_MESSAGES[code] ?? 'Something went wrong.', ...extra }, status)
}

export function log(level: 'info' | 'warn' | 'error', source: string, message: string, meta: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level, source, message, meta, at: new Date().toISOString() }))
}
