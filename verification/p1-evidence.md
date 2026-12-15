# Traxer P1 — Verification Evidence

All entries are copied from real tool output produced in this session. No result is
inferred or fabricated. Docs are English per the standing rule.

## 1. Real hardware (host)

```
/dev/disk4s1 on /Volumes/Pioneer (exfat, local, nodev, nosuid, noowners, noatime, fskit)
Contents: dirs=10386 files=0 audio=0
House - Garage #4444: files=80 audio=80 (40 real MP3s + 40 AppleDouble "._" files)
House - Deep. #88: files=28 audio=28
Root of Pioneer contains 1.3 GB and 2.7 GB WAV files (never decoded in the browser)
```

## 2. Gatechain (`npm run verify`, `verification/gates.log`)

```
Checked 60 files in 11ms. No fixes applied.
svelte-check found 0 errors and 0 warnings
Test Files  15 passed (15)
     Tests  63 passed (63)
vite v8.4.3 building client environment for production...
✓ 137 modules transformed.
dist/index.html                   0.65 kB │ gzip:  0.37 kB
dist/assets/index-BwczA2nT.css   12.64 kB │ gzip:  3.31 kB
dist/assets/index-DK13NQPb.js   140.23 kB │ gzip: 47.62 kB
✓ built in 199ms
GATE_EXIT=0
```

## 3. TDD transcript (`verification/tdd-transcript.txt`)

15 pure-logic modules replayed with a real RED (implementation hidden, exit 1) and a real
GREEN (restored, exit 0):

```
SUMMARY: 15 RED / 15 GREEN
  15 GREEN exit=0
  15 RED exit=1
```

Two real bugs were found and fixed with observed RED → GREEN cycles: the macOS
`/var` → `/private/var` symlink in path confinement, and `receipt.from` being computed
from a non-real source path.

## 4. Real filesystem probe (`scripts/real_fs_probe.py`)

```
health: 200 {'ok': True, 'source': None, 'maxDecodeBytes': 83886080}
sources total: 9
Pioneer entry: {'id': 'dir:/Volumes/Pioneer', 'name': 'Pioneer', 'kind': 'volume',
                'path': '/Volumes/Pioneer', 'selectable': True, 'expandable': True,
                'detail': 'exfat'}
Pioneer browse total: 8
search House in Pioneer: ['House - Deep. #88', 'House - Garage #4444', 'House #5']
search House inside Contents: total=10386 first=['2Sleep, Derrick Da House', 'AJPHouse', ...]
Pioneer music folder: status=200 source=House - Garage #4444
Pioneer audio files: 40
Pioneer first track: {'id': 'ino-6067079',
  'name': '1TK, Operator P - Wiggly B Ice (Original Mix) [9D5Dance].mp3',
  'sizeBytes': 12516682, 'relPath': '...mp3'}
inode ids stable: True
real media stream: status=200 type=audio/mpeg bytes=12516682
demo library: status=200 tracks=24 folders=9
real BIN move: Ambient/Slow Motion (mix).mp3 -> BIN/Slow Motion (mix).mp3
BIN file exists on disk: True
real undo: status=200 restored=True
real mkdir + move: folder={'id': 'Rock/Favorites', 'parentId': 'Rock', ...}
new folder exists on disk: True
move into existing folder: status=200 target=Jazz
Jazz file exists on disk: True
traversal rejected: status=400 Zielordner nicht gefunden
source outside allowed roots rejected: status=400 Pfad liegt ausserhalb einer Quelle
```

Pioneer was read-only during verification; no BIN directory or moved file was created
on it. All mutations ran against the regenerated local demo library.

## 5. Live browser — first pass (1280x900, 0 JavaScript errors)

| Step                    | Observed output                                                  |
| ----------------------- | ---------------------------------------------------------------- |
| Mounted sources         | 4 chips (before the sidebar-tree correction)                     |
| Picker expand Pioneer   | children `Contents`, `House - Garage #4444`, `tmp`               |
| Search `Garage`         | `1 Treffer in Pioneer` → `/Volumes/Pioneer/House - Garage #4444` |
| Selected source         | `House - Garage #4444`, `TRACK COUNT: 40`                        |
| Decoded waveform        | `WAVE CANVASES: 2`, `#7 waveform-ready · 295.0 s dekodiert`      |
| Expert mode             | swipe buttons hidden, `ArrowDown` → next track                   |
| Context menu            | `1 Tracks ausgewählt` + two entries                              |
| No mutations on Pioneer | 0 `moved-to-bin` / `tracks-moved` events                         |

Demo library (real writes): swipe left → `BIN 1` and `#8 moved-to-bin`; undo → `BIN 0`;
select 2 + create folder → `#19 folder-created · Rock/Favorites` and `#20 tracks-moved`;
move into existing → `#24 tracks-moved · 1 Tracks → Jazz`; `ERROR EVENTS: []`.

## 6. Live browser — correction round (1360x950, 0 JavaScript errors)

Report: "ich kann den ordner sehen aber links nicht aufklappen", plus three follow-ups.

| Finding                                     | Fix                                                                          | Observed output                                                                                                                        |
| ------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Sidebar had no expand controls              | shared `SourceTree.svelte` now used in picker **and** sidebar; chips removed | `SIDEBAR TREE: True`, `SIDEBAR CHEVRONS: 6`                                                                                            |
| Group expansion showed `path fehlt`         | `isBrowsable()` skips host/group nodes (no path)                             | group `Weitere Ordner` expands, `PICKER ERROR: none`, `SIDE ERRORS: []`                                                                |
| Pioneer subfolders not reachable in sidebar | sidebar Pioneer expands                                                      | `PIONEER CHILDREN IN SIDEBAR: ['Contents', 'House - Garage #4444', 'tmp']`                                                             |
| Tapping the subfolder in the sidebar        | `SOURCE: House - Garage #4444`, `TRACKS: 40`, `WAVE CANVASES: 2`             |
| Folder tree not collapsible                 | pure `flattenFolders` + chevrons                                             | `FOLDER CHEVRONS: ['folder-toggle-all', 'folder-toggle-Rock']`, collapsing Rock hides `Rock/Live`, expanding restores it               |
| Resolved decisions in GUI                   | `DEFERRED` now only OD-5                                                     | `GUI DECISIONS: ['deferred-OD-5']`                                                                                                     |
| Waveform click should play from position    | `wavesurfer.on("interaction")` → `seekStart()` → `play(start)`               | `#12 waveform-seek · 0.9 s · ab Position`                                                                                              |
| Autoplay switch                             | `Autoplay an/aus`, pure `startOnReady`                                       | default `true` → `#7 autoplay-changed · aus`; track navigation adds **no** new `playback-started` (1 → 1); `#13 autoplay-changed · an` |

Screenshot of the corrected UI: sidebar Finder tree with 44 px chevrons, highlighted
`Demo-Bibliothek`, folder tree with `Rock/Live`, `Autoplay an` button, decoded waveform
with progress from the seek, event log with `autoplay-changed`, and only `OD-5 OFFEN` in
the decisions panel. `JS ERRORS: []`.

## 7. Dependency research

`docs/dependency-adoption.md` (grounded-citations verified, `citations OK`):
"WaveServerJS" is `wavesurfer.js` 8.1.2, BSD-3-Clause, no peer deps, bundled TS types.
`filewalker` 0.1.3 (2012, no license field, `fqueue` dependency) → NEIN; Node/Bun `fs.readdir`
already walks recursively.

## 8. Honest boundaries

- No physical iPad was attached; OD-5 (LAN test + Safari codec matrix) stays open.
- The WaveSurfer `MediaElement` backend stalled in this Chromium (`readyState 0` on the
  blob URL) while `decodeAudioData` worked; `backend: "WebAudio"` is used instead.
- Files > 80 MB are not decoded (Pioneer's 1.3–2.7 GB WAVs); explicit error shown.
- Decisions, mode and autoplay are not persisted; reload resets.
- The `waveform-seek` value in section 6 (0.9 s) comes from a synthetic canvas click in
  the test harness, not from a human tap; the event path and play-from-position call are
  real. A human tap on the physical iPad is still covered by OD-5.
- No git repository exists in `/Users/timsusawork/dev/traxer`; nothing committed or deployed.

## 9. Follow-up rounds — real output

| Topic                  | Evidence                                                                                                                                                                                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Crash root cause       | `select Contents` → 20,000 tracks / 21,285 folders / 8.1 MB in 15.7 s; `flattenFolders` O(n²)                                                                                                                                                                  |
| Bounded scan           | Ticket in `0.024 s`, SSE 3 progress events, done in `0.52 s`, snapshot `tracks=2000 folders=500 truncated=True`                                                                                                                                                |
| Worker + SSE           | `scan-progress` banner visible with spinner + bar; progress updates `0 → 1 → 115 → 330 Ordner`; `#3 scan-started`, `#6 scan-limited`                                                                                                                           |
| Responsive during scan | `mode-changed` event emitted while scanning                                                                                                                                                                                                                    |
| Tree UX                | `DEFAULT ROWS: 4`, `GROUP ICON CLOSED: false`, `GROUP TRANSFORM OPEN: matrix(0,1,-1,0,0,0)` (90° rotation), 44 px targets                                                                                                                                      |
| Virtualisierung        | `Alle 2000 Tracks geladen · 14 Zeilen im DOM`; scroll moved window `ino-166 → ino-152021`; `table-wrap 310 ≤ dock 575`                                                                                                                                         |
| Multi-client           | Client B selects demo-library, Client A keeps 2000 tracks, `WAVEFORM ERRORS: 0`, `MEDIA: 200 audio/mpeg 12553420 bytes`                                                                                                                                        |
| Player toolbar         | Buttons `play-pause`, `stop-btn`, `time-display`, `toolbar-undo`, `autoplay-toggle`, `swipe-left` (`Remove`), `swipe-right` (`Add`); `DOCK WIDTH 1112 / 1112`; Space toggle `true → false → true`; volume `80% → 35%` with `#11 volume-changed`                |
| Keyboard               | Up/Down in Tinder mode `Slow Motion (mix).mp3 → Slow Motion.wav → back`; Shift focus `dir:/Users/timsusawork → demo-library → back`; `source-focused` events 3; `#12 swipe-right`; Delete → `moved-to-bin`                                                     |
| Undo (Bugfix)          | Delete → `BIN 1` + Undo enabled; toolbar Undo → `BIN 0`; Cmd+Z after Keep → `positiv 1 → 0`; `#27 undo-requested`                                                                                                                                              |
| Time display           | `0:00` current → click → `-4:54` remaining → click → current; duration 295.0 s from `waveform-ready`                                                                                                                                                           |
| Layout                 | `DOM ORDER dock < meta: True`, `dock.bottom 815 <= meta.top 827`, `META CLOSED BY DEFAULT: True`, `META OPEN SHOWS PANELS: 2`; `TABLE FULL WIDTH: 1026 / 1112`, `TRACK NAME ELLIPSIS: none`                                                                    |
| Decide bug             | `decide()` no-op'd when a moved track left the snapshot; decision now recorded against the pre-move library; pure regression test `keeps the decision and undo history when a move snapshot replaces the track list`                                           |
| BIN safety             | `.traxer-bin` marker guard; foreign `bin` refused. The file moved into `~/bin` by a keyboard test was restored to `Music/Music/Media.localized/Music/Adriel Arduino/Anxiety Colors/Saraba (Original Mix).mp3`; `~/bin` contains only `hermit`, `hermit-stable` |
| Fixture                | `generated 24 real audio files`, probe reports `demo library restored: 24 files`                                                                                                                                                                               |

## 10. Final gates

```
Checked 73 files in 17ms. No fixes applied.
svelte-check found 0 errors and 0 warnings
Test Files  27 passed (27)
     Tests  106 passed (106)
✓ 144 modules transformed.
dist/assets/index-DPfl-8AB.js   161.40 kB │ gzip: 53.99 kB
GATE_EXIT=0
```

Replayable RED/GREEN: **26 modules, 26 RED / 26 GREEN**
(`verification/tdd-transcript.txt`). Real-FS probe:
`verification/real-fs-probe.log` (Pioneer read-only, all mutations on the demo fixture).

## 11. Honest boundaries

- No physical iPad test (OD-5); all browser verification ran on the host in Chromium.
- In the headless harness, WebAudio autoplay without a trusted gesture can leave the
  AudioContext suspended, so `timeupdate` did not tick there; the clock is driven by
  `requestAnimationFrame` over `getCurrentTime()` and the remaining-time value is
  correct (`-4:54` for a 295 s track). A trusted-gesture playback check is part of
  P2/OD-5.
- Frequency-selective controls were rejected at the user's explicit request; no EQ
  code exists.
- No git repository in `/Users/timsusawork/dev/traxer`; nothing committed or deployed.

## 12. Production build verification (port 8787, 1648x900)

The user's screenshot showed the old layout because `dist/` had not been rebuilt after
the last source edits. After `npm run verify` (build 156.05 kB) and restarting the API:

```
WIDTHS list/dock/content: [1320, 1320, 1320]
LIST HEIGHT %: 52
DOCK VISIBLE: True
ROW BUTTONS: {add: 18, remove: 18, menu: 18, play: 18}
ACTIONS HEADER: Aktionen
REVEAL ENTRY: True | organize entries: True
REVEAL EVENT: #9 reveal-in-finder · .../Ambient/Slow Motion (mix).mp3 · file
```

Server-side reveal probe:

```
POST /api/reveal {"kind":"folder","path":"/Users/.../fixtures/demo-library"}
  -> {"path":"/Users/.../fixtures/demo-library","kind":"folder"}
POST /api/reveal {"kind":"folder","path":"/etc"}
  -> {"error":"Pfad ausserhalb einer Datenquelle"}
```

Functional row/keyboard checks on the same build:

```
BIN BEFORE: BIN 0
AFTER ROW-REMOVE: BIN 1 | #11 moved-to-bin · BIN/Slow Motion (mix).mp3
AFTER UNDO: BIN 0
AFTER ROW-ADD positiv: positiv 1
AFTER CMD+Z positiv: positiv 0
SOURCE MENU: Datenquelle Im Finder zeigen ...
REVEAL ENTRY: True | organize hidden: True
SPACE: ['true', 'false'] | toggled: True
JS ERRORS: []
```

The user's Chrome screenshot showed `0:13` in the time display, which confirms the
rAF/`getCurrentTime()` clock ticks on real hardware; headless Chromium kept the
AudioContext suspended and reported `0:00`. Fixture regenerated to 24 files;
`~/bin` contains only `hermit`, `hermit-stable`.

## 13. Final production round (8787, 1648x900)

```
SIDEBAR: one tree: True | ORDNER HEADER GONE: True
DURATION CELLS: ['0:01', '0:01', '0:01', '0:01', '0:01'] | DASHES LEFT: 0
MENU LEFT vs BUTTON LEFT: [1202, 1202] | near click: True
TARGET ADD: True | MENUS: 9 | FOLDERS BEFORE: 9
MODAL: True | FIELDS: ['target-name','target-parent','target-create-submit']
MODAL CLOSED: True | PANEL ENTRIES AFTER: 10 | NEW ENTRY SELECTED: target-item is-target
FOLDER CREATED EVENT: #8 folder-created · Meine Favorites · Jazz/Meine Favorites
CONTEXT MENU: Datenquelle Im Finder zeigen ...
REVEAL EVENT: #10 reveal-in-finder · /Users/.../demo-library/Jazz · folder
TARGET SELECTED EVENT: #9 target-folder-selected · Jazz
DIALOG TARGET PRESELECT: Jazz
DROP EVENT: #11 track-dropped · ino-197617321 → Jazz
MOVED EVENT: #12 tracks-moved · 1 Tracks → Jazz
JS ERRORS: []
```

`server/folder.test.ts` proves the real `mkdir` with no track receipts.
Fixture regenerated to 24 files after every browser mutation; `~/bin` untouched.

## 14. Target-folder tree picker (production 8787)

```
PICKER OPEN: True
TREE START ROWS: ['Dieser Mac ...', 'Speicher / Volumes ...', 'Netzwerk ...',
                  'Weitere Ordner ...', 'Persönlicher Ordner ...', 'Demo-Bibliothek ...']
CREATE BUTTON: True | DEMO CHILDREN: ['Ambient ...', 'Jazz ...']
PICKED PATH: /Users/.../fixtures/demo-library/Ambient
PICKER CLOSED: True | TARGET EVENT: #9 target-folder-selected · .../Ambient
MOVE-TO-TARGET ENTRY: In gewählten Zielordner verschieben /Users/.../Ambient
TRACKS MOVED: #11 tracks-moved · 1 Tracks → Ambient
JS ERRORS: []
```

Server probe for a destination outside the active source:
`absolute move` → file landed in scratch dir → `/api/undo` restored the original file;
`/etc` rejected with `{"error":"Pfad ausserhalb einer Datenquelle"}`.
Fixture reset to 24 files, scratch target removed.

## 15. Single mode + persistence (production 8787)

```
MODE SWITCH GONE: True | MODUS STAT GONE: True | PLAYER TITLE: Player
EXPERT TABLE: True
BEFORE RELOAD source: demo-library | target: target-item is-target
STORED: {"sourcePath":"/Users/.../fixtures/demo-library",
         "targetPath":"/Users/.../fixtures/demo-library/Jazz"}
SWIPE-LEFT EVENT: #9 swipe-left · Slow Motion (mix).mp3 · Abgelehnt
BIN AFTER SWIPE: BIN 1 (toolbar Undo restored the file)
AFTER RELOAD source: demo-library
RESTORED EVENT: #7 workspace-restored · .../demo-library · .../demo-library/Jazz
TARGET RESTORED: target-item is-target
JS ERRORS: []
```

## 16. Destination model correction + R-46 … R-50 (production 8787)

```
PANEL EMPTY AT START: True | STILL EMPTY AFTER SOURCE SELECT: 0 | empty hint: True
PANEL ENTRIES: 1 | path: /Users/.../fixtures/demo-library/Jazz
TRACK-HEARD EVENT: #8 track-heard · ... · gehört | PLAYER BADGE: Gehört (heard)
PLAYBACK STOPPED EVENT: #15 playback-stopped · vor Verschieben gestoppt
TRACKS MOVED 1: #14 tracks-moved · 1 Tracks → .../Jazz
MOVED ID STILL IN TABLE: False | Tracks 23
MULTI BUTTON: ↳ 3 hierher | disabled: False
TRACKS MOVED 3: #24 ... · 3 Tracks → .../Jazz | Tracks 20
UNDO EVENT: #29 undo · 3 Tracks zurück | Tracks 23
STORED: {"sourcePath":"...","targetPath":".../Jazz","targets":[".../Jazz"]}
AFTER RELOAD: demo-library | #7 workspace-restored · 1 Ziele | is-target
ROW PLAY BEFORE: ⏸ (is-playing) → after pause ▶ → after play ⏸
PLUS 1 TARGET: #15 tracks-moved · 1 Tracks → .../Jazz | ID GONE: True
CHOICE DIALOG: True | radios: 2 | #24 ... → .../Rock | DIALOG CLOSED: True
JS ERRORS: []
```

## 17. Inline folder creation, tree persistence, path header (8787)

```
ORDNER TH GONE: True | HEADERS: ['', 'Track', 'Dauer', 'Status', 'Aktionen']
PATH HEADER: /Users/.../fixtures/demo-library (readonly, selectable, copy button)
RELOADED ACTIVE: ['dir:/Users/.../fixtures/demo-library'] | GROUP-LOCAL: true
ERR AFTER RELOAD: []
NO SECOND DIALOG: True | PICKED: .../demo-library/Jazz
CREATED EVENT: #17 folder-created · Favorites · .../Jazz/Favorites
PICKER CLOSED: True | TARGET: .../Jazz/Favorites | ERR FINAL: []
```
Fixed along the way: duplicate source-tree keys during path restore, and clipboard
failures no longer surface as `write-denied` in the event log.

## 18. Drag & drop, live counts, collapsible destinations (8787)

```
TARGETS: 2 | COUNTS: ['4 Tracks', '4 Tracks'] | COLLAPSED AT START: 0
TRACKS LIST: ['Blue Hour (mix).mp3', 'Blue Hour.wav', 'Midnight Trio (mix).mp3', ...]
EXPANDED COUNT: 1
DROP RESULT: dropped | MOVED EVENT: #17 tracks-moved · 1 Tracks → .../Jazz
COUNTS AFTER DROP: ['5 Tracks', '4 Tracks']
TRACK IN LIST: [..., 'Slow Motion (mix).mp3'] | ID GONE FROM TABLE: True
STORED expandedTargets: ['.../demo-library/Jazz']
AFTER RELOAD TARGETS: 2 | EXPANDED: 1 | COUNTS: ['5 Tracks', '4 Tracks']
JS ERRORS: []
```

## 19. Per-item destination undo (8787)

```
NO ACCENT BORDER: rgba(0, 0, 0, 0)
UNDO BUTTONS BEFORE: 0 | tracks: 4
MOVED: #15 tracks-moved · 1 Tracks → .../Jazz
UNDO BUTTONS AFTER: 1 | count: 5 Tracks
UNDO LABELS: ['Slow Motion (mix).mp3 zurück verschieben']
UNDO EVENT: #19 undo · Slow Motion (mix).mp3 · zurück an den Ursprung
COUNT AFTER UNDO: 4 Tracks | UNDO BUTTONS NOW: 0
TRACK BACK IN TABLE: True | JS ERRORS: []
ITEM BORDER: rgb(38, 52, 74) | STILL MARKED: true
```

## 20. Destination preview + BIN removal (8787)

```
COUNT: 4 Tracks | PREVIEW NAME: Blue Hour (mix).mp3
PREVIEW EVENT: #11 track-preview · Blue Hour (mix).mp3
WAVEFORM READY: #13 waveform-ready · 1.5 s dekodiert
PLAY ICON: ▶ (paused)
DISCARD: #16 tracks-moved · Blue Hour (mix).mp3 → BIN | count: 3 Tracks
UNDO BTNS: 1 | UNDO: #21 undo · ... · zurück an den Ursprung
WRITE-DENIED: 0 | JS ERRORS: []
media?path= -> 200, 12791 bytes
```

## 21. Full-height layout, column resize, heard persistence (8787)

```
LAYOUT sidebar/content bottoms: [884, 884, 793] | SOURCE TREE HEIGHT: 678
OVERFLOWS: ['auto', 'auto', 'auto'] | TARGET LIST HEIGHT: 369
COLUMN WIDTH: [405, 467] | grew: True
TRACK: ino-197667169 | status before: Nicht gehört
UNDO BTNS: 1 | HEARD EVENT: #14 track-heard · Pulse (mix).mp3 · im Zielordner gehört
STATUS AFTER UNDO: Gehört | JS ERRORS: []
```
