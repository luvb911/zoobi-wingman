#!/usr/bin/env bash
# One command to take ZOOBI from repo to running product.
#   1. cp .env.go-live.example .env.go-live   (fill it in)
#   2. ./scripts/go-live.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env.go-live ]; then
  echo "Missing .env.go-live. Copy .env.go-live.example and fill it in." >&2
  exit 1
fi
set -a; . ./.env.go-live; set +a

for v in SUPABASE_REF SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD AI_API_KEY APP_URL; do
  [ -n "${!v:-}" ] || { echo "Missing $v in .env.go-live" >&2; exit 1; }
done

echo "==> Installing CLI"
command -v supabase >/dev/null || npm i -g supabase

echo "==> Linking project $SUPABASE_REF"
supabase link --project-ref "$SUPABASE_REF" --password "$SUPABASE_DB_PASSWORD"

echo "==> Applying migrations"
supabase db push --password "$SUPABASE_DB_PASSWORD"

echo "==> Setting function secrets"
SECRETS=(
  "AI_API_KEY=$AI_API_KEY"
  "AI_PROVIDER=${AI_PROVIDER:-openai_compatible}"
  "AI_BASE_URL=${AI_BASE_URL:-https://api.openai.com/v1}"
  "AI_TEXT_MODEL=${AI_TEXT_MODEL:-gpt-4o-mini}"
  "AI_VISION_MODEL=${AI_VISION_MODEL:-gpt-4o-mini}"
  "APP_URL=$APP_URL"
)
[ -n "${KHALTI_SECRET_KEY:-}" ] && SECRETS+=("KHALTI_SECRET_KEY=$KHALTI_SECRET_KEY")
[ -n "${ESEWA_PRODUCT_CODE:-}" ] && SECRETS+=("ESEWA_PRODUCT_CODE=$ESEWA_PRODUCT_CODE")
[ -n "${ESEWA_SECRET_KEY:-}" ] && SECRETS+=("ESEWA_SECRET_KEY=$ESEWA_SECRET_KEY")
supabase secrets set "${SECRETS[@]}" --project-ref "$SUPABASE_REF"

echo "==> Deploying edge functions"
supabase functions deploy generate payments-khalti payments-khalti-webhook \
  payments-esewa payments-esewa-webhook admin account-delete health \
  --project-ref "$SUPABASE_REF"

echo "==> Building the web app"
npm --prefix web install
ANON_KEY="$(supabase projects api-keys --project-ref "$SUPABASE_REF" --output json 2>/dev/null | python3 -c 'import sys,json;print([k["api_key"] for k in json.load(sys.stdin) if k.get("name")=="anon"][0])' 2>/dev/null || true)"
VITE_SUPABASE_URL="https://${SUPABASE_REF}.supabase.co" VITE_SUPABASE_ANON_KEY="${ANON_KEY:-${VITE_SUPABASE_ANON_KEY:-}}" \
  npm --prefix web run build
[ -n "$ANON_KEY" ] || echo "WARNING: could not read the anon key. Set VITE_SUPABASE_ANON_KEY and rebuild." >&2

echo "==> Health check"
curl -s "https://${SUPABASE_REF}.supabase.co/functions/v1/health" || true
echo

echo "==> Publishing to GitHub Pages"
(cd web && npx gh-pages -d dist -b gh-pages)

cat <<'MSG'

Done. Remaining manual steps:
  1. Supabase Auth -> URL Configuration: Site URL + redirect URLs (docs/CONFIG.md)
  2. Enable Google / Apple providers if you want social login
  3. Make yourself admin:  update public.profiles set role='admin' where email='you@example.com';
  4. Buy one plan with each wallet at the smallest amount before announcing.
MSG
