# ZOOBI — Never Fumble the Conversation.

Nepal-first AI wingman. You upload a chat screenshot or type what they said, ZOOBI writes replies in your language and your vibe, you copy the one you like and send it yourself.

This repo is the real product, not a mockup: Postgres schema with Row Level Security, atomic usage accounting, edge functions that call the AI with server-side keys, verified Khalti/eSewa payments, an admin console, and a mobile-first React app.

```
web/                     React 19 + TypeScript + Vite + Tailwind v4 SPA
supabase/migrations/     schema, RLS, quota functions, admin functions
supabase/functions/      generate, payments-khalti, payments-esewa, admin, account-delete, health
tests/sql/               real Postgres (PGlite) tests: migrations, quota, RLS
tests/logic/             prompt, guard, validation, AI adapter, payment adapter tests
docs/                    config checklist, deploy, pricing, payments, marketing, ad concept, QA
```

## What is actually verified

| Area | Status |
|---|---|
| Migrations apply cleanly on real Postgres | tested (`tests/sql`) |
| Free limits: 3 screenshots, 10 pickup lines, manual locked | tested |
| Duplicate request id never charges twice | tested |
| Failed generation refunds the quota unit | tested |
| RLS: users see only their own rows; can't self-promote to admin; can't write quota or payments | tested |
| Payment activation is idempotent and requires server-side verification | tested (adapter + SQL) |
| Devanagari never leaks into generated text | tested |
| Prompt language/vibe wiring | tested |
| Frontend builds, every route renders, deep links work | tested (build + headless render) |
| Live AI output quality | needs `AI_API_KEY` (see docs/CONFIG.md) |
| Live Khalti/eSewa checkout | needs merchant credentials (see docs/PAYMENTS-NEPAL.md) |

Nothing in this repo claims a provider partnership, a payment, or an AI response that has not happened. Where a credential is missing, the app says so instead of faking success.

## Run it locally

```bash
npm install                     # root: test tooling
npm --prefix web install        # web app
npm test                        # 60+ tests, real Postgres in WASM
npm --prefix web run dev        # http://localhost:5173/zoobi-wingman/
```

The app runs in clearly-labelled preview mode until you add Supabase credentials. Then:

```bash
npm --prefix web run build
```

## Go live

Read `docs/CONFIG.md` (exact secrets and dashboard steps) and `docs/DEPLOY.md` (Supabase + GitHub Pages).

## Rules the code enforces

- No API key, price or limit is ever trusted from the browser.
- Premium is granted in exactly one place: `activate_subscription()`, called only after the provider confirms the payment server-to-server.
- Screenshots are never written to storage. Generation history stores feature, language, vibe and time, never conversation text.
- Generated text must be Roman script. A Devanagari reply is dropped and regenerated.
- ZOOBI never sends messages and never asks for a social or dating account password.

Built for Nepal, priced in NPR, for adults 18+.
