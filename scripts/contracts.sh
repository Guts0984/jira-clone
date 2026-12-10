#!/usr/bin/env bash
# Usage: scripts/contracts.sh generate | check
set -euo pipefail

mode="${1:-}"
if [[ "$mode" != generate && "$mode" != check ]]; then
  echo "usage: $0 generate|check" >&2
  exit 2
fi

cd "$(dirname "$0")/.."
contracts=packages/contracts
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

pnpm --filter "@app/api..." build >/dev/null
node apps/api/dist/openapi/write-openapi.js "$tmp/openapi.raw.json"
pnpm --filter @app/contracts exec openapi-typescript "$tmp/openapi.raw.json" -o "$tmp/api.raw.ts" >/dev/null

pnpm exec prettier --stdin-filepath "$contracts/openapi.json" <"$tmp/openapi.raw.json" >"$tmp/openapi.json"
pnpm exec prettier --stdin-filepath "$contracts/src/generated/api.ts" <"$tmp/api.raw.ts" >"$tmp/api.ts"

if [[ "$mode" == generate ]]; then
  mkdir -p "$contracts/src/generated"
  cp "$tmp/openapi.json" "$contracts/openapi.json"
  cp "$tmp/api.ts" "$contracts/src/generated/api.ts"
  echo "contracts generated"
  exit 0
fi

if diff -u "$contracts/openapi.json" "$tmp/openapi.json" &&
  diff -u "$contracts/src/generated/api.ts" "$tmp/api.ts"; then
  echo "contracts are up to date"
else
  echo "contracts are stale: run pnpm contracts:generate" >&2
  exit 1
fi
