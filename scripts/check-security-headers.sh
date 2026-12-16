#!/usr/bin/env bash
set -euo pipefail

URL="${1:-${SECURITY_BASE_URL:-}}"
if [ -z "$URL" ]; then
  echo "usage: check-security-headers.sh <url>" >&2
  exit 2
fi

BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

HEADERS="$(curl -sS -D - -o "$BODY" "$URL")"
HEADERS="$(printf '%s\n' "$HEADERS" | tr -d '\r')"

header_value() {
  printf '%s\n' "$HEADERS" | awk -v wanted="$1" '
    tolower($1) == tolower(wanted ":") { sub(/^[^:]*:[ ]*/, ""); print; exit }
  '
}

fail=0
note() { echo "check-security-headers: $1"; }

CSP="$(header_value 'Content-Security-Policy')"
HSTS="$(header_value 'Strict-Transport-Security')"
XCTO="$(header_value 'X-Content-Type-Options')"
REFERRER="$(header_value 'Referrer-Policy')"

[ -n "$CSP" ] || { note "missing Content-Security-Policy"; fail=1; }
[ -n "$HSTS" ] || { note "missing Strict-Transport-Security"; fail=1; }
[ "$XCTO" = "nosniff" ] || { note "X-Content-Type-Options must be nosniff (got '$XCTO')"; fail=1; }
[ "$REFERRER" = "strict-origin-when-cross-origin" ] || {
  note "Referrer-Policy must be strict-origin-when-cross-origin (got '$REFERRER')"
  fail=1
}

SCRIPT_SRC="$(printf '%s\n' "$CSP" | tr ';' '\n' | sed -n 's/^ *script-src //p' | head -n 1)"
if ! printf '%s' "$SCRIPT_SRC" | grep -qE "'nonce-[A-Za-z0-9+/=]+'"; then
  note "script-src lacks a CSP nonce"
  fail=1
fi
if printf '%s' "$SCRIPT_SRC" | grep -q "unsafe-inline"; then
  note "script-src must not allow unsafe-inline"
  fail=1
fi
if printf '%s' "$SCRIPT_SRC" | grep -q "unsafe-eval"; then
  note "script-src must not allow unsafe-eval in production"
  fail=1
fi

inline_fail=0
while IFS= read -r tag; do
  [ -n "$tag" ] || continue
  case "$tag" in
    *" src="*) continue ;;
  esac
  case "$tag" in
    *"nonce="*) continue ;;
  esac
  note "inline script without nonce: $tag"
  inline_fail=1
done < <(grep -oE '<script[^>]*>' "$BODY" | sort -u || true)
if [ "$inline_fail" -ne 0 ]; then
  fail=1
fi

if [ "$fail" -ne 0 ]; then
  echo "check-security-headers: FAILED for $URL"
  exit 1
fi

echo "check-security-headers: OK for $URL"
