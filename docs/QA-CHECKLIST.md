# QA checklist

Automated coverage runs with `npm test`. Anything marked **manual** needs a real deployment, a real account, or a real payment.

## Automated (this repo)

| Area | Test |
|---|---|
| Migrations apply in order | `tests/sql/schema.test.ts` |
| Profile auto-created on signup | `tests/sql/schema.test.ts` |
| Free screenshot limit = 3/day, 4th refused | `tests/sql/schema.test.ts` |
| Duplicate request id never double-charges | `tests/sql/schema.test.ts` |
| Failed generation refunds quota, finalize is idempotent | `tests/sql/schema.test.ts` |
| History written only on success | `tests/sql/schema.test.ts` |
| Manual refused to free users, allowed after verified payment | `tests/sql/schema.test.ts` |
| Replayed provider transaction does not double-activate | `tests/sql/schema.test.ts` |
| Expired period falls back to free | `tests/sql/schema.test.ts` |
| RLS hides other users' rows | `tests/sql/schema.test.ts` |
| Self-promotion to admin blocked | `tests/sql/schema.test.ts` |
| Direct writes to quota/payment/subscription tables blocked | `tests/sql/schema.test.ts` |
| Pricing readable by anon, AI config not | `tests/sql/schema.test.ts` |
| Admin RPCs closed to normal users | `tests/sql/schema.test.ts` |
| Devanagari rejected/dropped, duplicates removed | `tests/logic/guard.test.ts` |
| JSON extraction from fenced/prose answers | `tests/logic/guard.test.ts` |
| Image magic-byte validation, size cap, type mismatch | `tests/logic/validate.test.ts` |
| Prompt carries language register, vibes, safety rules | `tests/logic/prompts.test.ts` |
| AI adapter: model switch, retry on 429, no retry on 401, timeout, empty | `tests/logic/ai.test.ts` |
| Unreadable screenshot returns no invented replies | `tests/logic/generation.test.ts` |
| Devanagari answer triggers one repair call | `tests/logic/generation.test.ts` |
| Khalti initiate uses paisa + merchant key; amount mismatch rejected | `tests/logic/payments.test.ts` |
| eSewa HMAC signature matches an independent implementation | `tests/logic/payments.test.ts` |
| Tampered eSewa callback rejected | `tests/logic/payments.test.ts` |
| NPR→paisa conversion, plan lookup | `tests/logic/payments.test.ts` |

## Manual, before launch

- [ ] Google sign-in end to end (consent screen → onboarding → home)
- [ ] Apple sign-in end to end
- [ ] Email signup with confirmation link
- [ ] Session persists across reload and after 1 hour
- [ ] Onboarding: language + vibes saved, returning user skips it
- [ ] Real screenshot from WhatsApp, Instagram DM and Tinder
- [ ] Blurry / cropped screenshot: honest refusal, no quota consumed
- [ ] All five vibes, all three languages, spot-checked for naturalness
- [ ] Free user hits limit 4 → correct popup, server returns 429
- [ ] Free user opens Manual Text → paywall, and the API refuses even with a forged request
- [ ] One real Khalti payment → Premium active, period correct
- [ ] One real eSewa payment → Premium active, period correct
- [ ] Payment cancelled mid-flow → stays free, no orphan subscription
- [ ] Webhook replay → `already_processed`, no double period
- [ ] Admin: stats, user list, limits edit, pricing edit all reflect immediately
- [ ] Account deletion removes profile, usage, history
- [ ] iPhone Safari + Android Chrome + desktop, bottom nav and safe areas
- [ ] Screen reader pass on the three tool pages
