import { cn } from '../../lib/utils'

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('rounded-3xl border border-line bg-charcoal p-5', className)}>{children}</div>
}

export function Badge({ children, tone = 'punch' }: { children: React.ReactNode; tone?: 'punch' | 'blush' | 'muted' }) {
  const tones = {
    punch: 'bg-punch/15 text-punch-soft border-punch/30',
    blush: 'bg-blush/15 text-blush border-blush/30',
    muted: 'bg-white/5 text-mist border-line',
  }
  return (
    <span className={cn('inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium', tones[tone])}>
      {children}
    </span>
  )
}
