import { VIBE_META } from '../lib/copy'
import { cn } from '../lib/utils'

export function VibePicker({
  value,
  onChange,
  multiple = true,
}: {
  value: string[]
  onChange: (next: string[]) => void
  multiple?: boolean
}) {
  function toggle(id: string) {
    if (!multiple) return onChange([id])
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  }

  return (
    <div className="flex flex-wrap gap-2">
      {VIBE_META.map((vibe) => {
        const active = value.includes(vibe.id)
        return (
          <button
            key={vibe.id}
            type="button"
            onClick={() => toggle(vibe.id)}
            aria-pressed={active}
            className={cn(
              'rounded-full border px-4 py-2 text-sm transition',
              active
                ? 'border-punch bg-punch/20 text-white'
                : 'border-line bg-surface text-mist hover:border-punch/50 hover:text-white',
            )}
          >
            <span className="mr-1.5">{vibe.emoji}</span>
            {vibe.label}
          </button>
        )
      })}
    </div>
  )
}
