#!/usr/bin/env bash
# Stop the Traxer host server cleanly. Used by `make stop` and `make uninstall`.
set -uo pipefail
PID_FILE="$HOME/Library/Application Support/Traxer/traxer.pid"

stop_pid() {
  local pid="$1"
  kill -0 "$pid" 2>/dev/null || return 0
  kill -TERM "$pid" 2>/dev/null || true
  for _ in $(seq 1 20); do
    kill -0 "$pid" 2>/dev/null || return 0
    sleep 0.2
  done
  kill -KILL "$pid" 2>/dev/null || true
}

if [ -f "$PID_FILE" ]; then
  PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  [ -n "$PID" ] && stop_pid "$PID"
  rm -f "$PID_FILE"
fi

# Orphaned host processes from older builds (scan workers live inside the server process,
# but a stale server without a listener must go too). The [b]un guard avoids self-match.
for pid in $(pgrep -f '[b]un server/index.ts' || true); do
  stop_pid "$pid"
done

# Fallback for a stale/unmanaged listener (e.g. an older build).
LISTENER="$(lsof -ti tcp:8787 -sTCP:LISTEN 2>/dev/null | head -1 || true)"
if [ -n "$LISTENER" ]; then
  stop_pid "$LISTENER"
fi

if lsof -ti tcp:8787 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Traxer: Port 8787 noch belegt" >&2
  exit 1
fi
echo "Traxer: Host-Server sauber beendet"