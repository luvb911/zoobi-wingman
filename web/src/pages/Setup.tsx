import { PublicNav } from '../components/PublicNav'
import { PublicFooter } from '../components/PublicFooter'
import { Card } from '../components/ui/Card'
import { backendConfigured } from '../lib/useAuth'

const STEPS: { title: string; body: string; code?: string }[] = [
  {
    title: '1. Supabase project + schema',
    body: 'Create a project, then apply the migrations in supabase/migrations in filename order (or run supabase db push).',
    code: 'supabase link --project-ref <ref>\nsupabase db push',
  },
  {
    title: '2. Auth URLs',
    body: 'Auth → URL Configuration. Site URL and redirect URLs must match where the app is served.',
    code: 'Site URL: https://luvb911.github.io/zoobi-wingman/\nRedirects: https://luvb911.github.io/zoobi-wingman/**',
  },
  {
    title: '3. Edge function secrets',
    body: 'The AI key, the app URL and the payment merchant keys live only on the server.',
    code: 'supabase secrets set AI_API_KEY=... APP_URL=https://luvb911.github.io/zoobi-wingman\nsupabase functions deploy generate payments-khalti payments-khalti-webhook payments-esewa payments-esewa-webhook admin account-delete health',
  },
  {
    title: '4. Frontend build env',
    body: 'Only the public anon key goes in the browser. Rebuild after setting these.',
    code: 'VITE_SUPABASE_URL=https://<ref>.supabase.co\nVITE_SUPABASE_ANON_KEY=<anon public key>',
  },
  {
    title: '5. Admin account',
    body: 'There is no self-service admin promotion. Set the role in SQL, then open /app/admin.',
    code: "update public.profiles set role = 'admin' where email = 'you@example.com';",
  },
]

export function Setup() {
  return (
    <div className="min-h-dvh bg-ink">
      <PublicNav />
      <div className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="display text-3xl text-white">Deployment setup</h1>
        <p className="mt-2 text-sm text-mist">
          This page is for whoever deploys ZOOBI. It contains no secrets. When every step is done, the preview banner
          disappears and the app runs on real data.
        </p>

        <Card className="mt-6">
          <p className="text-sm text-white">
            Backend status: {backendConfigured ? 'connected ✓' : 'not connected (preview mode)'}
          </p>
          <p className="mt-1 text-xs text-mist">
            Readiness probe: <code className="rounded bg-black/40 px-1">GET /functions/v1/health</code> reports whether
            AI and each payment provider are configured.
          </p>
        </Card>

        <div className="mt-4 space-y-3">
          {STEPS.map((step) => (
            <Card key={step.title}>
              <p className="text-[15px] text-white">{step.title}</p>
              <p className="mt-1 text-sm text-mist">{step.body}</p>
              {step.code ? (
                <pre className="mt-3 overflow-x-auto rounded-xl border border-line bg-ink p-3 text-[11px] leading-relaxed text-mist">
                  {step.code}
                </pre>
              ) : null}
            </Card>
          ))}
        </div>

        <p className="mt-6 text-xs text-mist/70">
          Full detail, including Khalti/eSewa merchant requirements, is in <code>docs/CONFIG.md</code> and{' '}
          <code>docs/PAYMENTS-NEPAL.md</code> in the repository.
        </p>
      </div>
      <PublicFooter />
    </div>
  )
}
