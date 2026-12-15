# Review: render, look, fresh eyes, apply

Every round of changes, however small, goes through the same loop. It is what makes a deck reliable in front of a room: a render is evidence; reasoning about CSS is not.

## Contents

- 1. Render
- 2. Look
- 3. Fresh eyes
- 4. Apply in batches
- The checks
- A check for a rule of your own
- What only a live run shows
- Reporting a round to the presenters

## 1. Render

From `deck/`:

```
node tools/capture.mjs                      # everything
node tools/capture.mjs --only agenda,part-1 # these slides, and every transition that touches them
node tools/capture.mjs --no-films           # steps only (fast)
node tools/capture.mjs --no-steps           # films only
```

It writes:

- `out/steps/NN-<slide>-<step>.png`: every step at rest, rendered in `?static` (no motion; counters at their end);
- `out/steps.png`: every step on one contact sheet;
- `out/films/NN-<from>-to-<to>.png`: each transition as a filmstrip, with every animation paused and seeked to 0, 100, 200, 320, 440, 580, 760 and 1100 ms;
- `out/report.json`: the browser's version, console errors, failed view transitions (`vtFailures`), and the animations caught in each film.

Rules:

- **Every run clears `out/`**, `--only` and `--no-steps` runs included. Copy a render you want to keep (`review/render-<date>/` in the work folder) before a reviewer works from it, and re-render a step before reading it again.
- **Compare renders made on the same browser build.** One browser update changed the pixels of 29 of 92 steps with the deck unchanged. `report.json` names the build.
- **Read `report.json` every time.** An error there is a fault even when every image looks right: a missing file, a failed transition.

## 2. Look

Read every changed step and every changed film as an image. Most motion faults are visible only in films: a card arriving late, a title printing over another, text arriving before its card, two layouts at once, an element vanishing in one frame.

To see several at once, from `<talk>/`:

```
uv run tools/sheet.py deck/out/steps sheet.png [columns] [thumb width]  # a labelled contact sheet of a folder
uv run tools/tile.py pair.png a.png b.png                               # two columns at half size
uv run tools/vstack.py films.png deck/out/films/02-*.png deck/out/films/03-*.png  # films stacked
```

When a film looks wrong, find the rule in `motion.md` before changing anything, change one thing, and re-film just that slide (`--only`).

## 3. Fresh eyes

Once the deck holds together, and again before the talk, ask someone who has not seen the work to review it. Brief them with:

- **Give them a frozen render** (a copied `out/`), the deck's source, the brand rules, the outline and the decisions not to reopen (names, content calls, placeholders).
- **Ask for one report**: the top fixes ranked by their effect on the room; changes to the system (CSS, engine) with exact code; findings per slide and step; a verdict for every film; what to keep; content notes as suggestions only.
- **The reviewer edits nothing** and does not re-render: the frozen render is the evidence.

When the report comes back:

- **Check the report's claims against the engine before applying them.** Its line numbers go stale as you edit: map each finding to the current file. (One reviewer's analysis of view-transition specificity held; check anyway.)
- Apply the safe fixes, re-film what they touch, and **log what you defer and why** in `HANDOFF.md`.
- A long talk had one pass on content and fresh eyes and a later one on visual design and motion. Split the brief that way when one reviewer cannot hold both.

## 4. Apply in batches

One script per batch of changes. Save it as a file rather than typing it into a shell heredoc, where quoting and escapes change what you wrote.

```python
from pathlib import Path

EDITS = {  # file -> [(old, new), ...]; each old must occur exactly once
    "deck/index.html": [('data-steps="3"', 'data-steps="4"')],
    "deck/deck.css": [(".agenda-card {\n  gap: 24px;", ".agenda-card {\n  gap: 32px;")],
}

out, bad = {}, []
for name, pairs in EDITS.items():
    raw = Path(name).read_bytes().decode("utf-8")
    crlf = "\r\n" in raw
    text = raw.replace("\r\n", "\n")
    for old, new in pairs:
        n = text.count(old)
        if n != 1:
            bad.append(f"{name}: {n} matches for {old[:40]!r}")
        text = text.replace(old, new)
    out[name] = text.replace("\n", "\r\n") if crlf else text
if bad:
    raise SystemExit("nothing written:\n" + "\n".join(bad))
for name, text in out.items():
    Path(name).write_bytes(text.encode("utf-8"))  # bytes: keeps the line endings as computed
    print("edited", name)
```

- **Exactly once, all or nothing.** A replacement that matches twice or not at all stops the whole batch before anything is written, so a half-applied batch never exists.
- **Keep each file's line endings.** Reading and writing text in Python with default settings turns CRLF into LF; the script above reads and writes bytes.
- **Keep a copy of the files a batch replaces** until the batch has been filmed.
- After a batch, re-film what it touched; at the end of a round, run a full capture and read the contact sheet.

## The checks

All run from `deck/`. They drive a headless browser through `tools/browser.mjs`.

| Check | What it shows | Result |
|---|---|---|
| `node tools/capture.mjs` | Every step and every transition, as images, with errors | `out/`; read the images and `report.json` |
| `node tools/check-open.mjs` | The deck opens as a person opens it (plain browser, `file://`, no test flags): the theme's fonts load from the deck's own files, the keys move it, the presenter window drives it; on a computer that asks for reduced motion, steps cut and the presenter window warns, and `?motion` brings the morphs back | JSON to read: `fontsOk: true`, `motionOk: true`, empty `errors`; exits 1 otherwise |
| `node tools/check-loops.mjs` | Each self-playing slide loops on its own, Space leaves it, Left comes back to its first step, the presenter window shows its notes | JSON to read, plus frames in `out/loops/`; `leftSlide` must be false |
| `node tools/film-wraps.mjs` | Each loop's wrap, from its last step back to its first | frames in `out/wraps/` to read |
| `node tools/check-recordings.mjs` | Each GIF marked `data-restart` starts again from its first frame when its slide comes back | exits 1 on a failure |
| `node tools/check-clips.mjs` | Each clip decodes and plays as the talk reaches it, and stops when the deck moves on; a missing clip fails | exits 1 on a failure |
| `node tools/export-pdf.mjs`, then `uv run ../tools/make-pdf.py <out.pdf>` | The PDF: each page against the browser's screenshot of the same state | fails a page whose worst 8 x 8 block differs by more than 32 levels |

The starter passes all of them; keep it that way as the talk grows.

## A check for a rule of your own

When the people giving the talk set a rule that a person could break without noticing, write a check for it, so it holds through every later edit. The example that earned its place: "names appear only on the cover and the people slide, notes included".

- Read the people from the deck's own data (`deck.js`), not from a copy of the list.
- Search every slide's text, attributes and notes (the rendered page, not `index.html`: names that a builder writes never appear in the HTML source).
- Make each builder that writes names declare the slides it may run on, and fail a builder found anywhere else.
- Exit 1 on a find, with the slide and the text.
- Prove it once: plant a name in a copy of the deck and watch the check catch it.
- Know its limits: it cannot read images. Check stills and recordings by eye.

## What only a live run shows

Films seek paused animations; timers keep real time. Test these by hand in the browser, on the presenting computer if you can:

- click rings and loop timing;
- two quick presses in a row, and leaving a slide in the middle of a step;
- the presenter window driving the deck, and the clicker;
- the deck with the operating system's animation effects on and off.

## Reporting a round to the presenters

Tell the presenters, briefly:

- what changed, by slide id and step;
- which renders and films you read;
- which checks ran, when, and their results; a check you did not run is "not run", never "passed";
- what you deferred, and why;
- anything that needs their decision, last, in its own paragraph.
