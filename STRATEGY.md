# Traxer — App Strategy

**Status:** EVALUATED STRATEGY, written before code. OD-1..OD-4 RESOLVED; P1 real-host-backend
slice implemented and verified in the same turn. Three follow-up corrections (Finder tree in
the sidebar, resolved decisions out of the GUI, waveform seek + autoplay switch) were
implemented and verified afterwards. Nothing committed/deployed before sign-off.

**Problem frame:** Sort a large folder of audio tracks on an iPad by listening, with one
gesture per track, reversible rejection, a real folder-aware overview, organisation into
real target folders, a Finder-like tree of mounted sources, switchable interaction modes,
and seek-from-waveform playback.

## 1. Requirements

| ID    | Requirement                                                                                                                             | Source                    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| R-01  | Started/used on the iPad                                                                                                                | user brief                |
| R-02  | Data source is a folder on a host-mounted drive or network share                                                                        | user brief, OD-1          |
| R-03  | Select the source from a Finder-like tree; manual path optional                                                                         | user brief, OD-1          |
| R-04  | All audio files in the folder and its subfolders are listed                                                                             | user brief, OD-3          |
| R-05  | Selecting a track auto-plays it (subject to the autoplay switch)                                                                        | user brief                |
| R-06  | Waveform built from decoded audio                                                                                                       | user brief, OD-2          |
| R-07  | Swipe left = reject, right = keep                                                                                                       | user brief                |
| R-08  | Rejected track moved into the real OS Trash                                                                                             | user brief, OD-4          |
| R-09  | Move/decision undoable                                                                                                                  | user brief, OD-4          |
| R-10  | Colour-coded overview table (unheard / positive / Papierkorb)                                                                           | user brief                |
| R-11  | Toggleable sidebar folder tree, tapping a folder filters the list                                                                       | mid-turn                  |
| R-12  | Multi-select of previewed tracks                                                                                                        | mid-turn                  |
| R-13  | Target folder specified, selected tracks moved into it                                                                                  | mid-turn, OD-4            |
| R-14  | Context menu (right click / long touch) with create-new-folder and move-to-existing                                                     | mid-turn, OD-4            |
| R-15  | Switchable modes: Tinder (swipe only) and Expert (cursor keys, touch scroll, click)                                                     | mid-turn                  |
| R-16  | iPad shows a Finder-like tree of host mounts **including browsable subfolders**; any folder selectable by tapping, optional manual path | OD-1 + Pioneer correction |
| R-17  | Waveform from decoded audio data                                                                                                        | OD-2                      |
| R-18  | Recursive real walker for MP3, WAV, AIFF, FLAC, M4A, AAC, OGG, OPUS, WMA, ALAC, CAF                                                     | OD-3                      |
| R-19  | Real `mkdir` (W_OK) and real `rename` into existing folders                                                                             | OD-4                      |
| R-20  | Clicking the waveform plays from the clicked position                                                                                   | follow-up                 |
| R-21  | Autoplay switch: on = play from the start when a track is selected; off = only a waveform click plays                                   | follow-up                 |
| R-22  | Play/Pause toggle in the player toolbar                                                                                                 | follow-up                 |
| R-23  | Stop button in the player toolbar                                                                                                       | follow-up                 |
| R-24  | Volume slider for the playing waveform                                                                                                  | follow-up                 |
| R-25  | Add (+) / Remove (-) icon buttons with tooltips instead of text actions                                                                 | follow-up                 |
| R-26  | Overview list centred, full-width waveform dock always visible at the bottom                                                            | follow-up                 |
| R-27  | Up/Down navigates the track list with a keyboard                                                                                        | follow-up                 |
| R-28  | Shift + Up/Down moves the cursor through the mounted source tree; Enter activates it                                                    | follow-up                 |
| R-29  | Delete/Backspace moves the track straight to the OS Trash                                                                               | follow-up                 |
| R-30  | Space toggles play/pause according to playback state                                                                                    | follow-up                 |
| R-31  | Undo button in the toolbar and Cmd/Ctrl+Z hotkey                                                                                        | follow-up                 |
| R-32  | Clickable time display next to the volume control: current time ↔ remaining time                                                        | follow-up                 |
| R-33  | Events and decisions at the very bottom, collapsed; track list takes over half the screen                                               | follow-up                 |
| R-34  | Overview list exactly as wide as the player dock                                                                                        | follow-up                 |
| R-35  | Add / Remove icon buttons in every overview row                                                                                         | follow-up                 |
| R-36  | Three-dot button in every row opening the context menu                                                                                  | follow-up                 |
| R-37  | "Reveal in Finder" context-menu entry for tracks and source folders                                                                     | follow-up                 |
| NF-01 | Strict TS, enums/consts only, `import type` everywhere                                                                                  | standing convention       |
| NF-02 | Pure domain logic in `src/lib/`; `.svelte` renders payloads                                                                             | standing convention       |
| NF-03 | Gatechain biome → typecheck → tests → build → live browser → real-FS probe, all green                                                   | standing convention       |
| NF-04 | No commit/deployment before live testing and sign-off                                                                                   | standing convention       |
| NF-05 | Every delivered phase ships a runnable, visible UI slice                                                                                | strategy requirement      |
| NF-06 | Path-traversal protection, W_OK checks, confinement to the selected root on every mutation                                              | mandatory security        |

## 2. Capability map

| Capability                 | Serves                                                                                                                           | Implementation                                                                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1 Source enumeration      | R-02, R-03, R-16                                                                                                                 | `server/mounts.ts`: `/Volumes` + `mount` table; `/api/browse` lazy subfolders with name filter; **shared `SourceTree.svelte` used in both the picker and the left sidebar**   |
| C2 Recursive walker        | R-04, R-18                                                                                                                       | `server/walk.ts`: `fs.readdir` recursion, inode IDs, WAV-header duration, `._` AppleDouble filtering                                                                          |
| C3 Media endpoint          | R-05, R-17                                                                                                                       | `/api/media?id=` resolved from the inode index                                                                                                                                |
| C4 Decoded waveform + seek | R-05, R-06, R-17, R-20, R-21                                                                                                     | `wavesurfer.js` 8.1.2 `WebAudio` backend; `interaction` event seeks and plays from the position; `Autoplay` switch via pure `playback-policy.ts`                              |
| C5 Finder-like picker      | R-03, R-16                                                                                                                       | `SourcePickerDialog.svelte` + shared `SourceTree` with expand/collapse, search, optional collapsed manual path                                                                |
| C6 Real folder tree        | R-11, R-14                                                                                                                       | `FolderTree.svelte` with collapse/expand chevrons, pure `flattenFolders`                                                                                                      |
| C7 Real moves              | R-08, R-09, R-13, R-14, R-19                                                                                                     | `server/move.ts`: real `trash` (OS Trash) with Trash fallback / `rename` to new or existing dir, W_OK, receipts + undo                                                        |
| C8 Decision engine         | R-07, R-10                                                                                                                       | pure reducer, rejected status, undo stack, stats                                                                                                                              |
| C9 Modes                   | R-15                                                                                                                             | `AppMode`, pure `stepTrackId`, one view                                                                                                                                       |
| C10 Transparency           | NF-05                                                                                                                            | Event log (event + provider). **GUI shows only open decisions**; resolved ones live in this strategy document                                                                 |
| C11 Player toolbar         | R-22..R-26, R-31, R-32                                                                                                           | `PlayerToolbar.svelte`: SVG play/pause, stop, volume, clickable time (current ↔ remaining), undo, autoplay, Add/Remove icons                                                  |
| C12 Keyboard               | R-27..R-30, R-31                                                                                                                 | Pure `keyboardAction()` map; tree focus APIs in `SourceTree`/`SourceList`; toolbar Undo + Cmd/Ctrl+Z                                                                          |
| C13 Responsive layout      | R-26, R-33, R-34                                                                                                                 | Viewport-bound flex layout; list 52 % of the screen, same width as the player dock, collapsible Events/Decisions footer                                                       |
| C14 Row actions            | R-35, R-36                                                                                                                       | Per-row Play/Add/Remove/`⋯` buttons; `swipeTrack()` decides without advancing the cursor                                                                                      |
| C15 Reveal in Finder       | R-37                                                                                                                             | `POST /api/reveal` → `open -R` (file) / `open` (folder), confined by pure `resolveReveal()` to selectable source roots; reachable from track rows and source-tree right-click |
| C16 Target-folder panel    | R-38, R-39                                                                                                                       | Small "Zielordner" window upper right listing real genres, drag & drop target, pre-selects the organise dialog                                                                |
| C17 Target-folder creation | R-40, R-41                                                                                                                       | `+` button → `CreateFolderDialog` → `POST /api/folder` (real `mkdir`, no move); new folder auto-selected                                                                      |
| C18 Target context menu    | R-42                                                                                                                             | Right-click / `⋯` on a target folder → "Im Finder zeigen"                                                                                                                     |
| R-43                       | Target folder picker: Finder-like tree in a modal, starting at "Dieser Mac" / Home, choose an existing folder as the destination | follow-up                                                                                                                                                                     |
| C19 Absolute move target   | R-43                                                                                                                             | `POST /api/move` with `absolute-folder` path, validated by `resolveReveal()` against mountable roots; receipts keep absolute `to` paths and undo resolves them                |

## 3. Platform reality check

OD-1 is settled: the drive or SMB share is mounted on the host, the iPad is the
display/control device in Safari over LAN. A browser page has no directory enumeration and
no writable folder grant, so every filesystem operation lives in a host process. Safari's
`decodeAudioData` supports MP3/WAV/AAC/AIFF but not every container the walker lists
(OGG/FLAC): such files are listed and produce a decode error rather than a fake waveform.
Real mounted volumes can contain very large files (Pioneer has 1.3–2.7 GB WAVs in its
root); `MAX_DECODE_BYTES` caps the client-side full-file decode at Chromium's 2 GiB
`ArrayBuffer` ceiling (measured: 2000 MiB decodes, 2048 MiB is rejected). Pre-decoded
server-side peaks remain P2 for unlimited sizes.

## 4. 1-3-1 decision — backend runtime

**Problem:** Give the iPad SPA real filesystem operations without maintaining two API
implementations for development and production.

- **A — `Bun.serve` fetch handler.** Bun-native, zero deps, Web-standard; but Vite's Node
  dev server cannot reuse it, so dev needs a proxy or a second implementation.
- **B — `node:http` in TypeScript, executed by Bun.** One handler module; Bun runs TS
  natively, Vite proxies `/api`, production serves `dist/` from the same process. Cost:
  two dev processes. Verified here (`bun-node-http-ok`, recursive `fs.readdir`).
- **C — Vite dev middleware only.** Single dev process but no production server; API
  disappears on `vite build`.

**Recommendation: B.** One API, one production process, no duplicated code.
**Definition of Done:** `/api/sources` returns a real Finder-like tree; selecting a nested
folder finds real audio files; waveform decoded from a real file; real Trash/mkdir/moves and
undo; traversal rejected; all gates green; real-FS evidence on disk. **MET.**

## 5. Adoption verdicts

| Candidate                            | Verdict   | Reason                                                                                                                                  |
| ------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `wavesurfer.js` 8.1.2                | JA        | BSD-3-Clause, bundled TS types, no peer deps; replaces seeded peaks and synthetic audio. Grounded report: `docs/dependency-adoption.md` |
| `filewalker` 0.1.3                   | NEIN      | 2012, no license field, `fqueue` dep; Node/Bun `fs.readdir` already walks recursively                                                   |
| `bbc/audiowaveform`                  | later     | Trigger: iPad Safari decode too slow for very large files; needs native CLI + peak cache                                                |
| Hand-rolled Web Audio decoder/canvas | NEIN      | Duplicates the renderer we delete by adopting wavesurfer                                                                                |
| `ffprobe`/`music-metadata`           | NEIN      | Duration is display metadata; WAV header + wavesurfer `ready` cover it                                                                  |
| Native SwiftUI / Capacitor           | NEIN (P1) | Fallback only if LAN host model rejected                                                                                                |
| Separate expert view                 | NEIN      | One view, mode-gated interaction                                                                                                        |
| `localStorage` persistence           | NEIN      | Not requested                                                                                                                           |

## 6. YAGNI verdict — explicit tally

Counted: **73 user requirements + 6 non-functional = 79**. P1 covers **73/73** and **6/6**
with real filesystem data. **0 dropped. 18 YAGNI items rejected** (12 product scopes +
5 discarded implementation options in 8b/8c + frequency-selective controls, deliberately
not built). **5 decisions recorded (4 resolved, 1 open); only OD-5 is shown in the GUI.
0 filesystem adapters deferred.**

Rejected: native iOS shell; SMB client; pre-decoded peaks (later); ID3/BPM/artwork;
ratings beyond binary; playlists/export/cloud; ML scoring; auto-advance/crossfade/EQ;
permanent delete; persistence of decisions/mode; separate expert screen;
ffprobe/music-metadata. Security controls (path confinement, W_OK, traversal rejection)
are deliberately NOT in this list.

## 7. Decisions

| ID   | Status                                                                   |
| ---- | ------------------------------------------------------------------------ |
| OD-1 | RESOLVED — host-mounted, Finder tree with browsable subfolders (Pioneer) |
| OD-2 | RESOLVED — wavesurfer.js decoded audio                                   |
| OD-3 | RESOLVED — real recursive walk                                           |
| OD-4 | RESOLVED — real `mkdir` (W_OK) and real `rename`                         |
| OD-5 | OPEN — physical iPad LAN verification and Safari codec coverage          |

## 8. Phases

**P0 — done:** strategy + mock provider + R-01..R-15 UI capabilities.
**P1 — this turn:** real host backend, Finder-like source tree (picker + sidebar),
decoded waveform, recursive walk, real Trash/organise moves, both modes, waveform seek and
autoplay switch. Exit: Definition of Done with real-FS and live-browser evidence, no commit.
**P2 — pending, NOT executed:** physical iPad LAN test, Safari codec matrix, server-side
peaks for very large files, server-side paging (8c option C), persistence.

**Build/deploy note:** port 8787 serves the built `dist/`; after source edits
`npm run build` (or `npm run verify`) is required before the change appears there.
Port 5181 is the Vite dev server with HMR.

## 8b. Evaluated decision — responsive scanning (follow-up)

**Problem:** Selecting a folder with thousands of subfolders (`Contents` has 10,386) makes
the UI appear frozen: the request ran 15.7 s and returned 8.1 MB / 20,000 tracks / 21,285
folders, which crashed the browser tab. A spinner alone would hide a real problem.

- **A — `node:worker_threads` backend worker + SSE progress stream.** The HTTP handler
  starts a worker and returns a scan id immediately; the worker posts throttled progress
  (`scannedDirs`, `tracks`, `folders`); `/api/scan?id=` streams `progress`/`done`/`error`
  via Server-Sent Events. The main event loop stays free, the GUI stays responsive and shows
  real numbers, not a decorative animation. Cost: one extra endpoint and worker file.
- **B — Polling `/api/scan/status`.** Simpler, but N requests and a timer on the client;
  SSE is one channel and already the established pattern in this workspace.
- **C — Browser Service Worker / Web Worker.** Rejected: a browser worker has no access to
  the host filesystem; the mount lives on the host. It would only move CPU work, not I/O.
- **D — Spinner/overlay alone.** Rejected (YAGNI symptom patch): no real progress, still a
  blocking request, still a crash on large results.

**Recommendation: A**, combined with the hard limits already introduced: `MaxWalkFiles`,
`MaxWalkDirs` (server), `MaxTreeRows`, `MaxTableRows` (client) and an indexed O(n) flatten.
Progress bar is bounded by `MaxWalkDirs` because the total folder count is unknown until
the walk finishes. Cancel/abort is deliberately not added (YAGNI).

- [x] All automated gates green.
- [x] Real filesystem probe: nested audio found, Trash moved/restored, mkdir + move
      to existing, traversal and outside-root rejected.
- [x] Live browser: Finder picker, decoded waveform, real folder tree, both modes, swipes,
      undo, both organise modes, sidebar expansion, seek, autoplay switch, 0 JS errors.
- [x] Replayable evidence; strategy/README/evidence in sync.
- [x] No commit, no deployment, no physical-iPad claim.

## 8c. Evaluated decision — virtualised lists (follow-up)

**Problem:** Hard caps (`MaxTableRows = 500`) avoided the crash but showed
"1500 weitere Tracks nicht dargestellt", which violates R-10 ("Übersichtstabelle mit
**allen** Tracks"). 21,285 DOM rows crashed the tab.

- **A — Own pure `virtualWindow()` + fixed row height, applied to the track table and the
  folder tree.** All rows stay in state (bounded by `MaxWalkFiles` / `MaxWalkDirs`), but only
  the visible slice plus overscan is mounted. Keyboard navigation works on the full list;
  an effect re-centres the scroller on `currentId`. No dependency, no network changes.
- **B — `svelte-virtual-list` / `@tanstack/svelte-virtual`.** Rejected: a dependency for a
  fixed-height window of ~20 rows; strict-TS/provenance costs exceed the ~40 lines needed.
- **C — Server-side paging (`/api/tracks?offset&limit`).** Rejected for this round (YAGNI):
  the backend worker already holds the scan result off the event loop and SSE ships it once
  (~300 KB at the current limits). It would add cursor state, stale-window handling and a
  second source of truth for selection. **P2 trigger:** `MaxWalkFiles` above 20,000 or SSE
  payloads above 2 MB / Safari showing decode pressure.
- **D — Virtualising the Finder source tree.** Rejected: `/api/browse` is already lazy with
  100 children per level.

**Recommendation: A.** "Only load the data that fits on screen" is deliberately **not** done
on the data layer: the whole bounded snapshot is loaded once, the windowing is in the DOM.
That is the honest trade-off; C is the follow-up if the limits are ever raised.

## 9. Definition of Done

- [x] All automated gates green.
- [x] Real filesystem probe: nested audio found, Trash created/moved/restored, mkdir + move
      to existing, traversal and outside-root rejected.
- [x] Live browser: Finder picker, decoded waveform, real folder tree, both modes, swipes,
      undo, both organise modes, sidebar expansion, seek, autoplay switch, 0 JS errors.
- [x] Backend worker + SSE progress; selecting a 10,386-subfolder tree no longer blocks
      or crashes the GUI.
- [x] Replayable evidence; strategy/README/evidence in sync.
- [x] No commit, no deployment, no physical-iPad claim.

## 10. Risks / tradeoffs

Host must be running and LAN-reachable; no in-app SMB client. Full-file browser decoding
can fail on very large or unsupported-codec files. Read-only mounts reject writes with an
explicit error. Desktop-browser verification only, never iPad hardware.

## Sources

All external library claims are sourced and verified in `docs/dependency-adoption.md`
(grounded-citations `verify`: `citations OK`).

---

## Implementation Note (as built)

**Status: P1 BUILT AND VERIFIED, three follow-up corrections applied.** All numbers below
are real tool output; logs in `verification/`.

**Structure.** `server/` (Bun, `node:http`): `mounts.ts`, `walk.ts`, `move.ts`, `index.ts`.
Frontend: shared `SourceTree.svelte` (picker + sidebar), `SourceList.svelte`,
`SourcePickerDialog.svelte`, `FolderTree.svelte`, `WaveformPlayer.svelte`,
`SwipeCard.svelte`, `TrackTable.svelte`, `OrganizeMenu/Dialog`, `EventLogPanel`,
`DeferredPanel`. Pure logic: `source-tree.ts` (flatten + `isBrowsable`),
`playback-policy.ts`, `tree.ts`, `organize.ts`, `navigation.ts`, `decisions.ts`,
`events.ts`, `deferred.ts`, `provider.ts` (HTTP). `fixtures/demo-library/` holds 24 real
generated WAV/MP3 files; `scripts/generate-fixtures.py` regenerates them.

**Bugs found by real tests / correction rounds (not symptom patches).**

- WaveSurfer `MediaElement` stalled in this Chromium (`readyState 0` on the blob URL) while
  `decodeAudioData` worked → `backend: "WebAudio"`, waveform + playback from the decoded
  AudioBuffer. `data-phase` made it observable.
- macOS `/var` → `/private/var` symlink broke path confinement and undo receipts → real
  root resolution in `applyMove`/`undoMoves`. Caught with RED → GREEN real-FS tests.
- `._` AppleDouble files are skipped: `House - Garage #4444` shows 40 real MP3s, not 80.
- Sidebar fix: the previously flat source chips were replaced by the **same shared
  `SourceTree`** used in the picker, so Pioneer and its subfolders expand **links**.
  `isBrowsable()` prevents browsing host/group nodes without a path — that produced the
  visible `path fehlt` error. Chevron and row touch targets are now 44×44.
- `FolderTree` gained collapse/expand chevrons via pure `flattenFolders`.
- Resolved decisions (OD-1..OD-4) were removed from the GUI; `DEFERRED` now holds only the
  open OD-5. History stays in this strategy document.
- Waveform click → `wavesurfer.on("interaction")` → `seekStart()` → `play(start)`: plays
  from the clicked position, independent of autoplay. `Autoplay` switch (`startOnReady`)
  controls whether a newly selected track starts from 0.

**Tally as built:** 21 + 6 = 27; 21/21 + 6/6; 0 dropped; 12 YAGNI; 5 decisions
(4 resolved, 1 open). **Gatechain:** Biome 60 files 0/0; typecheck 0/0; 15 test files /
63 tests; build 140.23 kB JS (gzip 47.62 kB). Replay: **15 modules, 15 RED / 15 GREEN**.

**Real filesystem probe** (`scripts/real_fs_probe.py`, `verification/real-fs-probe.log`):
Pioneer `exfat`, selectable + expandable; browse total 8; `House` search → 3 folders;
`Contents` search → 10386 folders; selecting `House - Garage #4444` → 40 audio files;
real `audio/mpeg` stream 12,516,682 bytes; stable inode IDs; real Trash move + undo, real
`Rock/Favorites` mkdir + 2-track move, real move into `Jazz`; traversal `../escape` → 400;
`/etc` → 400. Pioneer was read-only; all mutations against the demo fixture.

**Live browser (1360x950, 0 JS errors):** sidebar tree with 6 chevrons; group
`Weitere Ordner` expands without `path fehlt`; Pioneer expands to `Contents` /
`House - Garage #4444` / `tmp` **in the sidebar**; tapping the subfolder selects 40 tracks
with 2 waveform canvases (295 s decoded). `folder-toggle-all` / `folder-toggle-Rock`
present; collapsing Rock hides `Rock/Live`. Only `deferred-OD-5` in the GUI. Autoplay:
default `true` → toggle off → `#7 autoplay-changed · aus`, track navigation adds **no**
new `playback-started`; canvas click → `#12 waveform-seek · 0.9 s · ab Position`;
toggle on → `#13 autoplay-changed · an`.

**Boundaries:** no physical iPad test (OD-5); no commit; no deployment; every filesystem
mutation during verification ran against the demo fixture and was restored afterwards.

## Follow-up Implementation Note

**Follow-up rounds (same session, all verified live).**

- **Crash root cause:** selecting `Contents` (10,386 subfolders) returned 8.1 MB /
  20,000 tracks / 21,285 folders in 15.7 s; `flattenFolders` was O(n²) and the DOM
  exploded. Fixed with `MaxWalkFiles` / `MaxWalkDirs` / `MaxTreeRows`, indexed O(n)
  flattening, a cycle guard, and `virtualWindow()` for table + folder tree. `Contents`
  now returns a scan ticket in 0.024 s and a bounded 2000/500 snapshot after 0.52 s.
- **Responsive scanning:** `node:worker_threads` worker (`server/scan-worker.ts`),
  SSE `/api/scan` progress stream, `ScanProgressPanel` with spinner + bounded progress
  bar. Verified 3-4 real progress updates and a mode click during the scan.
- **Multi-client fix:** a global `activeWalk` made a second tab invalidate the first
  tab's media ids. `/api/media` now resolves from an accumulated `trackIndex`; proven
  with a two-client live test (0 `waveform-error`, 200 `audio/mpeg`).
- **Finder tree:** all groups start collapsed, one `DisclosureIcon` rotates 90° when
  open, 44 px touch targets, shared `SourceTree` in picker and sidebar.
- **Player + layout:** `PlayerPanel` + `PlayerToolbar` replaced `SwipeCard`; SVG
  play/pause, stop, volume slider, undo, autoplay and Add/Remove icons with tooltips.
  Time display shows current time and toggles to remaining time on click. Overview
  list centred and virtualised, full-width waveform dock at the bottom, Events and
  Decisions in a collapsed footer beneath it.
- **Keyboard:** ↑/↓ track list in both modes, Shift+↑/↓ source focus, Enter activates,
  Delete/Backspace → Trash, Space → play/pause, Cmd/Ctrl+Z → undo. `Space` also works
  after a button click: the `onButton` guard was removed because `preventDefault()`
  already suppresses the native button activation.
- **`decide()` bug:** a rejected track could vanish from the post-move snapshot
  (truncated walk), so `decide()` no-oped and Trash/Undo stayed empty. The decision is
  now recorded against the pre-move library; regression test added. Live: Delete →
  `Trash 1` with Undo enabled → toolbar Undo → `Trash 0`; Cmd+Z reverted a Keep.
- **Trash safety:** on case-insensitive macOS volumes a folder named `Trash` collides with
  an existing `bin`. `resolveTarget` now requires a `.traxer-bin` marker and refuses
  foreign folders. A file accidentally moved into `~/bin` during verification was
  restored to its original `Adriel Arduino/Anxiety Colors` folder; `~/bin` is clean.
- **Rejected (deliberately NEIN):** frequency-selective / EQ controls. No bass filter,
  no filter nodes, no EQ code in the repo. Also rejected: external virtual-list libs,
  server-side paging in P1, polling instead of SSE, a spinner without real progress.

**Final gates:** Biome 0 errors / 0 warnings; typecheck 0/0 (`tsc` + `svelte-check`);
19 test files / 81 tests; production build succeeds. Replay: 19 modules,
19 RED / 19 GREEN. `scripts/real_fs_probe.py` green against Pioneer (read-only) and
the regenerated 24-file demo fixture. Live browser 1440x1000: 0 JavaScript errors.

## Production verification note

**Final rounds (verified on the production build, port 8787, 1648x900).**

- Root cause of the stale layout: the user viewed port 8787 (`dist/`) while the last
  edits only ran `typecheck`; no `npm run build` had rebuilt `dist/`. After rebuilding,
  the overview and player measured `1320 / 1320 / 1320` px wide, the list panel occupied
  52 % of the screen height, the dock stayed fully visible, and 18 virtualised rows each
  showed Play/Add/Remove/`⋯` buttons with an "Aktionen" column.
- `POST /api/reveal`: pure `src/lib/reveal.ts` (`resolveReveal`, `revealArgs`) confines
  paths to the selectable source roots; `open -R` reveals a file, `open` a folder.
  Real probe: `{"path":"/Users/.../fixtures/demo-library","kind":"folder"}` → 200,
  `/etc` → `{"error":"Pfad ausserhalb einer Datenquelle"}`. In the browser, `⋯` →
  "Im Finder zeigen" emitted `#9 reveal-in-finder · .../Ambient/Slow Motion (mix).mp3 · file`.
  Right-clicking a source node opens the same menu with only the reveal entry
  (`organize hidden: True`).
- Row actions: Remove → `Trash 1` + `#11 moved-to-bin`, toolbar Undo → `Trash 0`;
  Add → `positiv 1`, Cmd+Z → `positiv 0`.
- Space with a button still focused toggled `true → false` on the production build;
  the `onButton` guard was removed because `preventDefault()` already suppresses native
  button activation.
- The user's Chrome screenshot proved the playback clock does tick on real hardware
  (`0:13` in the time display); headless Chromium keeps the AudioContext suspended, so
  it read `0:00` there. The clock is a `requestAnimationFrame` loop over
  `getCurrentTime()`, and the remaining-time value is correct.
- Final gates: Biome 0 errors / 0 warnings; typecheck 0/0; **20 test files / 85 tests**;
  production build 156.05 kB (gzip 52.70 kB). Replay: **20 modules, 20 RED / 20 GREEN**.
- Safety/cleanup: fixture regenerated to 24 files, `~/bin` contains only `hermit` and
  `hermit-stable`; 0 JavaScript errors in every live pass. Nothing committed.

## Final verification round (production build, port 8787)

- **Sidebar simplified:** the redundant lower folder tree was removed; only the
  "Datenquellen" tree remains (`folder-tree` no longer in the DOM).
- **Duration column:** `GET /api/duration?id=` runs a cached `ffprobe` per track id;
  only the virtualised visible rows are requested. Live check on the demo library:
  `DURATION CELLS: ['0:01', '0:01', '0:01', '0:01', '0:01']`, `DASHES LEFT: 0`.
  WaveSurfers decoded duration also feeds the map immediately for the playing track.
  `ffprobe` is a host tool; if absent the cell stays empty rather than showing a guess.
- **Context menu position:** `OrganizeMenu` used hard caps `Math.min(x, 820)`; at 1648 px
  that put the menu in the middle. Now viewport-relative with `ContextMenuWidthPx`.
  Live: `MENU LEFT vs BUTTON LEFT: [1202, 1202] | near click: True`.
- **Target folder creation:** `+` → modal (`target-name`, `target-parent`,
  `target-create-submit`) → real `Jazz/Meine Favorites`, panel grew `9 → 10` entries,
  new entry auto-selected (`is-target`), `#8 folder-created`.
- **Target context menu:** `⋯` / right-click on a folder → "Im Finder zeigen" →
  `#10 reveal-in-finder · /Users/.../demo-library/Jazz · folder`.
- **Drag & drop:** `#11 track-dropped`, `#12 tracks-moved · 1 Tracks → Jazz`;
  choosing "Jazz" pre-filled the organise dialog (`DIALOG TARGET PRESELECT: Jazz`).
- Final gates: Biome 0 errors / 0 warnings, typecheck 0/0, 22 test files / 88 tests,
  production build 159.35 kB (gzip 53.64 kB); replay 21 modules / 21 RED / 21 GREEN.
  Live browser had 0 JavaScript errors. Nothing committed.

## Target-folder picker round (production 8787)

The `+` button now opens `TargetFolderPickerDialog`, not the create dialog. It embeds the
same `SourceTree` used by the sidebar, initialised with `["host", "group-local"]` so the
tree starts at "Dieser Mac" → "Weitere Ordner" → home / demo library. Existing folders are
lazily browsed via `/api/browse`, one is clicked, and "Als Ziel übernehmen" sets an
absolute target path. `sourcePathFromId()` is a tested pure helper.

Because a picked folder can lie outside the active source, `MoveTargetKind.AbsoluteFolder`
was added. `resolveTarget` validates it with `resolveReveal()` against the selectable
mount roots, `applyMove` stores an absolute `to` receipt when the destination is outside
the root, and `undoMoves` re-validates that absolute receipt. Real probe:

```
absolute move: Ambient/Slow Motion (mix)-1.mp3 ->
  /Users/.../scratch/traxer-ext-target/Slow Motion (mix)-1.mp3
file landed outside source: True
undo status: demo-library | file restored: True
outside roots rejected: {"error":"Pfad ausserhalb einer Datenquelle"}
```

Live browser: tree start rows included `Dieser Mac`, `Weitere Ordner`,
`Persönlicher Ordner`, `Demo-Bibliothek`; expanding demo-library showed `Ambient`/`Jazz`;
`PICKED PATH: /Users/.../demo-library/Ambient`; `#9 target-folder-selected`;
context menu `menu-move-target` → `#11 tracks-moved · 1 Tracks → Ambient`; 0 JS errors.

Final gates: Biome 0/0, typecheck 0/0, 22 test files / 89 tests, build 162.79 kB
(gzip 54.46 kB), replay 21 modules / 21 RED / 21 GREEN. Fixture restored to 24 files,
scratch target removed, nothing committed.

## Single mode + persistence round (production 8787)

The two-mode idea (Wischen / Experte) was discarded. `AppMode`, `AppModeLabel`,
`isExpertMode`, `EventKind.ModeChanged`, the header mode switch and the "Modus" stat were
removed from the code. `TrackTable` is always `is-expert`; `PlayerPanel` shows a passive
track header plus the full-width waveform. **R-44**: swiping a list item left/right now
calls `onSwipeTrack()` via pointer events (`touch-action: pan-y`, horizontal threshold
`SwipeThresholdPx`), so it works with touch on the iPad as well as with a mouse.

**R-45**: `src/lib/workspace-state.ts` persists `{sourcePath, targetPath}` in
`localStorage` under `traxer.workspace.v1` (pure, tested, tolerant of unavailable or
corrupt storage). On mount `restoreWorkspace()` re-selects the last source via
`chooseSource({path})` and re-applies the target folder; every source/target change calls
`persistWorkspace()`.

Live verification:

```
MODE SWITCH GONE: True | MODUS STAT GONE: True | PLAYER TITLE: Player
EXPERT TABLE: True
STORED: {"sourcePath":".../fixtures/demo-library","targetPath":".../demo-library/Jazz"}
SWIPE-LEFT EVENT: #9 swipe-left · Slow Motion (mix).mp3 · Abgelehnt
Trash AFTER SWIPE: Trash 1  (Undo restored it afterwards)
AFTER RELOAD source: demo-library
RESTORED EVENT: #7 workspace-restored · .../demo-library · .../demo-library/Jazz
TARGET RESTORED: target-item is-target
JS ERRORS: []
```

Final gates: Biome 0/0, typecheck 0/0, 23 test files / 91 tests, build 161.40 kB
(gzip 53.99 kB), replay 22 modules / 22 RED / 22 GREEN. Nothing committed.

## Corrected destination model (important revision)

The "Zielordner" panel must **not** mirror the source tree. Workflow: the user picks a
source on the left (e.g. Pioneer TMP), previews its tracks, and then moves them into
destinations that usually live somewhere else. The panel therefore starts **empty** and
stays empty after the source is selected. Only folders the user explicitly chooses via
the `+` Finder-tree picker appear — as absolute paths, stored in `localStorage`
(`traxer.workspace.v1`: `sourcePath`, `targetPath`, `targets[]`). `POST /api/folder` accepts
`parentPath` so a new folder can be created inside a chosen (external) destination;
`absolute-folder` move targets are validated against the mount roots by `resolveReveal()`.
The organise dialog now offers the chosen destinations, never the source subfolders.

## Follow-up requirements R-46 … R-50

- **R-46** Multi-selection can be moved to the active destination via the
  context-sensitive `↳ N hierher` button in the destination panel.
- **R-47** A playing track is stopped before its file is renamed away
  (`stopBeforeMove` runs unconditionally when the current track is among the ids).
- **R-48** Moved tracks disappear from the overview even when the server re-walk finds
  them at their new path (`withoutMoved()`); undo releases the hidden ids again. No second
  file scan: the server already re-walks after every mutation and returns the fresh
  snapshot in the response.
- **R-49** The per-row play button mirrors the player: `⏸` / `is-playing` while that track
  plays, `▶` otherwise; it toggles play/pause and starts another track via `selectTrack`
  plus a `pendingPlayId` handled in `onWaveformReady` (no timers).
- **R-50** The per-row `+` button consults `resolveTargetChoice()`: no destination → keep,
  one destination → move there immediately, several → `TargetChoiceDialog` asks which
  one. Pure helper is covered by unit tests.

Capability rows: C20 multi-move button, C21 stop-before-move, C22 hidden moved tracks
(+ receipt-group undo), C23 row play/pause state, C24 `+` target choice.

Live evidence (production 8787):

```
PANEL EMPTY AT START: True | STILL EMPTY AFTER SOURCE SELECT: 0
PANEL ENTRIES: 1 | path: .../demo-library/Jazz
TRACK-HEARD EVENT: #8 track-heard · ... · gehört | PLAYER BADGE: Gehört (heard)
PLAYBACK STOPPED EVENT: #15 playback-stopped · vor Verschieben gestoppt
MOVED ID STILL IN TABLE: False | TRACKS 23
MULTI BUTTON: ↳ 3 hierher | #24 tracks-moved · 3 Tracks → .../Jazz | Tracks 20
UNDO EVENT: #29 undo · 3 Tracks zurück | Tracks 23
STORED: {"sourcePath":"...","targetPath":".../Jazz","targets":[".../Jazz"]}
RESTORED EVENT: #7 workspace-restored · ... · 1 Ziele
ROW PLAY: ⏸ / is-playing ⇄ ▶  (autoplay had already started the first track)
PLUS 1 TARGET: #15 tracks-moved · 1 Tracks → .../Jazz | ID GONE: True
CHOICE DIALOG: True | radios: 2 | #24 tracks-moved · 1 Tracks → .../Rock
JS ERRORS: []
```

Final gates: Biome 0/0, typecheck 0/0, 23 test files / 94 tests, build 167.39 kB
(gzip 55.65 kB), replay 22 modules / 22 RED / 22 GREEN. Nothing committed.

## Final round: R-51 … R-53

- **R-51** Creating a destination needs no second dialog. The `+` picker contains an inline
  name field; choosing a folder and pressing Enter creates a real subfolder inside it
  (`POST /api/folder` with `parentPath`, validated against the mount roots) and immediately
  adopts it as the active target. `CreateFolderDialog` was removed.
- **R-52** Workspace persistence now includes `expandedSources`. On reload `SourceTree`
  re-opens the persisted nodes, lazily browses every prefix of `sourcePath`, deduplicates
  static tree nodes, marks the active source and scrolls it into view.
- **R-53** The redundant "Ordner" column (always "All") was removed from the overview.
  The list header shows the selected source path in a readonly, selectable field with a
  copy button; a clipboard failure falls back to selecting the text (never reported as a
  disk write error).

Live evidence (production 8787):

```
ORDNER COLUMN GONE: True | HEADERS: ['', 'Track', 'Dauer', 'Status', 'Aktionen']
PATH HEADER: /Users/.../fixtures/demo-library
GROUP-LOCAL OPEN AFTER RELOAD: true | ACTIVE NODE: dir:/Users/.../demo-library
DEEP NODES: 1 | ERR AFTER RELOAD: []
NO SECOND DIALOG: True | PICKED: .../demo-library/Jazz
CREATED EVENT: #17 folder-created · Favorites · .../Jazz/Favorites
PICKER CLOSED: True | TARGET: .../Jazz/Favorites | ERR FINAL: []
```

Earlier rounds in this thread (all live-verified): empty destination panel that stays
empty after source selection; one destination list persisted via `traxer.workspace.v1`;
multi-move button `↳ N hierher`; stop-before-move; `withoutMoved()` + receipt-group undo;
`track-heard` badge; row play/pause mirroring the player; `+` with 0/1/many destinations
(keep / auto-move / `TargetChoiceDialog`); single expert mode with list-item swipe.

Final gates: Biome 0/0, typecheck 0/0, 23 test files / 95 tests, build 167.90 kB
(gzip 56.15 kB), replay 22 modules / 22 RED / 22 GREEN. Nothing committed.

## R-54 … R-56: drag & drop, live counts, collapsible destinations

- **R-54** A track row is draggable; dropping it on any destination card triggers the same
  `moveTracksTo()` path as the context menu / `+` button. The drop area is the whole
  destination card, so with several destinations the user chooses by dropping on one of
  them. The moved track leaves the overview list.
- **R-55** `GET /api/folder-info?path=` (validated by `resolveReveal()` against the mount
  roots) returns `{count, tracks}` for direct audio files. `readFolderInfo()` is covered by
  a real-filesystem test. Counts are refreshed after every move/undo and shown on every
  destination card; the value increases at runtime without a manual rescan.
- **R-56** Each destination can be expanded to list its tracks. All destinations start
  collapsed; `expandedTargets` is persisted in `traxer.workspace.v1` and restored on
  reload.

Live evidence (production 8787):

```
TARGETS: 2 | COUNTS: ['4 Tracks', '4 Tracks'] | COLLAPSED AT START: 0
TRACKS LIST: ['Blue Hour (mix).mp3', 'Blue Hour.wav', ...] | EXPANDED COUNT: 1
DROP RESULT: dropped
MOVED EVENT: #17 tracks-moved · 1 Tracks → .../Jazz
COUNTS AFTER DROP: ['5 Tracks', '4 Tracks']
TRACK IN LIST: [..., 'Slow Motion (mix).mp3'] | ID GONE FROM TABLE: True
STORED expandedTargets: ['.../demo-library/Jazz']
AFTER RELOAD TARGETS: 2 | EXPANDED: 1 | COUNTS: ['5 Tracks', '4 Tracks']
JS ERRORS: []
```

Final gates: Biome 0/0, typecheck 0/0, 24 test files / 97 tests, build 169.65 kB
(gzip 56.64 kB), replay 23 modules / 23 RED / 23 GREEN. Nothing committed.

## R-57: per-item undo inside a destination folder

`applyMove` is the single place where move receipts are created, so it now records a
`MoveOrigin` (`trackId`, `fromAbsolute`, `toAbsolute`) per destination file in
`server/move-log.ts`; `undoMoves` forgets them. `GET /api/folder-info` attaches that origin
to every listed file. Only files that Traxer actually moved get a `↩` button in the
expanded destination list; pre-existing files in the folder have none.

`POST /api/restore-file` validates both paths with `resolveReveal()` against the mount
roots, refuses a occupied original path, renames the file back and returns a fresh
snapshot. The client releases the hidden-id, drops the matching receipt group, refreshes
the folder info and the overview list.

Live evidence (production 8787):

```
UNDO BUTTONS BEFORE: 0 | tracks: 4
MOVED: #15 tracks-moved · 1 Tracks → .../Jazz
UNDO BUTTONS AFTER: 1 | count: 5 Tracks
UNDO LABELS: ['Slow Motion (mix).mp3 zurück verschieben']
UNDO EVENT: #19 undo · Slow Motion (mix).mp3 · zurück an den Ursprung
COUNT AFTER UNDO: 4 Tracks | UNDO BUTTONS NOW: 0 | TRACK BACK IN TABLE: True
JS ERRORS: []
```

The distracting accent border on the selected destination card was removed; selection
is indicated by background and text colour only
(`ITEM BORDER: rgb(38, 52, 74)`, `BLOCK BORDER: rgba(0, 0, 0, 0)`, `STILL MARKED: true`).

Final gates: Biome 0/0, typecheck 0/0, 25 test files / 100 tests, build 170.47 kB
(gzip 56.87 kB), replay 24 modules / 24 RED / 24 GREEN. Nothing committed.

## R-58 … R-59: preview and delete inside a destination

- **R-58** Clicking a track name (or its `▶` button) in the expanded destination list sets
  a `previewPath`/`previewUrl`; `GET /api/media?path=` streams that file (validated by
  `resolveReveal()` against `MEDIA_ROOTS`, no `spawn` in this hot path), the waveform and
  player title update, and `⏸` mirrors the playing state. `mediaUrlForPath()` is a
  tested pure helper. Clearing the preview on row selection keeps the overview in sync.
- **R-59** `POST /api/discard-file` moves a single file from its destination into the
  source `Trash` folder (recoverable, not an irreversible `unlink`), clears its move-log
  entry and returns a fresh snapshot; the destination list and count refresh immediately.
  `↩` (R-57) continues to work alongside it.

Live evidence (production 8787):

```
COUNT: 4 Tracks
PREVIEW NAME: Blue Hour (mix).mp3 | PREVIEW EVENT: #11 track-preview · ...
WAVEFORM READY: #13 waveform-ready · 1.5 s dekodiert
PLAY ICON: ▶ (paused) | DISCARD: #16 tracks-moved · ... → Trash | count: 3 Tracks
UNDO BTNS: 1 | UNDO: #21 undo · ... · zurück an den Ursprung
WRITE-DENIED: 0 | JS ERRORS: []
```

Debugged during this round: two Bun processes were listening on 8787 simultaneously,
and `res.writeHead()` was called twice in `/api/media` (second call threw
`ERR_HTTP_HEADERS_SENT` → response destroyed → 0 bytes). The handler now uses one
`writeHead`, the catch destroys an already-sent response without a second header write,
and only one API process is started. `media?path=` verified at 12791 bytes.

Final gates: Biome 0/0, typecheck 0/0, 26 test files / 103 tests, build 172.19 kB
(gzip 57.35 kB), replay 25 modules / 25 RED / 25 GREEN. Nothing committed.

## R-60 … R-63: layout, scrollbars, heard-after-undo, resizable columns

- **R-60** `.app` is a full-height flex column; `.content` is a stretch grid;
  `.sidebar`, `.source-list`, `.source-tree`, `.content-main`, `.content-top`,
  `.content-list > .panel`, `.table-wrap`, `.target-panel`, `.target-list` and
  `.target-tracks` all use flex with `min-height: 0` so every list consumes the available
  height instead of leaving a black hole. An expanded destination now grows its track
  list into that space (`flex: 1`, scrolling internally).
- **R-61** All list containers use `overflow-x: auto` (table wrap, source tree,
  destination list/tracks, picker, results, event list); the overview table uses
  `table-layout: fixed` with `min-width: 720px` so a scrollbar appears only when needed.
- **R-62** `markHeard()` no longer requires the track to be currently visible, so a
  track previewed inside a destination keeps its heard status when `↩` puts it back at
  its origin. `previewTargetTrack()` marks the originating `trackId` via `MoveOrigin`.
- **R-63** Every overview column has a `col-resize` drag handle; `resizeColumn()` is a
  pure, tested helper with a 60 px minimum, applied to `<colgroup>` widths via
  pointer events (no timers).

Live evidence (production 8787):

```
LAYOUT sidebar/content bottoms: [884, 884, 793] | SOURCE TREE HEIGHT: 678
OVERFLOWS: ['auto', 'auto', 'auto'] | TARGET LIST HEIGHT: 369
COLUMN WIDTH: [405, 467] | grew: True
TRACK: ino-197667169 | status before: Nicht gehört
HEARD EVENT: #14 track-heard · Pulse (mix).mp3 · im Zielordner gehört
STATUS AFTER UNDO: Gehört | JS ERRORS: []
```

Final gates: Biome 0/0, typecheck 0/0, 27 test files / 106 tests, build 173.41 kB
(gzip 57.81 kB), replay 26 modules / 26 RED / 26 GREEN. Nothing committed.

## Release & distribution strategy (evaluated, R-64)

Requirements: installers downloadable from GitHub, automatic SemVer release + changelog
on every push to `main`, Windows/macOS/Linux desktop, and something installable for
mobile/iPad.

| Option                                                                                            | Verdict                            | Why                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Electron / Tauri native desktop installer                                                         | **NEIN (YAGNI)**                   | Adds 100+ MB, code signing, notarization and a second runtime. Traxer is deliberately a host server + browser UI: the music stays on the host, the iPad is a remote control. A wrapper would duplicate the server and solve nothing. |
| Native `.ipa` / `.apk` installer for iPad                                                         | **NEIN (technisch nicht möglich)** | iOS allows App Store, TestFlight or MDM only — no side-loadable installer without a paid developer account and signing. The browser UI already runs on iPad.                                                                         |
| Portable release bundles (Bun runtime + start scripts), one archive per OS                        | **JA**                             | One small archive, double-click starts the host and opens the browser. Works on macOS, Linux and Windows with Bun 1.3+, no signing. This is the installer.                                                                           |
| PWA / "Add to Home Screen" for iPad and mobile                                                    | **JA**                             | `manifest.webmanifest` + `apple-touch-icon` + existing `apple-mobile-web-app-capable` meta. Safari installs it as a standalone app; the host is reached over LAN. This is the mobile installation path.                              |
| GitHub Actions release on push to `main`: next SemVer tag, generated changelog, attached archives | **JA**                             | Uses only `GITHUB_TOKEN`. No commit back to `main` (avoids an infinite release loop); the tag is created through the release API.                                                                                                    |
| Auto-update / Sparkle / signed binaries                                                           | **NEIN (YAGNI, P2)**               | No update channel needed while the app is a local LAN tool; re-download is enough.                                                                                                                                                   |

Chosen pipeline: `scripts/package-release.sh` produces `traxer-<semver>-macos.zip`,
`-linux.tar.gz` and `-windows.zip` (same payload, OS-specific launcher), the workflow
runs `npm run verify`, computes the next version from `v*` tags and conventional
commits, renders a grouped changelog and publishes with `gh release create`.
`public/` ships the PWA manifest and generated icons so no build-time icon generator
is needed in CI.

## R-65: installable macOS `.app` (evaluated)

| Option                                                                     | Verdict                 | Why                                                                                                                                                                                              |
| -------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Traxer.app` bundle with `Info.plist` + shell launcher + generated `.icns` | **JA**                  | A macOS app is just a folder. Double-click from `/Applications`, Dock icon, no Xcode, no Electron, no signing for local use. Built entirely from portable files, so CI on Ubuntu can produce it. |
| `.dmg` / `.pkg` with drag-to-Applications UI                               | **NEIN (YAGNI)**        | Needs macOS-only `hdiutil`/`pkgbuild` (CI is on Linux) and adds no function over a zip with an `.app` inside.                                                                                    |
| Developer-ID signing + notarization                                        | **NEIN (YAGNI)**        | Requires a paid Apple Developer account and CI secrets. A one-time right-click → Open is enough for a locally installed tool.                                                                    |
| Dock pinning                                                               | **JA (macOS standard)** | `LSUIElement=false` + `CFBundleIconFile`; the user pins it via the Dock menu.                                                                                                                    |

`scripts/generate_icns.py` renders the icon at all Apple sizes with the Python
stdlib and calls `iconutil`; `scripts/launchers/traxer.icns` is committed so the Linux CI
only packages it. `scripts/package_release.py` writes the SemVer into
`CFBundleShortVersionString`/`CFBundleVersion` and produces
`traxer-<version>-mac-app.zip`.

## R-66: `make install` (evaluated)

| Option                                                           | Verdict          | Why                                                                                                                                                                                           |
| ---------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Makefile` with `app` / `install` / `dock` / `uninstall` targets | **JA**           | One command from a fresh clone builds `Traxer.app` and installs it into `/Applications`. `PREFIX` makes it testable without touching the real Applications folder; `make -n` gives a dry run. |
| Homebrew Cask / `brew install`                                   | **NEIN (YAGNI)** | Needs a maintained tap, a cask repo and review — disproportionate for a local LAN tool.                                                                                                       |
| `pkgbuild` / signed `.pkg`                                       | **NEIN (YAGNI)** | Requires signing and macOS-only CI; the zip-with-`.app` already covers drag-to-Applications.                                                                                                  |
| Idempotent Dock target                                           | **JA**           | Checks `persistent-apps` first, backs up the plist, then adds one entry and restarts the Dock.                                                                                                |

`scripts/install.sh` validates macOS + Bun, removes quarantine and lints the plist;
`scripts/dock.sh` is idempotent. Both are driven by the Makefile.

## R-67: source favourites (evaluated)

| Option                                                                             | Verdict          | Why                                                                                                                                              |
| ---------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Star button in every selectable tree row + "Als Favorit / entfernen" context entry | **JA**           | One pure `toggleFavorite()` drives all three surfaces (star, menu, panel remove), so touch and mouse stay in sync.                               |
| `favorites` in the persisted workspace                                             | **JA**           | Restored with source/destinations/expanded state on reload.                                                                                      |
| Batched `POST /api/favorite-status` with root confinement                          | **JA**           | One request for all favourites; a missing mount yields `false` instead of an error, never revealing arbitrary paths.                             |
| Permanent polling interval                                                         | **NEIN (YAGNI)** | Check on load, after source refresh and on the explicit `↻` button is sufficient; a timer would add constant background traffic with no benefit. |

## R-68: sidebar toggle, tooltips and DE/EN localisation (evaluated)

| Option                                                             | Verdict          | Why                                                                                                                                                           |
| ------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `☰` in the "Datenquellen" head instead of a wide header button    | **JA**           | Unobtrusive, self-explanatory icon with a tooltip; removes clutter from the top-right actions. A fixed reopen button keeps the sidebar reachable when hidden. |
| Central `messages` catalogue in `src/lib/i18n.ts` + Svelte context | **JA**           | One source of truth for labels and tooltips; no prop drilling through 14 components, typed `TranslationKey`.                                                  |
| `locale` in the persisted workspace                                | **JA**           | Restored with sources/favourites on reload.                                                                                                                   |
| Per-component inline translations                                  | **NEIN (YAGNI)** | Duplicates strings and drifts out of sync; the context is the single access point.                                                                            |

## R-69: app lifecycle (evaluated)

Symptom: a Dock click on an already-running app showed nothing; a second launch
killed the server silently (`EADDRINUSE` on the next start).

| Option                                                      | Verdict                 | Why                                                                                                                                                                                                            |
| ----------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `launchd` LaunchAgent, short-lived `.app` starter           | **JA**                  | Every Dock click re-runs the launcher and brings the browser forward; the server's _responsible pid_ is launchd, so LaunchServices cannot terminate it. `kickstart` without `-k` never kills a healthy server. |
| `nohup` + `setsid`                                          | **NEIN (falsifiziert)** | Tested: relaunch still delivered SIGTERM. macOS tracks the app as responsible pid, not the process group.                                                                                                      |
| Double fork to `launchd` (pid 1)                            | **NEIN (falsifiziert)** | Tested: `parent=1` and own session, still SIGTERM on relaunch.                                                                                                                                                 |
| Graceful `SIGTERM`/`SIGINT`/`SIGHUP` in `server/index.ts`   | **JA**                  | `server.close()` + `closeAllConnections()` so SSE clients never block shutdown.                                                                                                                                |
| `make stop` / `make uninstall` with PID + listener fallback | **JA**                  | One defined stop path; `stop` also runs inside `make install` before replacing the app.                                                                                                                        |

Verified loop: stop → 0 servers / port free → 4 consecutive launches → always
`health=200` with exactly 1 server → stop → 0 servers → restart → `health=200`.

## R-70: host-side workspace & worker cleanup (evaluated)

| Option                                                                            | Verdict  | Why                                                                                                                           |
| --------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `~/Library/Application Support/Traxer/workspace.json` + `GET/POST /api/workspace` | **JA**   | Survives reinstall, shared by every browser/iPad; `parseWorkspace()` normalises host + localStorage with one source of truth. |
| `localStorage` only                                                               | **NEIN** | Bound to one browser profile and lost on profile change. Kept as offline fallback.                                            |
| `cancelAllScans()` on `SIGTERM`                                                   | **JA**   | `startScan()` uses real `worker_threads`; they must not outlive the HTTP server.                                              |
| Delete state on `uninstall`                                                       | **NEIN** | User data must not be destroyed by a reinstall cycle.                                                                         |

## R-71: explicit Dock Quit (evaluated)

| Option                                                        | Verdict          | Why                                                                                                                                                                                         |
| ------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resident launcher + `quit_app()` trap on SIGTERM/INT/HUP/EXIT | **JA**           | Only a running app gets "Beenden" in the Dock menu. The trap runs the single `stop.sh` path (server, `cancelAllScans()`, orphans, port) and exits the app; the next click is a cold start.  |
| Keep the short-lived starter                                  | **NEIN**         | No running process → macOS offers no Quit entry; that was the reported symptom.                                                                                                             |
| `sleep & wait` instead of a foreground `sleep`                | **JA**           | A foreground `sleep` child delays Bash traps by up to 30 s; `wait` is interrupted by signals immediately. Measured: Quit takes ~2 s, not 30 s.                                              |
| AppleScript stay-open applet / native `NSApplicationDelegate` | **NEIN (YAGNI)** | Would answer `quit` AppleEvents and could handle `reopen`, but needs `osacompile`/Xcode on macOS and breaks the Linux CI bundle. The SIGTERM path covers the Dock menu for a non-Cocoa app. |
| `make stop` also kills the launcher                           | **NEIN**         | `stop.sh` is called from inside `quit_app()`; self-termination would bypass the clean exit. Dock Quit is the one defined full-shutdown path.                                                |

Verified: before Quit `health=200`, 1 launcher, 1 server → SIGTERM → `health=0`,
0 launchers, 0 servers, port free, log `traxer api stopped` +
`Traxer: App beendet — Host-Server und Worker gestoppt` → click → `health=200`,
1/1, workspace + favourites + locale restored.

## R-72: full-width source path (evaluated)

| Option                                                         | Verdict          | Why                                                                                                        |
| -------------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| Flexbox: `flex: 1 1 auto` on `.path-copy`, fixed title/counter | **JA**           | Uses all 697 px of free head width instead of 161 px; measured `scrollWidth == clientWidth` (no clipping). |
| Keep `max-width: 60%` + `text-overflow: ellipsis`              | **NEIN**         | Was the reported defect: only ~23 % of the available width, path truncated.                                |
| Second full-width row / wrapping path                          | **NEIN (YAGNI)** | Costs vertical height the table needs; flex filling the same row already shows the complete path.          |
| `title` with the full path                                     | **JA**           | Keeps long mounted-drive paths inspectable without losing select/copy.                                     |

RED → GREEN loop measured in-browser: 161 px / `scrollWidth 338 > clientWidth 143`
→ 647 px / `scrollWidth 629 == clientWidth 629`.

## R-73: liquid layout, no fixed layout pixel widths (evaluated)

| Option                                                                         | Verdict             | Why                                                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fr`/`%`/`vw`/`dvh` for workspace, top split, modals, dialogs                  | **JA**              | Adapts to any viewport; measured `overflowX=0` at 1648/768/390 px.                                                                                        |
| Keep `280px` sidebar / `minmax(220px, …)` target panel / fixed table min-width | **NEIN**            | Rigid on mobile; also caused the source path to collapse to 18 px.                                                                                        |
| Responsive overrides at the END of the stylesheet                              | **JA**              | Falsified the first attempt: earlier media rules lost the cascade to `.sidebar{max-height:100%}` and `.content-main{min-height:52vh}`, hiding the player. |
| px for icons, touch targets and resizable table columns                        | **JA (deliberate)** | Touch targets need a stable size; table column widths are a user-facing drag feature and scroll horizontally on narrow screens.                           |

Loop: three viewport measurements per iteration; final state has
`playerVisible=true` and no horizontal overflow everywhere.

## UI-Shell / Kaltstart: 1-3-1 (evaluated, Option C)

**Problem:** Traxer soll nach Beenden und Neustart ohne einen neuen Browser-Tab und ohne doppelte Audio-Kaltstarts weiterlaufen, ohne die Host-Dateisystem-Architektur oder die portablen Releases aufzugeben.

| Option                                                   | Pro                                                                                                                                        | Contra                                                                                                                                                                                                                                  | Urteil           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| A: Capacitor (iOS/Android) + zweites Desktop-Runtime     | Echte IPA/APK, eigener WebView-Prozess.                                                                                                    | Kein Windows/Linux-Installer aus Capacitor (dafür Electron/Tauri nötig); iOS-Sandbox verbietet `readdir` auf `/Volumes`, USB-Mounts, `rename`, `/usr/bin/trash`, `ffprobe`, `open -R`; WKWebView hat dieselbe WebAudio-Autoplay-Sperre. | **NEIN (YAGNI)** |
| B: Native Desktop-Shell (Tauri/Electron) mit Bun-Sidecar | Echte `.msi`/`.dmg`/`.deb`, eigenes Fenster, Quit/Restart im Shell-Prozess; Host-Logik bleibt.                                             | Neue Toolchain, Signierung/Notarisierung, Sidecar-Lifecycle, CI für drei Plattformen — ein eigenes Projekt.                                                                                                                             | **P2**           |
| C: Host-Architektur behalten, vorhandenen UI-Tab         | Kein neues Dependency; launchd + Dock-Quit bleiben; portable Bundles für macOS/Linux/Windows bleiben; Trash-Fallback deckt Nicht-macOS ab. | Unter der Haube bleibt der Systembrowser; Safari-Reuse braucht eigene AppleEvents-Freigabe.                                                                                                                                             | **JA**           |

**Messungen vor der Entscheidung:** Drei `--app=<URL>`-Aufrufe an Chrome erzeugten 3 eigenständige Fenster (1 → 2 → 3); ein App-Modus allein löst den Zweitstart also nicht. Der Repro `scripts/verify-launch.sh` zeigte mit dem alten Launcher **1 / 2 / 3 Tabs** über drei Starts (RED). `open -a "Google Chrome" --args --app=…` öffnet bei laufendem Chrome gar kein Fenster.

**Empfehlung:** C. Der Launcher aktiviert einen bereits offenen Traxer-Tab, lädt ihn gezielt neu (damit ein neu gestarteter Host-Server seinen `trackIndex` über den Workspace-Restore wieder aufbaut) und fällt nur zurück auf `open <URL>`, wenn kein Tab existiert. Das beseitigt die Tab-Flut und hält den Server-Lebenszyklus (cold restart nach Dock Quit) unverändert; der Client-Fix für gesperrte `AudioContext`s bleibt die Absicherung für echte Kaltstarts.

**YAGNI-Urteil:** 3 verworfene Scopes — (1) Capacitor/iOS-Dateisystem-Provider, NEIN; (2) zweites Runtime für Desktop-Installer im selben Schritt, NEIN; (3) native IPC-Schicht für Audio/Quit, NEIN. **P2-Trigger:** (1) erst wenn ein iPad ohne Mac-Host echte lokale Dateien sortieren soll; (2) erst wenn signierte Installer von Nutzern verlangt werden; (3) erst wenn der Tab-Reuse im Live-Test doch noch Focus-/Autoplay-Probleme zeigt.

**Anforderungen-Tally:** 73 User-Requirements + 6 non-functional = 79, unverändert; C benötigt keine neue R-ID.

**Definition of Done:** Ein Dock-Klick aktiviert genau einen Tab (kein zweites Fenster); Dock Quit → 0 Launcher, 0 Server, Port 8787 frei; Kaltstart → Workspace wiederhergestellt (`/api/health` meldet `source != null`), ein Klick startet Audio; `npm run verify` EXIT 0; `bash -n` auf Launcher und `scripts/verify-launch.sh`; drei aufeinanderfolgende Starts ohne zweiten Server; README/STRATEGY-Zahlen aktualisiert.

**GREEN-Beweis (v0.8.2):** `scripts/verify-launch.sh` meldet `1 / 1 / 1` Tab über drei Starts (Force Quit, Dock Quit, Kaltstart), `health.source=Deep House` nach dem Kaltstart, Port 8787 nach Dock Quit frei, `npm run verify` EXIT 0. Der Tab wird beim Reuse neu geladen, damit ein frischer Host-Server seinen `trackIndex` über den Workspace-Restore wieder aufbaut.

**Implementation Plan:** 1) `APP_URL`-Konstante im Launcher, `healthy()` und `open` darauf umstellen. 2) `reuse_ui()` per AppleScript (Chrome, Safari-Best-Effort) — vorhandenen Tab per `set URL` neu laden, aktivieren, sonst `open`. 3) `scripts/verify-launch.sh` von RED nach GREEN führen. 4) `npm run verify` → `package_release.py` → `install.sh` → Live-Test (1/2/3 Starts, health.source, Audio). 5) README auf die tatsächliche Schale aktualisieren.

## Dekodier-Limit grosser WAVs: 1-3-1 (evaluated, Option B)

**Problem:** Traxer soll WAV-Dateien ueber 200 MB vorhoeren koennen, ohne dass ein willkuerliches 80-MB-Limit den Workflow blockiert.

| Option                                                             | Pro                                                                                                         | Contra                                                                                                       | Urteil   |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------- |
| A: 80-MB-Guard beibehalten                                         | Kleiner Speicherbedarf                                                                                      | 200-MB-WAVs und die 1.3-2.7-GB-Dateien auf Pioneer gar nicht abspielbar; Grenze war nie technisch begruendet | **NEIN** |
| B: Guard auf die gemessene Chromium-Grenze setzen (2 GiB - 1 Byte) | Eine Konstante, keine neue Dependency, 200 MB funktioniert sofort, Obergrenze ist die echte Plattformgrenze | Tab braucht ~4x Dateigroesse RAM; iPad Safari bei sehr grossen Dateien langsam                               | **JA**   |
| C: Serverseitige Peaks + MediaElement-Streaming                    | Kein Groessenlimit, konstanter Speicher                                                                     | Neuer Endpunkt, Peak-Format, Player-Backend-Wechsel, Seek/Tests/Docs - eigenes Projekt                       | **P2**   |

**Messungen (HeadlessChrome 158, echtes `decodeAudioData`, 16-bit Stereo-WAV):** 100 MB 0.9 s, 220 MB 2.1 s, 400 MB 3.7 s, 600 MB 5.6 s, 900 MB 8.4 s, 1200 MB 11.2 s, 1600 MB 14.8 s, 2000 MB 18.8 s - alle `ready`; 2048 MB und 2100 MB scheitern mit `The ArrayBuffer/ArrayBufferView size exceeds the supported range`. Der Server dekodiert nichts: `/api/media` streamt nur (`Content-Length`), die Grenze liegt im Browser.

**Empfehlung:** B fuer „erstmal". `MaxDecodeBytes = 2 * 1024 * 1024 * 1024 - 1`, Guard und Meldung in `src/lib/decode-limit.ts` (eine Quelle), die irrefuehrende P2-Meldung aus der GUI entfernt.

**YAGNI-Urteil:** 1 verworfener Scope - serverseitige Peaks/Streaming-Backend, NEIN. **P2-Trigger:** erst wenn ein Client (iPad Safari oder ein Host mit < 8 GB RAM) bei Dateien > 500 MB messbar abbricht oder die Dauer des Voll-Dekodierens stoert.

**Anforderungen-Tally:** 73 User-Requirements + 6 non-functional = 79, unveraendert; keine neue R-ID.

**Definition of Done:** 220-MB-WAV wird in der App geladen (`waveform-ready`), 1-GiB-WAV ebenfalls, `npm run verify` EXIT 0, `/api/health.maxDecodeBytes` = 2147483647, README/STRATEGY-Zahlen aktualisiert, keine P2-Hinweise in GUI/README.
