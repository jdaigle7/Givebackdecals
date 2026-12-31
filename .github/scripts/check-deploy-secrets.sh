#!/usr/bin/env bash
# Stops the deploy before anything changes if a required secret is missing.
set -euo pipefail
missing=0
for name in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID ADMIN_PASSWORD; do
  if [ -z "${!name:-}" ]; then
    echo "::error::The secret $name is not set in the GitHub environment 'production' (Settings > Environments > production)."
    missing=1
  fi
done
pw="${ADMIN_PASSWORD:-}"
if [ -n "$pw" ] && [ "${#pw}" -lt 10 ]; then
  echo "::error::ADMIN_PASSWORD should be at least 10 characters."
  missing=1
fi
exit $missing
