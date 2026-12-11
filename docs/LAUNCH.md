# Launch state

What is actually deployed right now, and what is still missing before a public launch.
Update this file whenever the infrastructure changes.

## Live URLs

| URL | What serves it | Status |
|---|---|---|
| `https://zoobi-wingman.vercel.app` | Vercel project `zoobi-wingman`, auto-builds `web/dist` | **Live, backend connected** |
| `https://luvb911.github.io/zoobi-wingman/` | GitHub Pages, source branch `gh-pages` | Live but **stale** (built before Supabase existed) |

The Vercel project deploys from the `main` branch. Until `main` contains the
work, deploy the same way this was deployed: `vercel.json` sets the build command
(`npm --prefix web install && npm --prefix web run build`), output directory
(`web/dist`) and the SPA fallback rewrite.

`web/vite.config.ts` takes its `base` from `VITE_BASE`:

- Vercel → `VITE_BASE=/` (site at a domain root)
- GitHub Pages → leave unset, defaults to `/zoobi-wingman/`

## Backend

Supabase project `zoobi-wingman`, ref `lmwhthrhsqsbrbpgmfxr`, region `ap-southeast-1`,
free plan. Schema, RLS, quota and admin functions are applied from
`supabase/migrations` (same as `supabase/all-in-one.sql`).

Edge functions deployed (all `ACTIVE`): `generate`, `health`, `admin`,
`account-delete`, `payments-khalti`, `payments-khalti-webhook`, `payments-esewa`,
`payments-esewa-webhook`. Webhooks and `health` run with `verify_jwt = false`;
everything else requires a user JWT.

Secrets set: `APP_URL`, `AI_PROVIDER=gemini`, `AI_TEXT_MODEL`,
`AI_VISION_MODEL`. Row `app_settings.ai` is set to Gemini
`gemini-2.5-flash` for both text and vision.

Auth: email signups on, **auto-confirm on** (no SMTP configured), site URL and
redirect allow-list cover the Vercel domain plus localhost.

## Still missing

1. **AI key.** `AI_API_KEY` is not set, so `health` reports
   `ai_configured: false` and `generate` returns the honest
   "AI is not configured yet" error. Set it with:
   `supabase secrets set AI_API_KEY=...` (or the dashboard → Edge Functions → Secrets),
   then `generate` works with no redeploy of the frontend.
2. **Payments.** Khalti/eSewa merchant credentials are not set. Both payment
   functions return `not_configured` (HTTP 503) and the UI says so. Pricing is
   still marked `is_draft: true` in `app_settings`.
3. **Admin account.** After signing up, make yourself an admin:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Then `/admin` works. Never ship a service-role key to the browser.
4. **Pages migration.** `.github/workflows/pages.yml` builds and publishes on every
   push to `main`. It needs Pages' source switched to "GitHub Actions" and two
   repository variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Smoke test

```bash
curl -s https://lmwhthrhsqsbrbpgmfxr.supabase.co/functions/v1/health   # ok:true
curl -sI https://zoobi-wingman.vercel.app/pricing          # 200, SPA fallback
```

Then, signed in: one screenshot generation, one pickup line, and one screenshot
of a *non-chat* image (it must refuse rather than invent a conversation).
