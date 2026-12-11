import { useNavigate } from 'react-router-dom'
import { COPY } from '../lib/copy'
import { Dialog } from './ui/Dialog'
import { Button } from './ui/Button'

export function PaywallDialog({
  open,
  onOpenChange,
  reason = 'manual',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  reason?: 'manual' | 'quota'
}) {
  const navigate = useNavigate()

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={reason === 'quota' ? 'That was your last free one 💀' : COPY.paywall.title}>
      <p className="mb-4 text-sm leading-relaxed text-mist">{COPY.paywall.body}</p>
      <ul className="mb-6 space-y-2">
        {COPY.paywall.benefits.map((benefit) => (
          <li key={benefit} className="flex items-center gap-2 text-sm text-white">
            <span className="text-punch">✓</span>
            {benefit}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <Button
          full
          onClick={() => {
            onOpenChange(false)
            navigate('/app/upgrade')
          }}
        >
          {COPY.paywall.primary}
        </Button>
        <Button variant="ghost" full onClick={() => onOpenChange(false)}>
          {COPY.paywall.secondary}
        </Button>
      </div>
    </Dialog>
  )
}
