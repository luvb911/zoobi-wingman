# Deploy

## Frontend → GitHub Pages

The SPA is built with `base: '/zoobi-wingman/'` and ships a `404.html` copy of `index.html`, so deep links and OAuth redirects work without a server.

```bash
npm --prefix web install
VITE_SUPABASE_URL=https://<ref>.supabase.co \
VITE_SUPABASE_ANON_KEY=<anon-key> \
npm --prefix web run build

# publish dist/ to the gh-pages branch
cd web
npx gh-pages -d dist -b gh-pages
```

Then Settings → Pages → Source: `gh-pages` / root. Live at `https://<user>.github.io/zoobi-wingman/`.

If you deploy under a different repo name, change `base` in `web/vite.config.ts` and `basename` in `web/src/App.tsx`, and update the absolute `/zoobi-wingman/...` paths in `index.html` and `manifest.webmanifest`.

## Backend → Supabase

```bash
supabase link --project-ref <ref>
supabase db push
supabase secrets set AI_API_KEY=... APP_URL=https://<user>.github.io/zoobi-wingman
supabase functions deploy generate payments-khalti payments-khalti-webhook \
  payments-esewa payments-esewa-webhook admin account-delete health
```

## Custom domain (optional)

Point `zoobi.app` (or similar) at Pages, then update:
- Supabase Auth Site URL + redirect URLs
- `APP_URL` secret (payment return links)
- `base`/`basename` if the path changes

## Pre-launch checklist

- [ ] `npm test` green (60+ tests)
- [ ] `npm --prefix web run build` green
- [ ] `/functions/v1/health` reports `ai_configured: true`
- [ ] One real Khalti payment and one real eSewa payment, both at the smallest plan, activated then refunded by the provider's test process
- [ ] Admin account created, `/app/admin` loads
- [ ] Privacy + Terms pages reachable from the footer
- [ ] Support inbox monitored
- [ ] Google + Apple providers show a real consent screen (Apple needs a paid developer account)
