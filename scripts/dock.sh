#!/usr/bin/env bash
# Idempotently pin Traxer.app in the macOS Dock. Called by `make dock` / DOCK=1.
set -euo pipefail
APP="${1:-/Applications/Traxer.app}"
PLIST="$HOME/Library/Preferences/com.apple.dock.plist"

if defaults read com.apple.dock persistent-apps 2>/dev/null | grep -qF "$APP"; then
  echo "Dock icon already present for $APP"
  exit 0
fi

if [ -f "$PLIST" ]; then
  cp "$PLIST" "$PLIST.traxer.bak"
  echo "backup: $PLIST.traxer.bak"
fi

defaults write com.apple.dock persistent-apps -array-add \
  "<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>$APP</string><key>_CFURLStringType</key><integer>0</integer></dict></dict></dict>"

if pgrep -x Dock >/dev/null 2>&1; then
  killall Dock
fi
echo "Dock icon added for $APP"
