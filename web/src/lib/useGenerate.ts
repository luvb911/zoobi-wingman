import { useCallback, useState } from 'react'
import { ApiError, callFunction, type GenerateResponse } from './api'
import { drawPickupLines } from './pickup'
import { isConfigured } from './supabase'
import { useApp } from './useAuth'
import { newRequestId } from './utils'

export interface GeneratePayload {
  feature: 'screenshot' | 'manual' | 'pickup'
  image?: string
  text?: string
  category?: string
  vibes?: string[]
  language?: string
  count?: number
}

const PREVIEW: Record<string, { replies: string[]; angles: string[]; context: string }> = {
  screenshot: {
    context: 'she is bored and testing you',
    replies: [
      'bored? malai bolau, ma entertainment ko full package chhu 😏',
      'same here. ek chai, dui gossip, problem solved',
      'timro boredom lai ma aaja night shift ma fix garchu 🔥',
    ],
    angles: ['smooth save', 'low effort', 'playful'],
  },
  manual: {
    context: 'short reply, low energy from them',
    replies: [
      'thik chha, ma pani busy thiye. bholi bata proper kura garnu parcha',
      'kati boring bhayera ho? malai lagyo timlai entertainment chahiyeko chha',
      'eh, maile ta timro message ko wait gareko thiye haha',
    ],
    angles: ['chill', 'teasing', 'honest'],
  },
  pickup: {
    context: 'instagram story reply',
    replies: [
      'timro story herera din nai ramro bhayo',
      'yo photo ma light le competition haryo',
      'ek coffee, ek conversation, deal?',
      'sach bhanam, ma scroll gardai thiye ani thamiye',
      'timro smile le algorithm change garyo',
      'ma normally DM gardina, tara exception banau?',
    ],
    angles: ['story reply', 'compliment', 'direct ask', 'honest', 'playful', 'bold'],
  },
}

export function useGenerate() {
  const { refresh } = useApp()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [paywall, setPaywall] = useState<'manual' | 'quota' | null>(null)
  const [result, setResult] = useState<GenerateResponse | null>(null)
  const [preview, setPreview] = useState(false)

  const run = useCallback(
    async (payload: GeneratePayload) => {
      setError(null)
      setPaywall(null)
      setBusy(true)

      if (!isConfigured) {
        const sample = PREVIEW[payload.feature]
        await new Promise((r) => setTimeout(r, 900))
        setResult({
          readable: true,
          replies: sample.replies,
          angles: sample.angles,
          context: sample.context,
          latestMessage: null,
          language: payload.language ?? 'nepanglish',
          vibes: payload.vibes ?? [],
          usage: { used: 0, limit: 0, plan: 'free' },
        })
        setPreview(true)
        setBusy(false)
        return
      }

      try {
        // Pickup lines are curated content, not a model call: no latency, no
        // tokens, no chance of the model repeating itself.
        const response =
          payload.feature === 'pickup'
            ? await drawPickupLines({
                language: payload.language ?? 'nepanglish',
                category: payload.category ?? 'flirty',
                count: payload.count ?? 6,
              })
            : await callFunction<GenerateResponse>('generate', {
                ...payload,
                requestId: newRequestId(),
              })
        setPreview(false)
        if (response.duplicate) {
          setError(response.message ?? 'That one is already generating.')
          return
        }
        setResult(response)
        await refresh()
      } catch (err) {
        const apiError = err as ApiError
        if (apiError.code === 'premium_required') setPaywall('manual')
        else if (apiError.code === 'quota_exceeded' || apiError.code === 'rate_limited') setPaywall('quota')
        else if (apiError.code === 'unreadable')
          setError(apiError.reason ? `ZOOBI couldn't read that: ${apiError.reason}` : apiError.message)
        else setError(apiError.message ?? 'Something went wrong.')
      } finally {
        setBusy(false)
      }
    },
    [refresh],
  )

  const reset = useCallback(() => {
    setResult(null)
    setError(null)
    setPaywall(null)
    setPreview(false)
  }, [])

  return { run, reset, busy, error, paywall, setPaywall, result, preview }
}
