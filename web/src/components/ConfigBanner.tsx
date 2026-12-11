import { backendConfigured } from '../lib/useAuth'

/** Honest state: nothing pretends to work before a backend is connected. */
export function ConfigBanner() {
  if (backendConfigured) return null
  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-[13px] text-amber-200">
      Preview mode: no backend is connected yet, so replies are sample data. Add{' '}
      <code className="rounded bg-black/40 px-1">VITE_SUPABASE_URL</code> and{' '}
      <code className="rounded bg-black/40 px-1">VITE_SUPABASE_ANON_KEY</code> to go live.
    </div>
  )
}
