import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '../lib/utils'

const STEPS = ['Screenshot', 'Reading it', 'Three replies', 'You send it']

const MOCK = {
  them: 'ma ta bored chhu aaja 😴 k gardai chhau?',
  you: 'k gardai chhau? aaja timro yaad aayo haha',
  replies: [
    'bored? malai bolau, ma entertainment ko full package chhu 😏',
    'same here. ek chai, dui gossip, problem solved',
    'timro boredom lai ma aaja night shift ma fix garchu 🔥',
  ],
}

export function DemoStrip() {
  const [step, setStep] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((s) => {
        const next = (s + 1) % 4
        if (next !== 3) setCopied(false)
        return next
      })
    }, 2600)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="rounded-[28px] border border-line bg-charcoal p-4">
      <div className="mb-4 flex gap-1.5">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(i)}
            className={cn(
              'flex-1 rounded-full px-2 py-1 text-[11px] transition',
              i === step ? 'bg-punch/20 text-white' : 'text-mist hover:text-white',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="min-h-[240px] rounded-2xl bg-ink/70 p-4">
        <AnimatePresence mode="wait">
          {step === 0 ? (
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="mx-auto w-fit rounded-xl border border-line px-3 py-1 text-[10px] text-mist">
                Instagram DM
              </div>
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-surface px-4 py-3 text-sm text-white">{MOCK.them}</div>
              <div className="ml-auto max-w-[70%] rounded-2xl rounded-br-md border border-line bg-transparent px-4 py-3 text-sm text-mist">
                typing…
              </div>
            </motion.div>
          ) : null}

          {step === 1 ? (
            <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <p className="text-xs uppercase tracking-wider text-mist">ZOOBI is reading</p>
              <div className="rounded-2xl border border-punch/30 bg-punch/5 p-3 text-sm text-white">
                she's bored and fishing for attention. flirty + funny lands here, not “haha same”.
              </div>
              <p className="text-xs text-mist">Latest message understood. No invented context.</p>
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
              {MOCK.replies.map((reply, i) => (
                <motion.div
                  key={reply}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-charcoal px-3 py-2.5"
                >
                  <span className="text-sm text-white">{reply}</span>
                  <span className="mt-0.5 shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-mist">copy</span>
                </motion.div>
              ))}
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-punch px-4 py-3 text-sm text-white">
                {MOCK.you}
              </div>
              <button
                type="button"
                onClick={() => setCopied(true)}
                className="rounded-full border border-line px-3 py-1.5 text-xs text-mist hover:text-white"
              >
                {copied ? 'copied ✓' : 'tap to copy'}
              </button>
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-surface px-4 py-3 text-sm text-white">
                haha you're trouble 😏
              </div>
              <p className="text-center text-[11px] text-mist">You send it yourself. ZOOBI never messages anyone.</p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}
