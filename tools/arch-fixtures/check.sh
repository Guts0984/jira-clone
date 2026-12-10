#!/usr/bin/env bash
# Runs the architecture linters on deliberately broken fixtures and expects each one to fail with its rule (AC14).
set -uo pipefail
cd "$(dirname "$0")/../.."

FIXTURES=tools/arch-fixtures
failures=0

run() {
  case "$1" in
    depcruise) pnpm exec depcruise "$2" --config .dependency-cruiser.cjs --output-type err ;;
    steiger) pnpm exec steiger "$2/src" ;;
    eslint) pnpm exec eslint --no-ignore "$2" ;;
  esac
}

expect_violation() {
  local tool="$1" fixture="$2" rule="$3" output status
  output="$(run "$tool" "$FIXTURES/$fixture" 2>&1 | sed 's/\x1b\[[0-9;]*m//g')"
  status=$?
  if [[ $status -ne 0 && "$output" == *"$rule"* ]]; then
    echo "PASS  $fixture -> $rule"
    grep -m1 -F "$rule" <<<"$output" | sed 's/^/        /'
  else
    echo "FAIL  $fixture: expected $tool to report $rule (exit $status)"
    sed 's/^/        /' <<<"$output" | head -20
    failures=$((failures + 1))
  fi
}

expect_clean() {
  local tool="$1" fixture="$2" output
  if output="$(run "$tool" "$FIXTURES/$fixture" 2>&1)"; then
    echo "PASS  $fixture -> no violations"
  else
    echo "FAIL  $fixture: expected no violations"
    sed 's/^/        /' <<<"$output" | head -20
    failures=$((failures + 1))
  fi
}

expect_absent() {
  local tool="$1" fixture="$2" rule="$3" output
  output="$(run "$tool" "$FIXTURES/$fixture" 2>&1)"
  if [[ "$output" != *"$rule"* ]]; then
    echo "PASS  $fixture -> no $rule"
  else
    echo "FAIL  $fixture: $rule reported"
    failures=$((failures + 1))
  fi
}

expect_violation depcruise backend/domain-imports-typeorm domain-is-plain-typescript
expect_violation depcruise backend/domain-imports-infrastructure domain-is-plain-typescript
expect_violation depcruise backend/domain-imports-node-builtin domain-is-plain-typescript
expect_violation depcruise backend/domain-imports-library domain-is-plain-typescript
expect_violation depcruise backend/unresolvable-import not-to-unresolvable
expect_violation depcruise backend/presentation-imports-domain presentation-no-domain-internals
expect_violation depcruise backend/application-imports-infrastructure application-no-adapters
expect_violation depcruise backend/presentation-imports-infrastructure presentation-no-infrastructure
expect_violation depcruise backend/module-deep-import module-only-via-public-api
expect_violation depcruise backend/context-deep-import context-only-via-public-api
expect_violation depcruise backend/platform-imports-context platform-no-contexts
expect_violation depcruise backend/cycle no-circular
expect_clean depcruise backend/allowed

expect_violation steiger web/feature-cross-import 'Forbidden cross-import from slice'
expect_violation steiger web/layer-violation 'Forbidden import from higher layer'
expect_violation steiger web/public-api-sidestep 'Forbidden sidestep of public API'
expect_violation eslint web/alias-deep-import.ts no-restricted-imports
expect_absent steiger web/renamed-layers fsd/typo-in-layer-name

if ((failures > 0)); then
  echo "$failures architecture check(s) did not behave as expected"
  exit 1
fi
echo "all architecture rules fail on their fixtures"
