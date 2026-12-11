import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Logo } from './brand/Logo'
import { Badge } from './ui/Card'
import { useApp } from '../lib/useAuth'
import { cn } from '../lib/utils'

const TABS = [
  { to: '/app', label: 'Home', icon: '🏠', end: true },
  { to: '/app/screenshot', label: 'Screenshot', icon: '📸' },
  { to: '/app/manual', label: 'Text', icon: '💬' },
  { to: '/app/pickup', label: 'Lines', icon: '✨' },
  { to: '/app/profile', label: 'You', icon: '🙂' },
]

export function AppShell() {
  const { plan, isAdmin } = useApp()
  const navigate = useNavigate()

  return (
    <div className="min-h-dvh bg-ink pb-24">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link to="/app" className="flex items-center gap-2">
            <Logo className="h-8 w-8 rounded-lg" />
            <span className="display text-base text-white">ZOOBI</span>
          </Link>
          <div className="flex items-center gap-2">
            {plan === 'premium' ? (
              <Badge tone="blush">Premium</Badge>
            ) : (
              <button type="button" onClick={() => navigate('/app/upgrade')}>
                <Badge tone="punch">Go Premium</Badge>
              </button>
            )}
            {isAdmin ? (
              <Link to="/app/admin" className="rounded-full border border-line px-2.5 py-1 text-xs text-mist">
                Admin
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-5">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-charcoal/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-stretch justify-between px-2 py-1.5">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] transition',
                  isActive ? 'text-white' : 'text-mist hover:text-white',
                )
              }
            >
              <span className="text-lg leading-none">{tab.icon}</span>
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
