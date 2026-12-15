# live-deck

live-deck is an HTML slide engine for talks given from Edge or Chrome, with tools that render every step, film every transition, and build the PDF and the copy you share. A talk is one page opened straight from a folder: each press of a key or clicker moves one step, and elements that share a name move and resize into each other through the browser's View Transitions API. A second window carries the speaker notes, a timer and the next step. Apache 2.0, like the rest of this repository.

It is not a slide editor. You write the deck in HTML and CSS, starting from a deck whose slides are patterns to copy, and the tools show you what the room will see before you give the talk. The method and timings in `docs/` come from building one long talk this way over six review rounds; each rule there came from a render, a filmed transition or a correction from the people giving the talk.

## Start a talk

```sh
npm ci                               # once, here: puppeteer-core, which drives your installed Edge or Chrome
npm --prefix ../design-system ci     # once, for the .ify theme
node new-talk.mjs ~/talks/my-talk --theme ify
```

`--theme plain` uses Inter, one accent and neutral greys instead, and needs nothing from `../design-system`.

The talk gets its own copy of the engine, the theme and the tools, so it opens later exactly as it was given. `VENDOR.json` records the commit it came from and a hash of each copied file.

```
my-talk/
  OUTLINE.md HANDOFF.md METHOD.md VENDOR.json
  deck/     open deck/index.html; deck/tools/ renders and checks it, into deck/out/
  tools/    the PDF, the share zip and the other talk-level scripts
```

Write `OUTLINE.md` before the first slide. Then duplicate the starter slide closest to what you need, and delete the ones the talk doesn't use.

## Check it

From the talk's `deck/` folder, with `PUPPETEER_CORE_FROM` set to this folder:

| Command | What it checks |
|---|---|
| `node tools/capture.mjs` | Every step at rest, every transition as a filmstrip at fixed times, console errors and failed transitions (`out/report.json`) |
| `node tools/check-open.mjs` | The deck as a person opens it: fonts from the deck's own files, the keys, the presenter window, and a computer that asks for reduced motion, with and without `?motion` |
| `node tools/check-loops.mjs` | Slides that play by themselves, and the presenter window on them |
| `node tools/film-wraps.mjs` | A loop's wrap back to its first step |
| `node tools/check-recordings.mjs` | Screen recordings restart from their first frame |
| `node tools/check-clips.mjs` | Clips play on their own slide and stop after it |

Then, from the talk's folder:

```sh
node deck/tools/export-pdf.mjs && uv run tools/make-pdf.py out/talk.pdf
uv run tools/make-zip.py out/talk.zip --name "<the talk, the event, the date>"
```

Tested on macOS with Chrome 158 and puppeteer-core 25.19.0: the starter deck, in both themes, renders 25 steps and 24 films with no errors, passes every check, makes a 15-page PDF, and its share zip opens from a fresh extract.

## Docs

| File | What it covers |
|---|---|
| `docs/outline-and-research.md` | The story, the time budget, research, and the rules for claims, numbers and names |
| `docs/engine.md` | Every attribute, key, URL option and the `window.stage` API; the theme variables |
| `docs/motion.md` | The timings and view-transition rules that held, and why |
| `docs/visual-design.md` | Sizes, contrast and layout for a room and a screen share |
| `docs/media.md` | Screenshots, app walkthroughs, recordings, clips, logos, photos, privacy |
| `docs/review.md` | The render-and-look loop, the checks, a fresh-eyes review, batch edits |
| `docs/present-share-archive.md` | Rehearsal, presenting from another computer, the share zip, the PDF, keeping the talk |
| `docs/pitfalls.md` | What went wrong, and the fix for each |

## Requirements

- Edge or Chrome to give the talk, and nothing else: no server, no build step, nothing loaded from the network.
- Node 22.12 or later for the tools, with puppeteer-core 25.19.0 (pinned in `package.json`), which drives the installed browser and downloads none.
- uv for the Python scripts. Each declares its own dependencies (Pillow, NumPy, PyMuPDF).

## Themes

A theme is a `theme.css` and the files it loads. It sets the fonts and the `--deck-*` colours, and may set the timings; any value it leaves out falls back to the engine's default (`docs/engine.md` lists them).

- `themes/plain`: Inter, one accent, neutral greys.
- `themes/ify`: the .ify design system's colour tokens and fonts, copied from `../design-system` when a talk starts. Its timings come from the design system's motion tokens; the top of its `theme.css` says which tier each one is.

## Changing the engine

The engine is `engine/stage.js`, `engine/stage.css` and `engine/presenter.js`, with no dependencies. After a change, start a scratch talk in each theme and run every check above. A talk keeps the copy it started with; to move one to a newer engine, copy the three files over and run its checks again.

`maintain/` rebuilds the starter's clip and screen recording.

## License

Apache 2.0 (`../LICENSE`). The fonts are under the SIL Open Font License: Inter in `themes/plain/fonts/OFL.txt`, and the .ify theme's families in each talk, beside their files.
