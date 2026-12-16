#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

bash scripts/check-secrets.sh
npm audit --omit=dev --audit-level=high

BASE_URL="${SECURITY_BASE_URL:-}"
CHECK_PATH="${SECURITY_CHECK_PATH:-products?page=1}"
PORT="${SECURITY_PORT:-3100}"
START_LOG="$(mktemp)"
SERVER_PID=""

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -f "$START_LOG"
}
trap cleanup EXIT

if [ -z "$BASE_URL" ]; then
  if [ ! -f "$ROOT/node_modules/next/dist/bin/next" ]; then
    echo "verify:security: next is not installed; run npm ci first" >&2
    exit 1
  fi
  BASE_URL="http://127.0.0.1:${PORT}"
  node "$ROOT/node_modules/next/dist/bin/next" start -p "$PORT" >"$START_LOG" 2>&1 &
  SERVER_PID=$!
  ready=0
  for _ in $(seq 1 60); do
    if curl -fsS -o /dev/null "${BASE_URL}/" 2>/dev/null; then
      ready=1
      break
    fi
    sleep 0.5
  done
  if [ "$ready" -ne 1 ]; then
    echo "verify:security: next start did not become ready on port ${PORT}" >&2
    cat "$START_LOG" >&2 || true
    exit 1
  fi
  echo "verify:security: started next on ${BASE_URL}"
fi

bash scripts/check-security-headers.sh "${BASE_URL}/${CHECK_PATH}"
