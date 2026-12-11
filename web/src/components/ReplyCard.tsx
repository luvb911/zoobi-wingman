import { useState } from 'react'
import { motion } from 'framer-motion'
import { COPY } from '../lib/copy'
import { useToast } from './Toast'

export function ReplyCard({
  text,
  angle,
  index,
  onRegenerate,
  regenerating,
}: {
  text: string
  angle?: string
  index: number
  onRegenerate?: () => void
  regenerating?: boolean
}) {
  const { show } = useToast()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      show(COPY.nudge.copied)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      show('Could not copy. Long-press the reply and copy it manually.', 'error')
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="rounded-3xl border border-line bg-charcoal p-4"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider text-mist">{angle || `Option ${index + 1}`}</span>
        <div className="flex items-center gap-1">
          {onRegenerate ? (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={regenerating}
              className="rounded-full px-2 py-1 text-xs text-mist hover:text-white disabled:opacity-40"
            >
              {regenerating ? '…' : '↻'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={copy}
            className="rounded-full bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <p className="text-[15px] leading-relaxed text-white">{text}</p>
    </motion.div>
  )
}
