# Admin console

Two ways to run ZOOBI, both authorised by the same server-side check.

## 1. Just ask me

Tell me the change in chat and I make it: prices, limits, comping a user, promoting an admin, reading the error log. That is the fastest path and needs no browser.

## 2. The drop-in console

One file, no build step: `web/public/admin/index.html`.

- Live now at `/zoobi-wingman/admin/` (GitHub Pages).
- On Vercel: deploy the repo with the included `vercel.json` and the same path works, or deploy just that folder: `vercel deploy web/public/admin --prod`.

First visit asks for two values, then remembers them in that browser:

| Field | Where to get it |
|---|---|
| Project URL | Supabase → Project Settings → API → Project URL |
| Anon key | Same page → Project API keys → `anon public` |

Never paste the `service_role` key into this page. It runs in your browser, and every button is authorised by `is_admin()` inside Postgres, so the anon key is enough.

### Becoming an admin

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Run it in the Supabase SQL editor, sign out and back in.

### What it does

- **Overview**: users, premium vs free, signups, generations today, verified volume, errors in 24h.
- **Users**: search, daily and lifetime usage, comp Premium for 30/90/365 days, promote or demote admins. You cannot demote yourself, so the console can never lock you out.
- **Money**: every payment row with provider, amount and transaction id, plus comps separated from real money.
- **Usage**: generations per feature per day for 14 days.
- **Plans & limits**: NPR prices and days, free and premium daily limits, enabled languages, AI model settings. Saving here changes the live product on the next request.
- **Errors**: `system_events`, written by the edge functions when a provider fails.

### Why it is safe to host in public

The page is `noindex`, but that is not the protection. Protection is:

1. Every read and write is a Postgres function that re-checks `is_admin()`.
2. RLS hides other people's rows from any non-admin session.
3. There is no service role key anywhere in the file.
4. Provider money functions are executable by the service role only.

An anonymous visitor who finds `/admin` sees a connect form and nothing else.
