# Traxer

**Find the tracks for your next set. Pick a source, pick a sink, move fast.**

> A DJ's hard drive is not a library — it's a pile of maybes. Traxer is a
> two-folder workspace for working through huge collections of digital music:
> choose **die Quelle** (where the unsorted files are), choose **die Senke**
> (where the keepers go), preview everything at speed, and move tracks with
> real filesystem operations. No import, no database, no path typing.

![Stack: Svelte 5 · strict TypeScript · Bun · wavesurfer.js](https://img.shields.io/badge/stack-Svelte%205%20%7C%20TypeScript%20%7C%20Bun%20%7C%20wavesurfer.js-2d6cdf)
![License: MIT](https://img.shields.io/badge/license-MIT-22c55e)

---

## The use case

You have tens of thousands of files on an external SSD, a network share or a
Pioneer USB volume. You need to build **one perfect set** tonight. Most of the
work is listening — and deciding — not tagging metadata.

Traxer keeps that loop deliberately small:

```
SOURCE  ── listen ──►  DECIDE  ──►  SINK
(mounted drive)        heard /      (a folder you chose,
                        keep /        possibly on another disk)
                        reject
```

1. **Choose the source** from a Finder-like tree of mounted volumes, network
   shares and host folders. Expand lazily, tap a folder, never type a path.
2. **Listen** — the real audio file is decoded into a waveform; click anywhere
   in it to seek. Tracks are marked _Heard_ the moment playback starts.
3. **Choose one or more sinks** — destination folders are picked explicitly via
   `+`. They are independent of the source and can live on a different volume.
   The panel starts empty by design; it never mirrors the source tree.
4. **Move fast** — swipe a row, press a hotkey, drag a track onto a destination
   card, or multi-select and hit `↳ N hierher`.
5. **Change your mind** — every moved file has a `↩` button inside the destination
   that puts it back exactly where it came from. Nothing is deleted: removing a
   track from a sink moves it to the macOS Trash (or into a marked `BIN` folder
   in the source root when the OS Trash is not available).

---

## Highlights

### Listening

- Decoded **waveform** from the actual file (wavesurfer.js `WebAudio` backend),
  seek by click, autoplay switch, play/pause/stop, volume and a clickable
  time display (elapsed ↔ remaining).
- **Preview inside a destination**: click a filename or `▶` in an expanded
  destination to hear it — the waveform and player switch to that file, and the
  button becomes `⏸`.
- Durations from WAV headers and a cached `ffprobe` endpoint, resolved only
  for the virtualised rows that are actually on screen.

### Sources

- Finder-like tree starting at _This Mac_: volumes, network shares, local
  folders; lazy `/api/browse`, name search, collapsible nodes, "Reveal in Finder"
  on right-click.
- Recursive scan with SSE progress in a worker — large collections do not block
  the UI. AppleDouble (`._`) metadata is skipped.
- Background-safe media resolution: track ids stay valid across scans and
  multiple clients.

### Sinks (destinations)

- Choose destinations anywhere on the mounted roots via a tree picker. Enter a
  name in the inline field to create a real subfolder inside the selected one —
  no second dialog.
- Live **track count** per destination, updated immediately after every move.
- Expand a destination to list its tracks; the expanded state is remembered.
- **Drag & drop** a track row onto a destination card = a real move. Multiple
  destinations mean multiple drop targets.
- Per-item `↩` (back to origin) and `✕` (remove into the Trash) on every destination
  item. Files that were already in the folder are never given an undo button.

### Speed

- Overview table is virtualised, with **resizable columns**, a copyable source
  path in its header, and horizontal scrollbars only when needed.
- Full-height flex/grid layout: source tree, track list and expanded destination
  lists consume all available space.
- Colour-coded status: `Nicht gehört` / `Gehört` / `Gehört · positiv` / `Papierkorb`.
  A track previewed in a destination keeps its _Heard_ status after `↩`.
- Multi-select, context menus (right-click, long touch or `⋯`), and
  "In gewählten Zielordner verschieben".
- `+` on a row: no destination → keep, one → move immediately, several → a
  small chooser asks which one.
- Everything is logged as an event, and the workspace (source, destinations,
  expanded nodes) is persisted in `localStorage`.

### Hotkeys

| Keys                        | Action                                               |
| --------------------------- | ---------------------------------------------------- |
| `↑` / `↓`                   | Move through the track list (wrap-around)            |
| `Shift` + `↑` / `↓`         | Move focus in the source tree                        |
| `Enter`                     | Activate the focused source                          |
| `Space`                     | Play / pause                                         |
| `Delete` / `Backspace`      | Move the selected track to the Trash                 |
| `Cmd/Ctrl` + `Z`            | Undo the last decision or move group                 |
| Swipe left / right on a row | Reject / keep (touch works on iPad)                  |
| `↳ N hierher`               | Move the whole selection into the active destination |

---

## Cross-platform by design

|            |                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Host**   | macOS, Linux or Windows running Bun (Node-compatible `node:http` server). The OS mounts the drive or SMB share — the app just reads it. |
| **Client** | Any modern browser on the same network: iPad Safari, Chrome, Firefox, Edge. The same-origin API serves both the UI and the files.       |
| **Files**  | Real `readdir`, `W_OK` checks, `mkdir` and `rename`. No database, no cloud, no vendor lock-in.                                          |

The iPad is only a remote control: the heavy filesystem work stays on the host
where the disks are. That is what makes a 20,000-folder collection usable.

---

## Quick start

```bash
npm install

# development — two processes
npm run dev:api     # host API on 0.0.0.0:8787
npm run dev        # Vite on 0.0.0.0:5181 with /api proxy (HMR)

# production — one process, built UI + API
npm run build
npm start          # http://<host-lan-ip>:8787
```

The host API can also run directly: `bun server/index.ts`.

Optional demo library (24 small generated audio files in 9 genre folders):

```bash
python3 scripts/generate-fixtures.py
python3 scripts/real_fs_probe.py
```

| Command             | What it does                                 |
| ------------------- | -------------------------------------------- |
| `npm run verify`    | Biome + typecheck + tests + production build |
| `npm test`          | Vitest suite                                 |
| `npm run typecheck` | `tsc --noEmit` + `svelte-check`              |
| `npm run lint:fix`  | Biome autofix                                |

**Ports:** `5181` is the Vite dev server (HMR), `8787` is the production server
serving `dist/` plus `/api`. Source edits on `8787` require a rebuild —
`npm run verify` includes one.

---

## Architecture

| Path                    | Responsibility                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `server/index.ts`       | Same-origin HTTP API and static `dist/`                                                     |
| `server/trash.ts`       | macOS Trash CLI wrapper, exact destination paths and path validation                        |
| `server/mounts.ts`      | Volume/share enumeration, lazy browse, path confinement                                     |
| `server/walk.ts`        | Recursive real-folder walker, inode ids, WAV duration                                       |
| `server/move.ts`        | OS Trash / BIN fallback / folder moves and undo                                             |
| `server/move-log.ts`    | Per-file origin history for destination-level undo                                          |
| `server/folder-info.ts` | Track count and listing for a destination                                                   |
| `server/scans.ts`       | Background scans with SSE progress                                                          |
| `src/lib/provider.ts`   | HTTP `SourceProvider` implementation                                                        |
| `src/lib/`              | Pure domain logic: decisions, tree, organize, navigation, columns, preview, workspace state |
| `src/lib/components/`   | Svelte 5 runes components (tree, table, player, dialogs)                                    |
| `src/App.svelte`        | Application state, event log, workspace persistence                                         |

Domain logic is pure functions in `src/lib/`; components render payloads.
Identifiers and tuning values are enums/consts, with one source of truth
shared between server and client.

---

## Safety

- Every path is confined to the selectable, mounted roots before any read,
  reveal, move or delete check.
- Write permission (`W_OK`) is verified before every mutation; read-only
  volumes fail with an explicit error.
- On macOS 15+ rejection moves a file straight into the OS Trash via
  `/usr/bin/trash`. The exact destination is stored in the receipt, so Undo
  puts the file back at its original path. There is no `unlink`.
- Only when the OS Trash is genuinely unavailable does Traxer create a marked
  `BIN` folder (`.traxer-bin` marker) in the source root, so rejected files
  stay findable; a foreign folder is never reused.
- Moved files disappear from the overview and can be restored to their exact
  original path; the server returns a fresh snapshot after every mutation.
- No credentials, tokens or `.env` files are part of the repository.

---

## Verification

`npm run verify` on the current tree:

| Gate             | Result                                                 |
| ---------------- | ------------------------------------------------------ |
| Biome            | 573 files, 0 errors / 0 warnings                       |
| Typecheck        | `tsc --noEmit` + `svelte-check`, 0 errors / 0 warnings |
| Tests            | 32 test files / 124 tests (real temporary filesystems) |
| Production build | 185.43 kB JS (gzip 61.36 kB)                           |
| TDD replay       | 29 modules, 29 RED / 29 GREEN                          |
| Requirements     | 73 user requirements + 6 non-functional                |

Evidence: `verification/tdd-transcript.txt`, `verification/p1-evidence.md`,
`scripts/verify-launch.sh`, `STRATEGY.md`. Run `npm run verify` locally to reproduce the gate output. Live browser passes at 1648×900
exercised sources, waveform, hotkeys, swipes, drag & drop, multi-move,
destination preview, per-item undo, column resize and persistence with
0 JavaScript errors.

---

## Known limits

- Verified in a desktop browser on the host; no physical iPad deployment or
  hardware test was performed.
- The host must be running and reachable over LAN; the OS provides the mount.
- Decoding happens in the browser (wavesurfer `WebAudio` / `decodeAudioData`),
  not on the host; `/api/media` only streams the file. Files above `MaxDecodeBytes`
  (2 GiB - 1 byte, Chromium's `ArrayBuffer` ceiling) are listed but not decoded,
  with an explicit error naming the limit. The whole file is held in the tab as
  Float32 PCM, so a track needs roughly 4x its file size in RAM at the peak:
  very large WAVs stay slow on memory-constrained clients such as iPad Safari.
- Durations for non-WAV files use `ffprobe` when available on the host;
  otherwise the duration cell stays empty rather than showing a guess.
- Decisions and autoplay are in-memory; the workspace (source, destinations,
  expanded nodes) is persisted.

---

## License

MIT — see [LICENSE](LICENSE).

## Releases & installation

Every push to `main` runs `.github/workflows/release.yml`: `npm run verify`, then
the next **SemVer** tag is derived from `v*` tags and conventional commits
(`feat:` → minor, `fix:`/`chore:` → patch, `BREAKING CHANGE` → major), a grouped
**changelog** is generated and a GitHub Release is published with downloadable
archives:

| Archive                                  | For                                        |
| ---------------------------------------- | ------------------------------------------ |
| `traxer-<version>-macos.zip`             | macOS — double-click `start-mac.command`   |
| `traxer-<version>-windows.zip`           | Windows — double-click `start-windows.bat` |
| `traxer-<version>-linux.tar.gz` / `.zip` | Linux — run `start-linux.sh`               |
| `traxer-<version>-all.zip`               | Any platform — all launchers included      |

These are **portable bundles**: no system-wide installer, no signing, no admin
rights. They contain the built `dist/`, the TypeScript host server and a launcher
that starts it on port 8787 and opens the browser. **Bun 1.3+** (macOS, Linux,
Windows) is the only runtime requirement. Generated locally with
`python3 scripts/package_release.py <version>`.

### iPad / mobile

Traxer ships a PWA manifest and icons (`public/`). On the iPad, open Safari on
the same network as the host, go to `http://<host-lan-ip>:8787` and use
**Share → Add to Home Screen** — it then launches as a standalone app. The host
must keep running; the iPad is a remote control, so the music never leaves the
host machine.

`open -R` is used for "Reveal in Finder" on macOS, `explorer /select,` on Windows
and `xdg-open` on Linux (`revealInvocation()`).

### macOS app: `/Applications` and the Dock

`traxer-<version>-mac-app.zip` contains **`Traxer.app`**: drag it into
`/Applications`, start it from Launchpad/Spotlight, and it runs with its own
**Dock icon** (right-click → _Keep in Dock_ to pin it). It is a standard
`.app` bundle (`Contents/Info.plist`, executable launcher in `Contents/MacOS`,
generated `traxer.icns`) — no Electron, no admin rights, no system-wide
installer. It needs Bun 1.3+ and opens the browser automatically.

Because the bundle is not signed with a paid Developer ID, a downloaded copy
needs a one-time **right-click → Open** (or
`xattr -dr com.apple.quarantine /Applications/Traxer.app`).

## Clone, build & `make install`

```bash
git clone https://github.com/TimSusa/traxer.git
cd traxer
make verify          # optional: Biome + typecheck + tests + build
make install         # builds Traxer.app and installs it into /Applications
make install DOCK=1 # also pins a Dock icon
make uninstall      # removes /Applications/Traxer.app
```

`make install` is macOS-only (it builds a `.app`); on Linux and Windows use the
portable bundles from the release. **Bun 1.3+** is required. Useful overrides:

| Command                                  | Effect                                                          |
| ---------------------------------------- | --------------------------------------------------------------- |
| `make -n install`                        | Dry run — print every step without executing                    |
| `make install PREFIX=$HOME/Applications` | Install into your personal Applications folder                  |
| `make app`                               | Only build `release-artifacts/Traxer.app`                       |
| `make dock`                              | Add/refresh the Dock icon (idempotent; backs up the Dock plist) |
| `make run`                               | Start the host API directly in development mode                 |
| `make clean`                             | Remove `dist/` and `release-artifacts/`                         |

`make install` removes the download quarantine, makes the launcher executable,
validates the `Info.plist` and derives the app version from the latest `v*` tag
(falling back to `package.json`). The Dock target never adds a duplicate entry.

## Favoriten für Datenquellen

- Klick auf den **Stern** im Datenquellen-Baum (touch-freundlich für das iPad) oder
  **Rechtsklick → „Als Favorit hinzufügen" / „Favorit entfernen"**. Der Stern und der
  Kontextmenü-Eintrag toggeln denselben Zustand; ein eigener `✕` im Favoriten-Panel
  entfernt ebenfalls.
- Favoriten werden zusammen mit dem Workspace in `localStorage` persistiert und beim
  nächsten Laden wiederhergestellt.
- Das **Favoriten-Panel** in der Sidebar zeigt pro Ordner, ob er noch **verfügbar** ist.
  `POST /api/favorite-status` prüft alle Pfade in einem Rutsch gegen die erlaubten
  Mount-Roots; ist z.B. die USB-Platte abgezogen, wird der Eintrag rot
  („nicht verfügbar") und lässt sich nicht mehr auswählen.
- Geprüft wird beim App-Start, nach jedem Quellen-Refresh und über den `↻`-Button im
  Panel — kein dauerhaftes Hintergrund-Polling.

## Sprache & Bedienung

- **`DE ⇄ EN`** in der Kopfzeile schaltet zwischen Deutsch und Englisch um; die Wahl
  wird im Workspace persistiert und beim nächsten Laden wiederhergestellt. Alle
  UI-Texte und Tooltips liegen zentral in `src/lib/i18n.ts` (eine Quelle der
  Wahrheit) und werden über einen Svelte-Context an die Komponenten gegeben.
- Der **Sidebar-Umschalter** sitzt als unauffälliges `☰` im
  „Datenquellen"-Header (nicht mehr rechts oben). Bei geschlossener Sidebar
  erscheint ein gleicher Button an der linken Kante zum Wiederöffnen.
- Alle Bedienelemente haben **Tooltips**, die mit der Sprache wechseln.

## Lebenszyklus: Start, Dock-Klick, Stop

`Traxer.app` ist ein **kurzlebiger Starter**: jeder Klick auf das Dock-Icon oder im
Finder öffnet die UI im Browser erneut, ohne einen zweiten Server zu erzeugen. Der
Host-Server läuft als macOS **LaunchAgent** (`~/Library/LaunchAgents/com.timsusa.traxer.plist`,
vom Launcher beim ersten Start selbst angelegt). Er gehört damit `launchd`, nicht der
`.app` — sonst beendet LaunchServices ihn beim nächsten App-Start (SIGTERM).

| Kommando                                          | Wirkung                                                                         |
| ------------------------------------------------- | ------------------------------------------------------------------------------- |
| Dock-Klick / `open -a Traxer.app`                 | Server bei Bedarf starten, Browser nach vorn holen                              |
| `make stop`                                       | Server sauber per SIGTERM beenden (graceful `server.close()`), danach Port frei |
| `make uninstall`                                  | `stop` + App entfernen                                                          |
| `~/Library/Application Support/Traxer/traxer.log` | Server-Log (Start/Shutdown/Fehler)                                              |

`server/index.ts` behandelt `SIGTERM`, `SIGINT` und `SIGHUP` mit `server.close()` und
`closeAllConnections()` (SSE-Clients halten sonst Verbindungen offen). Der Launcher
meldet Startfehler oder einen belegten Port per Dialog statt still zu sterben.

## Persistierter Workspace (überlebt Neuinstallation)

Quelle, Zielordner, Favoriten, aufgeklappte Bäume und Sprache liegen **auf dem Host**
in `~/Library/Application Support/Traxer/workspace.json` — nicht nur im Browser.
Beim Start lädt die App `GET /api/workspace`, bei jeder Änderung schreibt sie
`POST /api/workspace` (normalisiert durch `parseWorkspace()`). `localStorage` bleibt
Offline-Fallback. `make uninstall` löscht diese Benutzerdaten nicht.
Laufende Scan-Worker werden beim Stop via `cancelAllScans()` beendet.

## Beenden im Dock

Die App bleibt als Prozess aktiv, damit macOS im Rechtsklick-Menü des Dock-Icons
**„Beenden"** anbietet. Ein Quit sendet `SIGTERM` an den Launcher; dessen Handler
führt `scripts/stop.sh` aus (Host-Server inkl. Scan-Worker, verwaiste Prozesse,
Port 8787 frei) und beendet dann die App selbst. Der Host-Workspace in
`~/Library/Application Support/Traxer/workspace.json` bleibt erhalten — der
nächste Klick auf das Dock-Icon ist ein echter Kaltstart mit Quelle, Zielen,
Favoriten und Sprache. Der Launcher bringt dabei den bereits offenen Traxer-Tab
nach vorn und lädt ihn neu (Chrome, Safari best-effort per AppleEvents), statt
bei jedem Start einen weiteren Tab zu öffnen; nur wenn noch kein Tab existiert,
wird `open` auf die App-URL ausgeführt. `scripts/verify-launch.sh` prüft drei
aufeinanderfolgende Starts (Force Quit, Dock Quit, Kaltstart) auf genau einen Tab
und einen wiederhergestellten Workspace.

`make stop` beendet nur den Host-Server (Entwickler-Kommando); für den kompletten
Quit der App ist „Beenden" im Dock der definierte Weg. `install.sh` beendet einen
laufenden Launcher vor dem Ersetzen des Bundles, damit keine Alt-Instanz
überlebt.

## Vollständige Pfadanzeige

Der aktuelle Quellpfad im Kopf der Übersichtsliste nutzt per Flexbox den
**gesamten freien Platz** zwischen dem Titel „Übersicht" und dem Track-Zähler:
`.path-copy` ist `display: flex; flex: 1 1 auto`, Titel und Zähler bleiben
`flex: 0 0 auto`. Dadurch wird der Pfad nicht mehr künstlich auf 60 % der
Kopfzeile begrenzt oder mit `…` abgeschnitten; der volle Pfad steht zusätzlich
als Tooltip (`title`) bereit und bleibt wie bisher markier/kopierbar.

## Flüssiges Layout (Desktop, iPad, Mobile)

Die Haupt-Layout-Container nutzen **ausschliesslich proportionale Grössen**:
`.workspace` ist `grid-template-columns: minmax(0, 1fr) minmax(0, 4fr)` (Sidebar ~20 %),
`.content-top` `minmax(0, 2.2fr) minmax(0, 0.8fr)`, die App-Höhe `100dvh`.
Responsive Overrides stehen am Ende des Stylesheets und schalten bei 1100 px
auf engere Proportionen, bei 780 px auf eine Spalte mit eigener Pfadzeile,
kleiner Sidebar und sichtbarem Player um. Feste Pixel bleiben nur dort, wo sie
hingehören: Icon-/Touch-Target-Grössen und die bewusst per Drag ziehbaren
Tabellenspalten (mit horizontalem Scroll auf schmalen Displays).

Verifiziert bei 1648×900, 768×1024 und 390×844: kein horizontaler Overflow,
Player auf allen drei Grössen sichtbar, Pfad auf Desktop/iPad vollständig.
