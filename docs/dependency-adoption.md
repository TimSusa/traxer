# Dependency adoption — waveform and recursive walker (Traxer P1)

## Name correction

There is no npm package called "WaveServerJS". The waveform library the request points to
is `wavesurfer.js` (the tutorial pronounces it "wave server dot js"); the authoritative
package is `wavesurfer.js` on npm, homepage `https://wavesurfer.xyz`.[1][6] Version
`8.1.2` is the current registry `latest`, licensed BSD-3-Clause, with no peer dependencies
and bundled TypeScript declarations.[6][1][4]

## Adoption table

| Name                                                | Purpose                                | Replaces existing project code?                                                                                               | Effort / risk                                                                                                                                                                                      | Verdict |
| --------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `wavesurfer.js` 8.1.2                               | Waveform from decoded audio + playback | JA — replaces the seeded-peak SVG renderer, the synthetic Web Audio oscillator and the HTMLAudioElement glue                  | JA. Default `MediaElement` backend downloads and decodes the audio in the browser before drawing; v8 breaking changes: `destroy()` is terminal and a superseded `load()` rejects with `AbortError` | JA      |
| `filewalker` 0.1.3                                  | Recursive directory traversal          | NEIN — Node/Bun built-in `fs.readdir` already walks recursively; the package declares no license field and pulls in `fqueue`  | NEIN. Version 0.1.3, unmaintained, adds a dependency and saves zero lines                                                                                                                          | NEIN    |
| `bbc/audiowaveform` (C++ CLI)                       | Pre-decoded server-side peaks          | later — only when browser decoding of large files is too slow                                                                 | later. Trigger: a track whose decode exceeds the iPad Safari memory/time budget; requires a native CLI and a peak-cache pipeline                                                                   | later   |
| Hand-rolled `decodeAudioData` + canvas renderer     | Custom waveform                        | NEIN — duplicates a renderer we would delete by adopting wavesurfer                                                           | NEIN                                                                                                                                                                                               | NEIN    |
| `ffprobe` / `music-metadata` for durations and tags | Metadata extraction                    | NEIN — duration is display metadata; WAV header parsing plus the wavesurfer `ready` event cover it, tags were never requested | NEIN                                                                                                                                                                                               | NEIN    |

**Tally: 1 JA, 4 NEIN, 1 later.**

## Why wavesurfer.js qualifies

By default wavesurfer downloads the full audio file and decodes it in the browser before
drawing the waveform, which is exactly the "waveform from decoded audio" requirement.[2]
The default playback backend is `MediaElement`; with a same-origin URL the CORS caveat in the
project FAQ does not apply.[8][11] `WaveSurfer.create({ container, url, ... })` plus `load()`,
`play()`, `stop()` and `destroy()` are the whole surface this app needs.[4] The v8 changelog
documents the two breaking changes that affect us: a destroyed instance cannot be reused, and
a `load()` superseded by a newer `load()` rejects with a canonical `AbortError` instead of
resolving silently, so rapid track changes must catch that rejection.[9]

The docs also document the honest limit: full-file decoding can fail for large clips and
recommends pre-decoded peaks for those cases, optionally generated with the BBC
`audiowaveform` CLI.[8][2][10] That is the explicit trigger condition for the "later" verdict.

## Why a walker package does not qualify

`filewalker` is at version 0.1.3 with no `license` field and a dependency on `fqueue`.[7]
Node 24 and Bun 1.3 both support recursive directory reads through `fs`, so the first-party
API already covers the requirement; adding an unmaintained package would add a second
dependency and delete no code. A small pure walker in `server/walk.ts` is the cleaner choice.

## Sources

[1] https://wavesurfer.xyz/docs — wavesurfer.js docs index
[2] https://wavesurfer.xyz/docs/peaks — wavesurfer.js pre-decoded peaks docs
[4] https://cdn.jsdelivr.net/npm/wavesurfer.js@8.1.2/dist/wavesurfer.d.ts — wavesurfer.js 8.1.2 TypeScript API
[6] https://registry.npmjs.org/wavesurfer.js/latest — npm registry wavesurfer.js latest metadata
[7] https://registry.npmjs.org/filewalker/latest — npm registry filewalker metadata
[8] https://github.com/katspaugh/wavesurfer.js — wavesurfer.js GitHub repository FAQ
[9] https://raw.githubusercontent.com/wavesurfer-js/wavesurfer.js/main/CHANGELOG.md — wavesurfer.js CHANGELOG (v8 breaking changes)
[10] https://raw.githubusercontent.com/bbc/audiowaveform/master/README.md — BBC audiowaveform CLI README
[11] https://wavesurfer.xyz/docs/options — wavesurfer.js options reference
