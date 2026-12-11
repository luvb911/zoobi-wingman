# Nepal payments: what is actually possible

ZOOBI only ships payment paths that a Nepali merchant can really get. Nothing here is simulated.

## Khalti (KPG-2 ePayment)

- **Flow:** server creates a payment (`epayment/initiate`) → returns `pidx` + `payment_url` → user pays in the Khalti app/web → Khalti redirects back with `pidx` → **our server looks the payment up** (`epayment/lookup`) → only `status: Completed` with the exact expected amount activates Premium.
- **Recurring:** Khalti does offer subscription-style products, but availability depends on merchant approval and is not guaranteed by the standard ePayment merchant account. ZOOBI therefore does **not** promise auto-renew.
- **Webhook:** configured in the Khalti merchant dashboard. ZOOBI's handler (`payments-khalti-webhook`) treats the payload as a hint and still performs its own lookup before activating.
- **Amounts:** paisa (NPR × 100), integer. `nprToPaisa()` handles the conversion and is unit-tested.
- **Fees:** merchant discount rate is set per merchant agreement and is not a public fixed number. Ask Khalti for your MDR in writing before you set prices.

## eSewa (ePay v2)

- **Flow:** server builds a signed form and posts the browser to eSewa → eSewa redirects to `success_url` with a base64 `data` parameter containing `transaction_code`, `status`, `total_amount`, `transaction_uuid`, `product_code`, `signed_field_names`, `signature`.
- **Signature:** `base64(HMAC-SHA256(secret, "total_amount=..,transaction_uuid=..,product_code=.."))` on the request, and the same HMAC over the declared `signed_field_names` values on the callback. Both are implemented and unit-tested against an independent Node HMAC.
- **Second check:** the signature only proves the redirect is genuine. ZOOBI then calls the eSewa transaction status API and requires `COMPLETE` plus the exact amount before activating.
- **Recurring:** ePay v2 is a one-time payment product. There is no reliable auto-renew, which is why ZOOBI sells a verified one-time period and asks you to renew.
- **Webhook:** ePay v2 reports by redirect. `payments-esewa-webhook` exists as an idempotent reconciliation endpoint for "paid but closed the tab" and is safe to call from a cron.

## Why ZOOBI sells periods, not subscriptions

Nepali wallets are not card rails. Auto-renew either does not exist or needs a special merchant arrangement. Selling a verified 30/365-day period is honest, works today, and never silently charges someone who forgot. The pricing config in the admin panel controls amount and days.

## Never do these

- Activate Premium from a redirect, a query string, or an uploaded screenshot of a receipt.
- Trust `amount` from the client. ZOOBI reads the amount from the pending `payment_records` row it created.
- Store wallet credentials. ZOOBI never sees them.
