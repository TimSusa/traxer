#!/usr/bin/env bash
# Install the locally built Traxer.app. Called by `make install`.
set -euo pipefail
SRC="${1:-release-artifacts/Traxer.app}"
PREFIX="${PREFIX:-/Applications}"
DOCK="${DOCK:-0}"

if [ "$(uname -s)" != "Darwin" ]; then
  echo "make install builds a macOS .app only. On Linux/Windows use the portable" >&2
  echo "bundles from the GitHub release (start-linux.sh / start-windows.bat)." >&2
  exit 1
fi

if ! command -v bun >/dev/null 2>&1; then
  for candidate in "$HOME/.bun/bin/bun" /opt/homebrew/bin/bun /usr/local/bin/bun; do
    if [ -x "$candidate" ]; then
      export PATH="$(dirname "$candidate"):$PATH"
      break
    fi
  done
fi
if ! command -v bun >/dev/null 2>&1; then
  echo "Traxer needs Bun 1.3+ — install it from https://bun.sh" >&2
  exit 1
fi

if [ ! -d "$SRC" ]; then
  echo "Missing $SRC — run 'make app' first." >&2
  exit 1
fi

mkdir -p "$PREFIX"
# A running .app launcher must not survive the bundle replacement. Its quit
# handler stops the host server, so this also cleans up any old version.
for pid in $(pgrep -f 'Traxer.app/Contents/MacOS/traxer' || true); do
  kill -TERM "$pid" 2>/dev/null || true
done
# An update must not leave an old server holding port 8787.
bash "$(dirname "$0")/stop.sh" || true
DEST="$PREFIX/Traxer.app"
rm -rf "$DEST"
cp -R "$SRC" "$DEST"
chmod +x "$DEST/Contents/MacOS/traxer"
xattr -dr com.apple.quarantine "$DEST" 2>/dev/null || true
echo "installed $DEST"
plutil -lint "$DEST/Contents/Info.plist"

if [ "$DOCK" = "1" ]; then
  bash "$(dirname "$0")/dock.sh" "$DEST"
fi