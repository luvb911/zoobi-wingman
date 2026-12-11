# ZOOBI AI Wingman Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (chosen by owner: build without stopping at planning).

**Goal:** Ship ZOOBI, a Nepal-only AI wingman: screenshot analysis, manual text generation (premium), pickup lines, saved language + vibe preferences, server-enforced free limits, verified Khalti/eSewa payments, and an admin console.

**Architecture:** Supabase is the whole backend (Postgres + RLS + Auth + Edge Functions). The React SPA talks to Postgres only through RLS-scoped reads and through Edge Functions for anything privileged (AI calls, usage reservation, payment verification, admin). No AI key, price, or limit is ever trusted from the client.

**Tech Stack:** React 19 + TypeScript + Vite + Tailwind v4 + Framer Motion + Radix primitives; Supabase Postgres/Auth/Edge Functions (Deno); Vitest + PGlite for real-SQL tests.

**Spec:** the owner's master build prompt (ZOOBI — Complete Master Build Prompt, 2026-12-11).

## Global Constraints
- Nepal only. NPR everywhere. No India-specific market or payment work.
- Languages: Nepanglish, Hindi-English, Maithili-English. Roman script only, never Devanagari in generated text.
- Vibes: roast, funny, flirty, cute, confident. Multi-select, blended.
- Free: 3 screenshot/day, 10 pickup lines/day, manual locked. Premium: configurable higher limits.
- Deduct usage only after a successful generation; failed requests never consume quota.
- Never activate Premium from a client signal. Only server-verified provider lookup/webhook.
- No screenshot persistence. Validate MIME + size server-side.
- Logo is the owner's uploaded asset: never redraw or recolour it.

## Review Focus
- Unreadable or non-chat screenshot: must return a clear honest error, not invented context.
- Double-submit / retry on the same request: must not double-charge quota.
- Provider says paid but webhook never arrives: status lookup must still activate.
- Devanagari or English-only output leaking through when the user chose Nepanglish.
- A premium-only endpoint called by a free user: must be refused by the server, not just hidden.

## Tasks
1. Schema + RLS + atomic usage functions (`supabase/migrations/*.sql`) — tests in `tests/sql/`.
2. Shared logic: vibes, languages, prompts, AI adapter, provider adapters (`supabase/functions/_shared/*.ts`) — tests in `tests/logic/`.
3. Edge functions: generate, khalti-initiate/verify/webhook, esewa-initiate/verify/webhook, admin, account-delete.
4. Web app: brand system, public site, auth, onboarding, three AI tools, paywall, profile, settings, admin.
5. Docs: CONFIG (exact missing credentials), DEPLOY, PRICING, LEGAL, MARKETING-NEPAL, AD-CONCEPT.
6. Deploy the SPA to GitHub Pages; run the full test suite.
