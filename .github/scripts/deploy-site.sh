#!/usr/bin/env bash
# Deploys the site: deploy-site.sh staging | production
#   production  <project>.pages.dev and the real domain, database <db>
#   staging     staging.<project>.pages.dev, database <db>-staging, never sends email
# Needs CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and ADMIN_PASSWORD, plus PROJECT and DB_NAME.
set -euo pipefail
case "${1:-}" in
  production) pages_env=production; branch=main; db="$DB_NAME"; url="https://$PROJECT.pages.dev" ;;
  staging) pages_env=preview; branch=staging; db="$DB_NAME-staging"; url="https://staging.$PROJECT.pages.dev" ;;
  *) echo "Usage: $0 staging|production"; exit 2 ;;
esac

# 1. Stop before anything changes if a secret is missing.
missing=0
for name in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID ADMIN_PASSWORD; do
  if [ -z "${!name:-}" ]; then
    echo "::error::The secret $name is not set in the GitHub environment '$1' (Settings > Environments > $1)."
    missing=1
  fi
done
if [ -n "${ADMIN_PASSWORD:-}" ] && [ "${#ADMIN_PASSWORD}" -lt 10 ]; then
  echo "::error::ADMIN_PASSWORD should be at least 10 characters."
  missing=1
fi
[ "$missing" = 0 ] || exit 1

# 2. Find or create this environment's database, and put its id under its own name in wrangler.toml.
find_db() {
  npx wrangler d1 list --json | node -e 'const l=JSON.parse(require("fs").readFileSync(0,"utf8"));const d=l.find(x=>x.name===process.argv[1]);process.stdout.write(d?d.uuid:"")' "$db"
}
id="$(find_db)"
if [ -z "$id" ]; then
  echo "Creating D1 database $db"
  npx wrangler d1 create "$db" >/dev/null
  id="$(find_db)"
fi
[ -n "$id" ] || { echo "::error::Could not find or create the D1 database $db"; exit 1; }
sed -i "/^database_name = \"$db\"\$/,/^database_id = /s/^database_id = .*/database_id = \"$id\"/" wrangler.toml
grep -q "^database_id = \"$id\"\$" wrangler.toml || { echo "::error::wrangler.toml has no entry for $db"; exit 1; }
sed -i "s/^name = .*/name = \"$PROJECT\"/" wrangler.toml
npx wrangler d1 execute "$db" --remote --file=schema.sql --yes

# 3. Create the site the first time. An error here usually means it already exists; if not, the next step fails.
npx wrangler pages project create "$PROJECT" --production-branch main 2>/dev/null || true

# 4. Pages secrets only reach deployments made after they are set, so they go on first.
put() { printf '%s' "$2" | npx wrangler pages secret put "$1" --project-name "$PROJECT" --env "$pages_env"; }
put ADMIN_PASSWORD "$ADMIN_PASSWORD"
if [ "$1" = production ]; then
  if [ -n "${RESEND_API_KEY:-}" ]; then put RESEND_API_KEY "$RESEND_API_KEY"; fi
  if [ -n "${MAIL_FROM:-}" ]; then put MAIL_FROM "$MAIL_FROM"; fi
fi

# 5. Deploy, then wait until the address serves exactly this commit.
echo "$GITHUB_SHA" > public/version.txt
npx wrangler pages deploy --project-name "$PROJECT" --branch "$branch" --commit-dirty=true
for _ in $(seq 1 18); do
  if [ "$(curl -fsS -m 20 "$url/version.txt?$RANDOM" 2>/dev/null)" = "$GITHUB_SHA" ] && curl -fsS -m 20 -o /dev/null "$url/"; then
    echo "$url is serving this commit"
    if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then echo "Deployed to $url" >> "$GITHUB_STEP_SUMMARY"; fi
    exit 0
  fi
  sleep 10
done
echo "::error::$url is not serving this commit after deploying"; exit 1
