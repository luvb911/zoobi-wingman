import { useEffect } from 'react'
import { Admin } from '../pages/app/Admin'
import { Logo } from './brand/Logo'
import { PUBLIC_SITE_URL } from '../lib/hosts'

/**
 * The whole of zoobi-admin.vercel.app: chrome plus the panel, and nothing else.
 * No public routes exist on this host, so a mistyped path cannot wander into
 * the marketing site and the panel cannot be reached by accident from it.
 */
export function AdminSurface() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => {
      meta.remove()
    }
  }, [])

  return (
    <div className="min-h-dvh bg-ink">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Logo className="h-8 w-8 rounded-lg" />
            <span className="display text-base text-white">ZOOBI Admin</span>
          </div>
          <a
            href={PUBLIC_SITE_URL}
            className="rounded-full border border-line px-3 py-1 text-xs text-mist hover:border-punch/60 hover:text-white"
          >
            Public site ↗
          </a>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-5">
        <Admin />
      </main>
    </div>
  )
}
