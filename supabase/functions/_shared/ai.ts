export type AiProvider = 'openai_compatible' | 'gemini'

export interface AiConfig {
  provider: AiProvider
  baseUrl: string
  apiKey: string
  textModel: string
  visionModel: string
  maxOutputTokens: number
  timeoutMs?: number
}

export type AiErrorCode = 'timeout' | 'rate_limited' | 'auth' | 'provider' | 'network' | 'empty' | 'bad_response'

export class AiError extends Error {
  code: AiErrorCode
  status?: number
  constructor(code: AiErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'AiError'
    this.code = code
    this.status = status
  }
}

export interface AiImageInput {
  mimeType: string
  base64: string
}

export interface AiRequest {
  system: string
  user: string
  image?: AiImageInput
}

export interface AiResult {
  text: string
  model: string
}

export interface AiDeps {
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

function readOpenAiContent(payload: any): string {
  const content = payload?.choices?.[0]?.message?.content
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content.map((part: any) => (typeof part === 'string' ? part : part?.text ?? '')).join('')
  }
  return ''
}

function readGeminiContent(payload: any): string {
  const parts = payload?.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) return ''
  return parts.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join('')
}

/**
 * One JSON-mode completion against whichever provider is configured.
 * Retries once on 429/5xx/network. Timeouts and auth failures are not retried.
 */
export async function completeJson(config: AiConfig, request: AiRequest, deps: AiDeps = {}): Promise<AiResult> {
  const fetchImpl = deps.fetchImpl ?? globalThis.fetch
  const sleep = deps.sleep ?? defaultSleep
  const model = request.image ? config.visionModel : config.textModel
  const timeoutMs = config.timeoutMs ?? 45000
  const attempts = 2

  if (!config.apiKey) throw new AiError('auth', 'AI provider key is not configured')
  if (!config.baseUrl) throw new AiError('auth', 'AI provider base URL is not configured')

  let lastError: AiError | null = null

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response =
        config.provider === 'gemini'
          ? await callGemini(fetchImpl, config, model, request, controller.signal)
          : await callOpenAiCompatible(fetchImpl, config, model, request, controller.signal)

      if (response.status === 401 || response.status === 403) {
        throw new AiError('auth', `AI provider rejected the key (${response.status})`, response.status)
      }
      if (response.status === 429) {
        throw new AiError('rate_limited', 'AI provider is rate limiting us', 429)
      }
      if (!response.ok) {
        const body = await safeText(response)
        throw new AiError('provider', `AI provider error ${response.status}: ${body.slice(0, 300)}`, response.status)
      }

      const payload = await response.json().catch(() => null)
      if (!payload) throw new AiError('bad_response', 'AI provider returned a non-JSON body', response.status)

      const text = config.provider === 'gemini' ? readGeminiContent(payload) : readOpenAiContent(payload)
      if (!text.trim()) throw new AiError('empty', 'AI provider returned an empty completion')

      return { text, model }
    } catch (err) {
      const error = toAiError(err)
      lastError = error
      const retryable = error.code === 'rate_limited' || error.code === 'provider' || error.code === 'network'
      if (!retryable || attempt === attempts) throw error
      await sleep(500 * attempt)
    } finally {
      clearTimeout(timer)
    }
  }

  throw lastError ?? new AiError('provider', 'AI provider call failed')
}

async function callOpenAiCompatible(
  fetchImpl: typeof fetch,
  config: AiConfig,
  model: string,
  request: AiRequest,
  signal: AbortSignal,
): Promise<Response> {
  const userContent: any = request.image
    ? [
        { type: 'text', text: request.user },
        { type: 'image_url', image_url: { url: `data:${request.image.mimeType};base64,${request.image.base64}` } },
      ]
    : request.user

  return fetchImpl(joinUrl(config.baseUrl, 'chat/completions'), {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.95,
      max_tokens: config.maxOutputTokens,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: userContent },
      ],
    }),
  })
}

async function callGemini(
  fetchImpl: typeof fetch,
  config: AiConfig,
  model: string,
  request: AiRequest,
  signal: AbortSignal,
): Promise<Response> {
  const parts: any[] = [{ text: request.user }]
  if (request.image) {
    parts.push({ inline_data: { mime_type: request.image.mimeType, data: request.image.base64 } })
  }
  return fetchImpl(joinUrl(config.baseUrl, `models/${encodeURIComponent(model)}:generateContent`), {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': config.apiKey,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: request.system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.95,
        maxOutputTokens: config.maxOutputTokens,
        responseMimeType: 'application/json',
      },
    }),
  })
}

async function safeText(response: Response): Promise<string> {
  try {
    return await response.text()
  } catch {
    return ''
  }
}

function toAiError(err: unknown): AiError {
  if (err instanceof AiError) return err
  const error = err as Error
  if (error?.name === 'AbortError') return new AiError('timeout', 'AI provider timed out')
  if (/abort/i.test(error?.message ?? '')) return new AiError('timeout', 'AI provider timed out')
  return new AiError('network', error?.message ?? 'AI provider unreachable')
}
