import { describe, expect, it, vi } from 'vitest'
import { AiError, completeJson, type AiConfig } from '../../supabase/functions/_shared/ai.ts'

const openai: AiConfig = {
  provider: 'openai_compatible',
  baseUrl: 'https://ai.example.com/v1',
  apiKey: 'test-key',
  textModel: 'text-model',
  visionModel: 'vision-model',
  maxOutputTokens: 700,
}

const gemini: AiConfig = { ...openai, provider: 'gemini', baseUrl: 'https://gemini.example.com/v1beta' }

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

const okBody = { choices: [{ message: { content: '{"readable":true,"replies":["hi"]}' } }] }

describe('openai-compatible provider', () => {
  it('sends the text model and returns the content', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(okBody)) as unknown as typeof fetch
    const result = await completeJson(openai, { system: 'sys', user: 'usr' }, { fetchImpl })
    expect(result.text).toContain('readable')
    expect(result.model).toBe('text-model')

    const [url, init] = (fetchImpl as any).mock.calls[0]
    expect(url).toBe('https://ai.example.com/v1/chat/completions')
    expect((init.headers as any).authorization).toBe('Bearer test-key')
    const body = JSON.parse(init.body)
    expect(body.model).toBe('text-model')
    expect(body.response_format).toEqual({ type: 'json_object' })
  })

  it('switches to the vision model and inlines the image when one is attached', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(okBody)) as unknown as typeof fetch
    await completeJson(
      openai,
      { system: 'sys', user: 'usr', image: { mimeType: 'image/png', base64: 'AAAA' } },
      { fetchImpl },
    )
    const body = JSON.parse((fetchImpl as any).mock.calls[0][1].body)
    expect(body.model).toBe('vision-model')
    expect(body.messages[1].content[1].image_url.url).toBe('data:image/png;base64,AAAA')
  })

  it('retries once on a 429 and then succeeds', async () => {
    let calls = 0
    const fetchImpl = vi.fn(async () => {
      calls++
      return calls === 1 ? jsonResponse({ error: 'slow down' }, 429) : jsonResponse(okBody)
    }) as unknown as typeof fetch
    const result = await completeJson(openai, { system: 's', user: 'u' }, { fetchImpl, sleep: async () => {} })
    expect(result.text).toContain('readable')
    expect(calls).toBe(2)
  })

  it('does not retry a bad key', async () => {
    let calls = 0
    const fetchImpl = vi.fn(async () => {
      calls++
      return jsonResponse({ error: 'nope' }, 401)
    }) as unknown as typeof fetch
    await expect(completeJson(openai, { system: 's', user: 'u' }, { fetchImpl, sleep: async () => {} })).rejects.toMatchObject({
      code: 'auth',
    })
    expect(calls).toBe(1)
  })

  it('surfaces a timeout as a timeout, not a generic failure', async () => {
    const fetchImpl = vi.fn(async () => {
      const err = new Error('aborted')
      err.name = 'AbortError'
      throw err
    }) as unknown as typeof fetch
    const error = await completeJson(openai, { system: 's', user: 'u' }, { fetchImpl, sleep: async () => {} }).catch((e) => e)
    expect(error).toBeInstanceOf(AiError)
    expect(error.code).toBe('timeout')
  })

  it('treats an empty completion as an error', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ choices: [{ message: { content: '   ' } }] })) as unknown as typeof fetch
    await expect(completeJson(openai, { system: 's', user: 'u' }, { fetchImpl, sleep: async () => {} })).rejects.toMatchObject({
      code: 'empty',
    })
  })

  it('refuses to call without a key', async () => {
    await expect(completeJson({ ...openai, apiKey: '' }, { system: 's', user: 'u' })).rejects.toMatchObject({ code: 'auth' })
  })
})

describe('gemini provider', () => {
  it('maps system, image and JSON mode to the Gemini shape', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ candidates: [{ content: { parts: [{ text: '{"readable":true,"replies":["yo"]}' }] } }] }),
    ) as unknown as typeof fetch
    const result = await completeJson(
      gemini,
      { system: 'sys', user: 'usr', image: { mimeType: 'image/jpeg', base64: 'BBBB' } },
      { fetchImpl },
    )
    expect(result.text).toContain('yo')
    const [url, init] = (fetchImpl as any).mock.calls[0]
    expect(url).toContain('models/vision-model:generateContent')
    expect((init.headers as any)['x-goog-api-key']).toBe('test-key')
    const body = JSON.parse(init.body)
    expect(body.system_instruction.parts[0].text).toBe('sys')
    expect(body.contents[0].parts[1].inline_data.data).toBe('BBBB')
    expect(body.generationConfig.responseMimeType).toBe('application/json')
  })
})
