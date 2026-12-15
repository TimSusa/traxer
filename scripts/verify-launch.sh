#!/usr/bin/env bash
# Verify that every Dock/Finder launch reuses the existing Traxer UI instead of
# opening another browser tab. Run after `make install` on macOS.
set -uo pipefail
APP="${1:-/Applications/Traxer.app}"
PREFIX="http://127.0.0.1:8787/"
HEALTH="http://127.0.0.1:8787/api/health"

count_ui() {
	if ! pgrep -x "Google Chrome" >/dev/null 2>&1; then
		printf '0'
		return
	fi
	osascript -e 'tell application "Google Chrome" to get URL of every tab of every window' 2>/dev/null |
		tr ',' '\n' | grep -F "$PREFIX" | wc -l | tr -d ' '
}

wait_ui() {
	for _ in $(seq 1 40); do
		[ "$(count_ui)" -ge 1 ] && return 0
		sleep 0.25
	done
	return 1
}

close_ui() {
	if ! pgrep -x "Google Chrome" >/dev/null 2>&1; then return; fi
	osascript -e 'tell application "Google Chrome"
		repeat with w in windows
			set doomed to {}
			repeat with t in (tabs of w)
				if (URL of t) starts with "http://127.0.0.1:8787/" then set end of doomed to t
			end repeat
			repeat with t in doomed
				try
					close t
				end try
			end repeat
		end repeat
	end tell' >/dev/null 2>&1 || true
}

wait_health() {
	for _ in $(seq 1 60); do
		curl -sf --max-time 2 "$HEALTH" >/dev/null 2>&1 && return 0
		sleep 0.25
	done
	return 1
}

launcher_pids() { pgrep -f "$APP/Contents/MacOS/traxer" || true; }
force_quit() {
	for pid in $(launcher_pids); do kill -9 "$pid" 2>/dev/null || true; done
	sleep 1
}
clean_quit() {
	for pid in $(launcher_pids); do kill -TERM "$pid" 2>/dev/null || true; done
	sleep 2
}
fail() {
	echo "FAIL: $1"
	exit 1
}

echo "== clean slate =="
close_ui
for pid in $(launcher_pids); do kill -9 "$pid" 2>/dev/null || true; done
bash "$APP/Contents/Resources/scripts/stop.sh" >/dev/null 2>&1 || true
sleep 0.5

echo "== 1st start =="
open -a "$APP"
wait_health || fail "server unhealthy on 1st start"
wait_ui || fail "UI did not appear on 1st start"
FIRST=$(count_ui)
echo "UI after 1st start: $FIRST"

echo "== force quit + 2nd start =="
force_quit
open -a "$APP"
wait_health || fail "server unhealthy on 2nd start"
wait_ui || fail "UI did not appear on 2nd start"
SECOND=$(count_ui)
echo "UI after 2nd start: $SECOND"

echo "== Dock Quit + cold start =="
clean_quit
if lsof -ti tcp:8787 -sTCP:LISTEN >/dev/null 2>&1; then
	echo "port 8787 still busy after Dock Quit: FAIL"
	exit 1
fi
open -a "$APP"
wait_health || fail "server unhealthy on cold start"
wait_ui || fail "UI did not appear on cold start"
sleep 2
THIRD=$(count_ui)
echo "UI after 3rd start: $THIRD"

# A reused tab must be reloaded: a freshly started host server otherwise has
# no active source and stale inode ids cannot resolve /api/media?id=...
cold_source=$(curl -s "$HEALTH" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("source") or "")')
echo "health.source after cold start: ${cold_source:-<null>}"
if [ -z "$cold_source" ]; then
	fail "reused tab was not reloaded; host server has no active source"
fi

clean_quit
echo "result: first=$FIRST second=$SECOND third=$THIRD"
if [ "$FIRST" = 1 ] && [ "$SECOND" = 1 ] && [ "$THIRD" = 1 ]; then
	echo "PASS: one UI reused across force quit and cold start"
	exit 0
fi
echo "FAIL: a second or third launch opened another tab"
exit 1