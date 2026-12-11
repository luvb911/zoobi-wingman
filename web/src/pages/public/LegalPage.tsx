import { PublicNav } from '../../components/PublicNav'
import { PublicFooter } from '../../components/PublicFooter'

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <article className="prose-invert mx-auto max-w-3xl px-4 py-12 text-sm leading-relaxed text-mist [&_h2]:display [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:text-white [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="display text-4xl text-white">{title}</h1>
        <p className="mt-2 text-xs text-mist/70">Last updated {updated} · Applies to users in Nepal</p>
        {children}
      </article>
      <PublicFooter />
    </div>
  )
}
