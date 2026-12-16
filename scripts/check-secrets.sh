#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

EXCLUDES=(
  --exclude-dir=.git
  --exclude-dir=node_modules
  --exclude-dir=.next
  --exclude-dir=coverage
  --exclude-dir=playwright-report
  --exclude-dir=test-results
  --exclude=package-lock.json
  --exclude=check-secrets.sh
)

IGNORE_FILE=".secretsignore"
fail=0

scan() {
  local label="$1"
  local pattern="$2"
  local output
  output="$(grep -rInE "$pattern" "${EXCLUDES[@]}" . 2>/dev/null || true)"
  if [ -f "$IGNORE_FILE" ]; then
    output="$(printf '%s\n' "$output" | grep -vF -f "$IGNORE_FILE" || true)"
  fi
  if [ -n "$output" ]; then
    echo "Secret scan failed: $label"
    printf '%s\n' "$output" | cut -c1-200
    fail=1
  fi
}

scan "AWS access key id" 'AKIA[0-9A-Z]{16}'
scan "private key block" '-----BEGIN [A-Z ]*PRIVATE KEY-----'
scan "Stripe live key" 'sk_live_[0-9A-Za-z]{8,}'
scan "GitHub token" 'gh[pousr]_[A-Za-z0-9]{20,}'
scan "GitHub fine-grained token" 'github_pat_[A-Za-z0-9_]{20,}'
scan "Slack token" 'xox[baprs]-[0-9A-Za-z-]{10,}'
scan "JWT" 'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}'
scan "database URL with password" 'postgres(ql)?://[^:/@[:space:]]+:[^@[:space:]]+@'
scan "secret-shaped NEXT_PUBLIC_ name" 'NEXT_PUBLIC_[A-Z0-9_]*(SECRET|PRIVATE_KEY|API_KEY|ACCESS_KEY|TOKEN|PASSWORD)'

tracked_env="$(git ls-files 2>/dev/null | grep -E '(^|/)\.env' || true)"
if [ -n "$tracked_env" ]; then
  echo "Secret scan failed: .env file is tracked"
  printf '%s\n' "$tracked_env"
  fail=1
fi

if [ "$fail" -ne 0 ]; then
  echo "check-secrets: FAILED"
  exit 1
fi

echo "check-secrets: OK"
