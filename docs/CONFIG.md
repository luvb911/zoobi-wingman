# ZOOBI configuration checklist

Fastest path: fill `.env.go-live` (copy the example) and run `./scripts/go-live.sh`. It applies migrations, sets secrets, deploys functions, builds and publishes. The manual steps below are what the script does, for when something needs doing by hand.

Everything below is a credential or dashboard step that cannot be invented. Until a step is done, the app shows an honest "not configured" state instead of pretending.

## 1. Supabase project (database, auth, functions)

1. Create a project at supabase.com (region: Singapore or Mumbai is closest to Nepal).
2. Apply the schema, in order:

```bash
supabase link --project-ref <your-ref>
supabase db push          # runs supabase/migrations/*.sql in filename order
```

   Or paste each file in `supabase/migrations/` into the SQL editor, `0001` → `0008`.

3. Auth → URL Configuration:
   - Site URL: `https://luvb911.github.io/zoobi-wingman/`
   - Redirect URLs: `https://luvb911.github.io/zoobi-wingman/**`, `http://localhost:5173/**`
4. Auth → Providers:
   - Email: enabled (confirm email on).
   - Google: enabled, client id + secret from Google Cloud console.
   - Apple: enabled, Service ID + key from Apple Developer (needs a paid Apple developer account).
5. Frontend env (build time):

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```

Only the anon key goes in the browser. The service role key never does.

## 2. Edge function secrets

Set with `supabase secrets set NAME=value` (or Dashboard → Edge Functions → Secrets).

| Secret | Required | What it is |
|---|---|---|
| `AI_API_KEY` | yes | Key for the text/vision model provider |
| `AI_BASE_URL` | no | Defaults to `https://api.openai.com/v1` (or Gemini when `AI_PROVIDER=gemini`) |
| `AI_PROVIDER` | no | `openai_compatible` (default) or `gemini` |
| `AI_TEXT_MODEL` | no | Fallback when the `ai` setting in the DB has no model |
| `AI_VISION_MODEL` | no | Model used when a screenshot is attached |
| `APP_URL` | yes | `https://luvb911.github.io/zoobi-wingman` — used for payment return links |
| `KHALTI_SECRET_KEY` | for Khalti | Live merchant secret key from Khalti |
| `KHALTI_BASE_URL` | no | Defaults to `https://a.khalti.com/api/v2` |
| `ESEWA_PRODUCT_CODE` | for eSewa | Merchant product code |
| `ESEWA_SECRET_KEY` | for eSewa | Merchant secret key |
| `ESEWA_FORM_URL` | no | Defaults to the eSewa v2 form endpoint |
| `ESEWA_STATUS_URL` | no | Defaults to the eSewa v2 status endpoint |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically.

Deploy the functions:

```bash
supabase functions deploy generate payments-khalti payments-khalti-webhook \
  payments-esewa payments-esewa-webhook admin account-delete health
```

Check readiness: `GET https://<ref>.supabase.co/functions/v1/health` returns which integrations are configured (no secrets in the response).

## 3. Make yourself an admin

There is no self-service admin promotion, by design. In the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Then `/app/admin` unlocks. Every admin RPC re-checks the role in the database, so hiding the page is not the security boundary.

## 4. Payment provider accounts

Khalti and eSewa both require a registered Nepali business (PAN/VAT), a bank account in the business name, and an approved merchant application. Neither can be switched on from code alone. See `docs/PAYMENTS-NEPAL.md` for what each supports and what to ask them.

## 5. Optional

- `posthog`: add `VITE_POSTHOG_KEY` and initialise in `web/src/main.tsx` when you have it.
- `sentry`: add `VITE_SENTRY_DSN`. Server-side errors are already captured in `system_events` and visible in the admin console.
