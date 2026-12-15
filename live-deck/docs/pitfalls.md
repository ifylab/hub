# Pitfalls

Each of these happened while building a real talk. The symptom comes first, so you can find yours.

## Contents

- Rendering and review
- CSS and the engine
- Motion
- Content and change requests
- Media
- Tools, files and the environment
- Sharing

## Rendering and review

- **A render you read earlier is gone.** Every capture clears `out/`, including `--only` and `--no-steps` runs. Copy a render before a reviewer works from it, and re-render a step before reading it again.
- **Pixels changed and the deck didn't.** A browser update (158 to 159) changed 29 of 92 step renders. Compare renders from the same browser build; `report.json` names it.
- **The films never show the click ring, or show it at random.** Rings and loops run on real-time timers, while films seek paused animations. Only a live run shows their timing (`review.md`).
- **A reviewer's finding points at the wrong line.** Its line numbers went stale as you edited. Map each finding to the current file by its content.

## CSS and the engine

- **The whole stage sits 432 px down.** A deck rule named like an engine class (`.ready`, for a "Ready to use today" block) styled the page itself. Name the deck's classes by slide or purpose, and check a new name against `stage.js` and `presenter.js`.
- **An element sits in the wrong place on one slide only.** A shared base rule (`.media { position: relative }`) came after the slide's own rule of the same specificity, and won. Put shared base rules before the layout rules in `deck.css`.
- **A named element is hidden in every transition but fine at rest.** It is a named child of a named group (a URL inside a pill in the footer), and the group's fill covers it. Give the child its own, higher z-index.
- **An element shown on a plain step appears without its rise.** On a plain step only elements whose visibility changes, and that carry `data-enter`, get the entrance. Give each entering child its own `data-at` and `data-enter`, not just its container.
- **`text-wrap: balance` does nothing.** It acts only on a block container; an inline span after a block title ignores it. Make the span `display: block`.
- **A missing image logs a console error on every capture.** Use a `.media.slot-only` slot with a `data-placeholder` until the file arrives (`media.md`).

## Motion

- **The old slide lingers behind the new one.** The browser's default fades unpaired elements over the whole move. The engine's own exit rules fix it; a deck rule that overrides `::view-transition-old(*)` can bring it back.
- **One card arrives late after the cover's iris.** It is named (for a morph) while the cards around it are not, and named entrances wait for the iris. Give the container and the named card the same entrance (`motion.md`).
- **A sibling paints over a card that grows past it.** Every card was named, and groups paint in document order. Name only the growing card.
- **Two titles print over each other.** Give titles `data-enter="heading"`; when a morph flies through a title, give the title `data-delay="5"`.
- **A morphing title jumps.** It has one line at one end and two at the other. Keep the line count equal.
- **An element vanishes in one frame.** It is named and has a 0 x 0 box. Give it a size.
- **Text arrives before its card.** The card travels far; delay its loose text (`data-enter="fade" data-delay="5"`).
- **A grow seems to start mid-slide.** The old face is transparent (a hotspot), and the 160 ms swap leaves the box half clear while it moves fastest. Make the new face opaque from its first frame.
- **A one-off rule changed the way back too.** It was scoped with `from-<id>` alone. Scope it with both `from-<id>` and `to-<id>`.
- **Two layouts print at once in a product screen.** The states cross-faded. Hand them over in sequence (out in 160 ms, in after 140 ms), including on a loop's wrap.
- **A block that replaces another shows both.** In a view transition, the outgoing block cross-fades over the incoming one. Make that step plain.
- **`data-crisp` text still blurs, or changes colour abruptly.** Crisp applies only when the colour is the same at both ends.
- **Every morph is a cut on the presenting computer.** Its animation effects are off. Turn them on, or open with `?motion`.

## Content and change requests

- **"Slide 14" is the wrong slide.** The person's copy is older, or slides moved. Map a change by its content, and say the mapping.
- **"Slides 45 and 46" are one slide.** A step that replaces the content looks like a new slide. Go by their picture, or ask.
- **A cut slide comes back.** Keep its markup, builder and CSS until the talk is given, and restore both halves of any morph pair the cut broke (and the delay on a growing card's loose text).
- **Reordering steps broke a walkthrough.** Every step key after the move shifts: `data-at`, `data-until`, `data-only`, `data-plain`, the camera's `data-zoom` and `data-ring`, the pointer's per-step positions, the states, and the notes' `data-step`. Render the slide and its films before the full capture.
- **A line moved to another slide.** Both slides' `data-steps` change, and so do the notes' keys; the line's note moves with it. Render both slides and their films: what leaves with the line can change.
- **A name is spelled two ways.** Use the written record's spelling and say so; flag names you could not check.
- **A name appears where it shouldn't, and the check passed.** The name is written by a script (`deck.js`), so it never appears in `index.html`. Check the rendered page, and make each name builder declare its slides (`review.md`).
- **Someone else's slide has a wrong claim.** Correct the wording on your slide, never their original, and say why.

## Media

- **A screenshot names a client.** The title bar, a page header or a tab did. Crop before use, and say what you cropped.
- **A frame shows admin-only features.** It was captured from an administrator's account. Take out what the audience would not see.
- **A GIF's white turned off-white.** Pillow's palette mapping is approximate. Map colours exactly (`media.md`).
- **A recorded WebM has no duration.** MediaRecorder's WebM lacks it until played through. Record MP4 (H.264) instead.
- **A recording shows ghost text in the PDF in Chrome's viewer.** The image carried a colour profile, and PDFium drew it in 52 levels per channel. `make-pdf.py` marks images plain RGB.
- **A clip shows "Clip to come".** Its file is missing (kept outside the repository, say). Restore it; `check-clips` fails until then.

## Tools, files and the environment

- **A script's quotes or backslashes came out wrong.** It was written inside a shell heredoc. Write scripts as files.
- **A file's line endings changed.** Python's default text reading and writing turn CRLF into LF. Read and write bytes, or keep `newline=""`; check a file's endings before a scripted edit.
- **A batch half-applied.** A script saved each file in turn, and the second edit failed. Compute every file first and write nothing unless every edit matched.
- **A tool opened `index.html#slide/2` and got the previous state.** Changing only the hash does not reload the page. Load `about:blank` first.
- **An absolute Windows path fails as a Node import.** ES module imports need a `file:///C:/...` URL.
- **A scripted click landed in the wrong window.** Check the window under the point before every click.

## Sharing

- **The shared copy plays no clips.** They were kept elsewhere and not restored before the zip was built. `make-zip.py` refuses while a clip is missing.
- **The deck opened from inside the zip is unstyled and doesn't move.** Opened from inside a zip, `index.html` runs without the files beside it. Extract the zip first (its note says so).
- **A PDF page shows something private.** A page shows the slide's last state, including a recording's last frame. Read every page before sending.
