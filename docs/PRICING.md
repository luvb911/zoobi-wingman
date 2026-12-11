# Pricing (NPR)

Prices are **configuration, not code**. They live in `app_settings.pricing` and are editable in `/app/admin` without a redeploy. The seed values are drafts:

```json
{
  "currency": "NPR",
  "is_draft": true,
  "plans": [
    { "id": "premium_monthly", "label": "Monthly", "amount_npr": 249,  "days": 30 },
    { "id": "premium_yearly",  "label": "Yearly",  "amount_npr": 1999, "days": 365, "badge": "Best value" }
  ]
}
```

Until you set final numbers, the Pricing page and the Upgrade screen say the pricing is a draft. Paid periods are never cut short by a later price change.

## Limits (also configuration)

```json
{
  "free":    { "screenshot": 3,   "pickup": 10,  "manual": 0 },
  "premium": { "screenshot": 100, "pickup": 200, "manual": 100 }
}
```

`manual: 0` for free is what makes the manual generator premium-only: the server refuses it, not just the UI.

## How to set a final price

1. Decide from real data, not vibes: Nepali student willingness to pay, and the wallet MDR you were quoted.
2. Update `pricing` in `/app/admin`.
3. Change `is_draft` to `false` so the draft notice disappears.
4. Buy one month yourself with each provider before announcing anything.

## Fair use

Premium is "higher limits", not "infinite". The server still counts every generation per day, which keeps a single heavy account from eating the AI budget.
