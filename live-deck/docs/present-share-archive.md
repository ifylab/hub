# Present, share, archive

## Contents

- The week of the talk
- On the day
- A copy to share
- A PDF
- Keeping the talk afterwards

## The week of the talk

- **After the last change, run every check** (`review.md`) with a full capture. Changes can come up to the last hour (one talk's cut slide came back on the morning of the talk), so keep the checks quick to rerun.
- **Rehearse on the presenting computer, with the clicker,** the day before. Open the deck from a local folder, never from inside a zip, and step through every slide.
- **Motion.** With the operating system's animation effects off, every morph becomes a cut. On Windows the setting is Settings, Accessibility, Visual effects, Animation effects; on a Mac, Reduce motion in System Settings, Accessibility, Display. Turn the effects on, or open the deck as `index.html?motion`. The presenter window warns when motion is off.
- **Screen shares** show the slide at about a third of its size and drop frames. The sizes in `visual-design.md` allow for that; look at one slide through the share once if you can.
- **Privacy, once more.** Before the deck is recorded, shared or hosted, confirm with the presenters every real name, client, project or private item it shows, and list each case in the talk's README.
- **Several presenters:** agree who drives the deck at each hand-over. The notes carry the cues ("[Hand back.]").

## Presenting from another computer

When the deck runs on a computer other than the one it was built on, such as a company laptop:

1. **Bring the share zip**, not the work folder (`make-zip.py`, below). Copy it to the laptop's own disk.
2. **Unblock it before extracting** if Windows flags files from another computer: right-click the zip, Properties, tick Unblock, OK. Then extract it (right-click, Extract All).
3. **Open `index.html` in Edge or Chrome** from the extracted folder. The slides show in the deck's own fonts; a system font such as Segoe UI means the `assets/` folder is missing.
4. **Check motion.** Step through a morph. If it cuts, company settings may have turned animation effects off: add `?motion` to the address and press Enter.
5. **Two screens.** Drag the deck's window to the projector and press F; press S and keep the presenter window on the laptop. If it opens behind, bring it forward with Alt+Tab.
6. **The clicker and the keys.** Step forward and back once with the clicker; B or . blacks the screen; a slide number then Enter jumps.

Do this the day before, on that computer, as part of the rehearsal.

## On the day

- Open `deck/index.html` in Edge or Chrome. F is full screen. S opens the presenter window: put it on the presenter's screen, with the notes, the timer, the clock and what comes next.
- Space, the arrows or the clicker move one step; a slide number then Enter jumps to it; B or . blacks the screen for a discussion; Home and End go to the first and last slide.
- A self-playing slide plays on its own: one press leaves it.
- Know your way out if something misbehaves: B blacks the screen while you recover, and a slide number then Enter jumps past the trouble.

## A copy to share

From `<talk>/`:

```
uv run tools/make-zip.py <out.zip> --name "<the talk, the event, the date>"
```

It builds the deck alone, its seven files (`index.html`, `theme.css`, `deck.css`, `deck.js` and the engine's three) and `assets/`, without `out/`, `tools/` or any `.md` file, under one top folder named from `--name`, with a `HOW TO OPEN.txt`. Clips and images are stored as they are; text files are compressed. It refuses to build while a clip that `index.html` names is missing, and tests the zip at the end.

- Restore any clips and originals kept elsewhere into `deck/` first.
- Write the zip outside any repository: with clips it runs to tens of megabytes.
- Keep it where the team can reach it, such as a team shared folder rather than one person's own drive, and say in the talk's README where it is.
- Open the zip on another computer once: extract it, open `index.html`, step through a few slides.
- Sharing the deck is the presenters' decision: never upload, post or send it without their explicit OK.

## A PDF

When an organizer hosts the talk as a PDF: one page per slide, at its last step, with the text kept as text.

From `<talk>/`:

```
node deck/tools/export-pdf.mjs [--deck <another copy of the deck>] [--only <id>,<id>]
uv run tools/make-pdf.py <out.pdf> [--title "<title>"]
```

- `export-pdf.mjs` prints each slide in the engine's `?static` mode at its last step, as a 13.33 x 7.5 in page, and saves the browser's screenshot of the same state beside it. Each GIF shows its last frame at full size; each clip shows its poster (or its first frame when it has none). `--deck` prints another copy, such as the shared copy with its clips and original recordings, while still writing the pages here.
- `make-pdf.py` joins the pages, draws each back at 1920 x 1080 with MuPDF and compares it with the screenshot, allowing text to sit 2 pixels apart; a page fails when any 8 x 8 block differs by more than 32 levels on average. On the deck it was made for, real pages reached 24 and a 16-pixel element taken out of a page scored 43 or more. It also drops links and sets the title from the deck's `<title>`.
- **Images in plain RGB.** The browser tags each image with a colour profile, and PDFium, the engine of Chrome's PDF viewer, draws a tagged image of 210,912 pixels or more in 52 levels per channel instead of 256. On a screen recording's last frame, that rounding turned faint leftovers of an earlier screen into readable ghost text. `make-pdf.py` marks every image plain RGB and fails if a profile is left.
- **What a page shows** is the slide's last state: where a later step replaces an earlier one (a walkthrough, a cover with a second step), only the last is on the page. Say so to whoever hosts it, and check that nothing on a last frame is private.
- **Read every page** before sending it, in the viewer the audience will use. Keep the PDF outside any repository, and record its size and SHA-256 in the talk's README.

## Keeping the talk afterwards

Once the talk is given, keep it as it was presented, wherever the team keeps such things (a repository folder, a shared drive):

1. **Copy the deck as presented**, with only the media it uses, its tools, `OUTLINE.md` and the research notes (as `sources/`). Leave behind raw captures, capture pages, reviewer reports, renders and scratch scripts.
2. **Clean it:** no machine paths in any file, no private details, nothing the team's rules forbid.
3. **Keep large files out of a repository:** list each one in the README with its size and SHA-256, and say where the copy is kept. A recording can be shrunk to fit instead (`media.md`).
4. **Add a preview:** the final capture's contact sheet (`out/steps.png`) as `preview.png`.
5. **Write the talk's README:** the talk and how to open it (and how to put back the files kept elsewhere); the slide map; the media kept elsewhere; what the talk showed beyond the usual rules and who decided; the PDF, if one was made; the checks run from the kept copy, with their date and results.
6. **Run the checks from the kept copy**, not from the work folder, to prove the copy is whole.
7. **Fold the lessons in.** Move what `METHOD.md` taught into the team's guide or these docs, so the next talk starts from them and not from a work folder that will be deleted.
