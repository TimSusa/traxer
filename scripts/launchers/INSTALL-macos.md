# Traxer — macOS

## Install into /Applications

1. Download `traxer-<version>-mac-app.zip` and unzip it.
2. Drag **Traxer.app** into your `/Applications` folder.
3. Start it from Launchpad, Spotlight or the Dock. It shows a Dock icon while
   running; right-click the icon → **Options → Keep in Dock** to pin it.
4. The launcher starts the host API on port 8787 and opens
   http://127.0.0.1:8787 in your browser. In the app pick a source folder on the
   left and add a destination with `+`.

`Traxer.app` needs **Bun 1.3+** (https://bun.sh) on the machine; the launcher
finds it in `~/.bun/bin`, `/opt/homebrew/bin` and `/usr/local/bin`, so a
Finder double-click works without a terminal `PATH`. It is a plain
`.app` bundle — no Electron, no system-wide installer, nothing written outside
this app folder.

**First launch after downloading:** Gatekeeper may say the app is from an
unidentified developer because it is not signed with a paid Developer ID.
Right-click `Traxer.app` → **Open** → **Open** (or run
`xattr -dr com.apple.quarantine /Applications/Traxer.app`). This is a one-time
step; a locally generated copy has no quarantine at all.

## Alternative (no /Applications)

`traxer-<version>-macos.zip` contains `start-mac.command`: double-click it from
any folder to start the host without installing an app.

## iPad

On the same network, open Safari at `http://<host-lan-ip>:8787` and use
**Share → Add to Home Screen**. The host must keep running.

Your music never leaves the host machine.
