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

1. **AI is configured and verified.** `AI_API_KEY` is set as an edge-function
   secret and `health` reports `ai_configured: true`. Model:
   **`gemini-3.5-flash-lite`** for both text and vision, set in
   `app_settings.ai` (`text_model`, `vision_model`, `max_output_tokens: 1200`)
   with the same values mirrored in `AI_TEXT_MODEL` / `AI_VISION_MODEL`.

   Important lesson from the first key: Google has retired the 2.5 family for
   new keys (`gemini-2.5-flash` and `gemini-2.5-flash-lite` return *"no longer
   available to new users"*). Probed live against this project:

   | Model | Text | Image | Notes |
   |---|---|---|---|
   | `gemini-3.5-flash-lite` | ✅ clean JSON | ✅ | chosen: fast, no thinking tokens |
   | `gemini-3.8-flash` | ✅ | ⚠️ 503 under load | newer, better prose, but thinking eats `maxOutputTokens` |
   | `gemini-3.5-flash` | ✅ | — | thinking model, truncates at low token budgets |
   | `gemini-3-flash`, `gemini-3-pro`, `gemini-2.x` | ❌ 404 | ❌ | retired / not available to this key |

   To switch models, update `app_settings.ai` (no redeploy needed) and move
   `max_output_tokens` to 2048+ when using a thinking model.
2. **Payments are coupon-based, on purpose.** Premium is sold by hand over
   WhatsApp at **+977 981-544-8231**: the buyer pays, an admin generates a
   one-use coupon in `/admin`, and the buyer redeems it in the app. One coupon =
   one period, no auto-renew, no stored payment method. The Khalti/eSewa
   functions remain deployed but unused and return `not_configured` (503); the
   UI never offers them. Pricing is still `is_draft: true` in `app_settings`.
3. **Admin account.** Sign up, open `https://zoobi-wingman.vercel.app/admin`, and
   press **Make this account the admin** — `claim_admin()` works exactly once,
   only while the install has no admin (`0011_claim_admin.sql`). After that the
   button reports that an admin exists and roles change only from the panel or:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Never ship a service-role key to the browser.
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

## Coupons (the only way Premium is granted by hand)

Migration `0010_coupons.sql` adds `coupons` and `coupon_redemptions` plus five
functions. Nothing here is reachable without the right role:

| Function | Who | What it does |
|---|---|---|
| `admin_create_coupons(days, count, note, max_uses, cost_npr, expires_at)` | admin | Generates `ZOOBI-XXXXX-XXXXX` codes (hex only, so no O/0 or I/1 to mistype over WhatsApp) |
| `admin_list_coupons(limit)` | admin | Every code with how many times it was used and by which email |
| `admin_revoke_coupon(code)` | admin | Kills a code that was refunded or sent to the wrong person |
| `redeem_coupon(code)` | signed-in user | Grants one period, stacks on existing time, writes a zero-amount `payment_records` row + `system_events` entry |
| `my_entitlement()` | signed-in user | `{plan, period_end, provider}` for the UI |

Flow: buyer messages WhatsApp → admin takes payment → `/admin` → **Generate
coupon** (days, price, note) → send the code → buyer opens **Upgrade**, pastes it,
Premium is on. `used_count >= max_uses` and `unique (coupon_id, user_id)` mean a
code cannot be reused, and `revoked` is a one-way switch.

Refund path: revoke the unused code. If the code was already redeemed, correct it
with `admin_set_plan`/a manual period change — redeeming never deletes time.

## Admin panel lock

The panel has its **own address**, separate from the public product:

| URL | Serves |
|---|---|
| `https://zoobi-wingman.vercel.app` | The public site: landing, pricing, signup, the app |
| `https://zoobi-admin.vercel.app` | Only the admin panel — no public routes exist on this host |

Both are the same deployment; `web/src/lib/hosts.ts` decides by hostname. On the
public host, `/admin` and `/app/admin` send you to the admin host (localhost is
exempt so development works). The admin host adds `X-Robots-Tag: noindex`,
`X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`, and the page inserts
a `noindex, nofollow` meta tag.

Work the panel at `https://zoobi-admin.vercel.app`. It is behind a password gate
(the old standalone console that asked you to paste keys by hand is gone).

How the gate behaves:

- The password is stored only as a bcrypt (`bf`, cost 12) hash in
  `public.admin_gate`. That table has RLS and **no policies**, so not even an
  admin can read the hash — only the SECURITY DEFINER functions touch it.
- `admin_gate_login(password)` verifies server-side. Five wrong tries lock it for
  15 minutes and log a `warn` event. Unlock is per browser tab
  (`sessionStorage`); the panel has a **Lock** button.
- Rotate it any time:
  ```sql
  select public.admin_set_gate_password('new-password-here');  -- as an admin
  ```
- The gate is a second door, not the lock. Authority is the admin role + RLS:
  every `admin_*` function re-checks `is_admin()`, so a non-admin who skips the
  gate still cannot read or change anything.

## Why every function runs with `verify_jwt: false`

Supabase's edge gateway rejects a bad or expired JWT **before** the function runs,
and that rejection carries no CORS headers. From Safari that is invisible: the
browser reports `Load failed` instead of `401 Please sign in again`, and nothing
reaches `system_events`, so the server looks healthy while the user is stuck.

So the gateway check is off and each function authenticates inside itself with
`auth.getUser()` (or the `Authorization` header it already reads). Same security
model — the anon key alone still proves nothing — but every refusal is now a
normal JSON response with CORS headers, which the app can display:

```bash
curl -s https://lmwhthrhsqsbrbpgmfxr.supabase.co/functions/v1/generate | jq
# {"ok":true,"fn":"generate","ai_configured":true,"text_model":"gemini-3.5-flash-lite", ...}
```

`generate` also answers `GET` with that probe, so a deployment can be checked in
one request without spending a generation.

### `supabase/functions/generate/standalone.ts`

`index.ts` imports from `_shared/`, so it can only be deployed with the Supabase
CLI. Until that is set up, the live `generate` is this single-file build of the
same logic (Gemini only, no provider switch). If you deploy with the CLI, deploy
`index.ts` and delete this file — do not let the two drift.

## Pickup lines are content, not a model call

Screenshots and manual text need a model — they have to read something new every
time. Pickup lines do not: six categories is a finite, hand-written answer set.
So they live in `public.pickup_lines` and are served by
`public.draw_pickup_lines()`, which costs nothing per draw, answers instantly and
cannot repeat a line inside one draw.

The quota is unchanged: `draw_pickup_lines` still calls `reserve_generation` and
`finalize_generation`, so one draw = one unit, the 10-a-day free limit holds, and
the usage meter moves exactly as before.

- Table is locked (RLS on, no policies, `revoke ... from anon, authenticated`).
  Users only reach it through the SECURITY DEFINER function, which needs a
  signed-in `auth.uid()`.
- Fallback order inside a draw: exact language + category → any line in that
  language → any line at all. A thin category can never come back empty.
- To add lines (no deploy needed — the app reads them live):
  ```sql
  insert into public.pickup_lines (language, category, line, angle)
  values ('nepanglish', 'flirty', 'your line here', 'two-to-four words')
  on conflict (language, category, line) do nothing;
  ```
  Set `is_active = false` to retire a line without deleting it.
- Seeded with 121 lines: 48 Nepanglish, 37 Maithili-English, 36 Hindi-English,
  six categories each.
- Write for specifics, not compliments. "Your smile beats coffee" is the cheap
  template feel we are avoiding; "typing dekhda mero heart beat 120, doctor lai
  bhanchu ki narakhnu" is the register that works. Concrete details (data packs,
  typing indicators, momo orders, story replies, the third draft of a message
  nobody sent) read as a real person. Pure praise reads as a bot.

`POST /functions/v1/generate` still accepts `feature: 'pickup'`, but the app no
longer calls it for that — it is only a fallback for an older bundle.

## OpenAI key: present, but the account has no credits

A project key was supplied and it authenticates — `GET /v1/models` returns 200.
Every completion, however, fails:

```
429 insufficient_quota
"You have no credits remaining. Add credits to continue using the API."
```

Probed against `gpt-5.4-mini`, `gpt-5.4-nano`, `gpt-5.2`, `gpt-4.1-mini` and
`gpt-4o-mini`: identical 429 on all five, so this is billing, not the model or
the request shape.

The key is stored as the `OPENAI_API_KEY` secret and **nothing uses it**. ZOOBI
generates on Gemini (`gemini-3.5-flash-lite`), which is live and working.

To switch provider once credits exist:

1. Add credits at `https://platform.openai.com/settings/organization/billing`.
2. Set `AI_API_KEY` to the same project key and `AI_PROVIDER=openai_compatible`,
   and point `AI_TEXT_MODEL` / `AI_VISION_MODEL` at the chosen model.
3. Redeploy `generate` with an OpenAI-compatible branch — `_shared/ai.ts` already
   has one, but the deployed single-file build is Gemini-only, so this is a
   deploy, not a settings toggle.
4. Verify with `GET /functions/v1/generate` (it reports the model) and one real
   screenshot generation.

Do not commit the key, and rotate it if it has been pasted into a chat.
