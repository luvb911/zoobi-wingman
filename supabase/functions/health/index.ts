import { errorResponse, json, preflight } from '../_shared/http.ts'
import { env } from '../_shared/server.ts'

/** Public, secret-free readiness probe. The app shows honest setup state from this. */
Deno.serve((req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'GET' && req.method !== 'POST') return errorResponse('server_error', 405)
  return json({
    ok: true,
    ai_configured: Boolean(env('AI_API_KEY')),
    ai_provider: env('AI_PROVIDER', 'openai_compatible'),
    khalti_configured: Boolean(env('KHALTI_SECRET_KEY')),
    esewa_configured: Boolean(env('ESEWA_PRODUCT_CODE')) && Boolean(env('ESEWA_SECRET_KEY')),
    app_url: env('APP_URL', ''),
  })
})
