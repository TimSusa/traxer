#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Finder double-clicks do not inherit the terminal PATH.
export PATH="$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v bun >/dev/null 2>&1; then
  echo "Traxer needs Bun 1.3+ — install it from https://bun.sh" >&2
  exit 1
fi
bun server/index.ts &
SERVER_PID=$!
for _ in $(seq 1 20); do
  if curl -sf http://127.0.0.1:8787/api/library >/dev/null 2>&1; then break; fi
  sleep 0.5
done
xdg-open "http://127.0.0.1:8787" 2>/dev/null || true
wait "$SERVER_PID"