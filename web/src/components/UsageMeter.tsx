export function UsageMeter({
  used,
  limit,
  label,
}: {
  used: number
  limit: number
  label: string
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
        <div
          className={pct >= 100 ? 'h-full bg-red-400' : 'h-full bg-punch'}
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
      </div>
      <span className="text-xs text-mist">
        {label}: {used}/{limit > 0 ? limit : '—'}
      </span>
    </div>
  )
}
