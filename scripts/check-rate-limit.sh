#!/usr/bin/env bash
# Checks the Nginx per-IP auth rate limit against a running stack (docker compose up).
# Usage: scripts/check-rate-limit.sh [base-url]   (default http://localhost:${HTTP_PORT:-8080})
set -euo pipefail

BASE_URL="${1:-http://localhost:${HTTP_PORT:-8080}}"
BURST="${NGINX_AUTH_BURST:-5}"
ATTEMPTS=$((BURST + 6))
failures=0

pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1"; failures=$((failures + 1)); }

post() {
  curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{}' "$@"
}

codes=()
for _ in $(seq 1 "$ATTEMPTS"); do
  codes+=("$(post "$BASE_URL/api/v1/auth/login")")
done
allowed=0
for code in "${codes[@]}"; do [[ "$code" != 429 ]] && allowed=$((allowed + 1)); done
echo "login x$ATTEMPTS -> ${codes[*]}"

if ((allowed <= BURST + 1)) && [[ "${codes[-1]}" == 429 ]]; then
  pass "at most $((BURST + 1)) requests pass, then 429 ($allowed passed)"
else
  fail "expected at most $((BURST + 1)) non-429 answers ending in 429, got $allowed"
fi

body_file="$(mktemp)"
headers_file="$(mktemp)"
trap 'rm -f "$body_file" "$headers_file"' EXIT
curl -s -o "$body_file" -D "$headers_file" -X POST -H 'Content-Type: application/json' -d '{}' \
  "$BASE_URL/api/v1/auth/login"
if jq -e '.code == "RATE_LIMITED" and (.message | length > 0) and (.requestId | length > 0)' "$body_file" >/dev/null; then
  pass "429 body is the JSON error envelope: $(cat "$body_file")"
else
  fail "429 body is not the JSON envelope: $(cat "$body_file")"
fi
grep -qi '^retry-after: ' "$headers_file" && pass "Retry-After header present" || fail "Retry-After header missing"
grep -qi '^content-type: application/json' "$headers_file" && pass "Content-Type is JSON" || fail "Content-Type is not JSON"

check_429() {
  local label="$1"
  shift
  local code
  code="$(post "$@")"
  [[ "$code" == 429 ]] && pass "$label -> 429" || fail "$label -> $code (expected 429)"
}

check_429 "spoofed X-Forwarded-For" -H 'X-Forwarded-For: 198.51.100.23' -H 'X-Real-IP: 198.51.100.23' \
  "$BASE_URL/api/v1/auth/login"
check_429 "uppercase path /auth/LOGIN" "$BASE_URL/api/v1/auth/LOGIN"
check_429 "trailing slash /auth/login/" "$BASE_URL/api/v1/auth/login/"
check_429 "register shares the per-IP bucket" "$BASE_URL/api/v1/auth/register"
check_429 "refresh shares the per-IP bucket" "$BASE_URL/api/v1/auth/refresh"

code="$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/api/v1/auth/login")"
[[ "$code" != 429 ]] && pass "GET /auth/login is not limited ($code)" || fail "GET /auth/login was limited"
code="$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/api/v1/health/live")"
[[ "$code" == 200 ]] && pass "/api/v1/health/live not limited (200)" || fail "/api/v1/health/live -> $code"

if ((failures > 0)); then
  echo "$failures check(s) failed"
  exit 1
fi
echo "all checks passed"
