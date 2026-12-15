# Media

Screenshots, product walkthroughs, recordings, clips, logos, icons, fonts and photos: how each was brought in, kept honest and kept private.

## Contents

- Where media live
- Privacy first
- Screenshots
- Product walkthroughs
- Browser captures through a local inbox
- Screen recordings (GIF)
- Clips (MP4)
- Media still to come
- Logos, icons and fonts
- Photos of people
- Size limits and what goes in a repository

## Where media live

- `deck/assets/media/` holds only what the deck shows. Keep sources (raw captures, originals, frames) in the work folder's `inbox/`.
- Name files by slide and purpose (`walkthrough-new.png`, `run-1.mp4`), so a change request maps to a file.
- Keep a `SOURCES.md` beside any third-party file (logos, photos): where it came from and on what date.

## Privacy first

- Raw captures can show private chats, client names, people's faces and file names. They stay in `inbox/` and never leave the machine.
- A still or a recording that shows real people, projects or clients can be fine in an internal talk, with the presenters' approval. Confirm again before the deck is recorded, shared or hosted, and list each case in the talk's README.
- Mask in the file itself, never with an overlay in the deck: a blur for names and titles, a fill for a greeting, a paste from another frame where an admin view differs from what the audience would see. An overlay can be removed in the shared copy; a masked file cannot.
- Check every screenshot's title bar, header and tabs before it goes on a slide. One page header named the client of an event plan, and one application's title bar showed the model's name with the signed-in engineer's name beside it. Crop them off, and tell the presenters what you cropped.
- An administrator's account shows what most users don't have (extra services, admin-only controls). Check who sees each item before using a frame, and take out what the audience's own access would not show.

## Screenshots

- Take them from the real product, at native size, and crop to what the step is about. Never scale a screenshot up.
- Save as PNG; cut stills for a slide as JPEG at quality 92 with 4:4:4 chroma (no colour bleed on text).
- When a presenter's own screenshots arrive later, keep them unmodified and swap them in; keep the crops they replace until the talk is given.

## Product walkthroughs

Two ways to show a product step by step, both under the camera (`engine.md`):

1. **Rebuild the screen in HTML and CSS with fictional data.** The camera can zoom it at any scale and stay sharp, states hand over cleanly, and no private data exists to leak. The starter's walkthrough is a fictional app built this way. Best when the screen is simple or the product's own components can be reused.
2. **Frames of the real product, captured by script.** Truest to the product; masked in the files. Lessons from driving a real desktop application:
   - Bring the application to the front and check the window under the pointer before every scripted click: one click meant for the application once landed in a terminal.
   - A screen grab has no mouse pointer, so the deck draws its own.
   - The application may reopen the last conversation or project: start from a new one.
   - Never click anything that saves (a rating, a setting); hover instead, and close dialogs with Cancel.
   - Opening a menu can shift everything below it (a scrollbar appeared and moved the rows 15 px): compose a frame from two states if needed.
   - If scripted clicks are refused, sample the screen a few times a second while a person clicks through.
   - Launching the application may need a person at the keyboard: have them open it.

The pointer, ring and camera timings are in `motion.md`; the pointer's placement and zoom in `visual-design.md`.

## Browser captures through a local inbox

A browser-automation tool's own save-to-disk can write files somewhere you don't control. Instead, run `node tools/inbox-server.mjs` (port 47811 by default). It binds to 127.0.0.1 only, refuses requests from any other host or origin, and saves what a page posts into the work folder's `inbox/`. Open `http://127.0.0.1:47811/` in the browser and hand the screenshot to its file input (at scale 1, so the image keeps its pixels). Pages placed in `tools/pages/<name>.html` are served at `/<name>` with the same uploader, for collecting several images in one place. Keep `tools/pages/` local: such pages can hold people's details.

## Screen recordings (GIF)

- On a slide: `<img src="..." width="W" height="H" data-restart>`. The size attributes give the ratio before the file loads, so nothing jumps; `data-restart` starts it from the first frame each time its slide opens. A GIF loops when its loop count is 0 (`Image.open(f).info["loop"]` in Pillow).
- A full-window recording (about 1.73:1) beside a text column plays about 1215 px wide on a 1920 px slide. Wider needs the text out of the column.
- `node tools/check-recordings.mjs` (from `deck/`) confirms each one restarts when its slide comes back.
- **Shrinking one under a size limit**, with `uv run tools/shrink-gif.py <in> <out> [--max-bytes N] [--display-width W] [--resize] [--thin A-B,...] --measure`. Measured on two desktop recordings (1906 x 1106 px; 393 and 435 frames; 12.5 and 6.9 MB) that had to fit 5 MiB:
  - lossless optimisation (`gifsicle -O3`) reached only 11.4 and 6.0 MB, and lossless animated WebP 10.1 and 5.9 MB;
  - lossy WebP came out larger than the GIFs, and AVIF at a quality that kept text sharp was larger than GIF on a 60-frame sample;
  - gifsicle's lossy mode at the lowest level that fits won: the smaller file fitted at `--lossy=78`, full size, with a mean SSIM of 0.990 and a worst frame of 0.984;
  - the larger file fitted at full size only at `--lossy=100`, which speckled its video area. Dropping every other frame in three brief window animations (ten frames in all, each kept frame starting on time) and scaling to the width the slide shows let it fit at `--lossy=55`: SSIM 0.964, worst frame 0.940;
  - scaling to the displayed size alone made the files larger: resampled screen text compresses worse.

  Look at the result beside the original, in the deck, before using it, and record the settings and the scores in the talk's README.
- **Making a GIF from frames yourself** (a mock-up, a demo): give it exact colours. Pillow's `quantize(palette=...)` maps colours approximately: it turned a pure white background into (252, 252, 253) although white was in the palette, and a median-cut palette over all frames merged the large white and grey areas. What works: a palette of the 256 colours used most across all frames, and an exact nearest-colour mapping in NumPy:

  ```python
  from collections import Counter
  import numpy as np
  from PIL import Image

  counts = Counter()
  for f in frames:  # RGB PIL images
      counts.update(map(tuple, np.asarray(f).reshape(-1, 3)))
  PAL = np.array([c for c, _ in counts.most_common(256)], dtype=np.int32)
  flat = PAL.astype(np.uint8).ravel().tolist() + [0] * (768 - PAL.size)

  def to_palette(img):
      a = np.asarray(img, dtype=np.int32).reshape(-1, 3)
      uniq, inv = np.unique(a, axis=0, return_inverse=True)
      nearest = ((uniq[:, None, :] - PAL[None, :, :]) ** 2).sum(-1).argmin(1).astype(np.uint8)
      p = Image.fromarray(nearest[inv.ravel()].reshape(img.height, img.width), mode="P")
      p.putpalette(flat)
      return p

  out = [to_palette(f) for f in frames]
  out[0].save("demo.gif", save_all=True, append_images=out[1:], duration=durations,
              loop=0, optimize=False, disposal=1)
  ```

## Clips (MP4)

- **Format:** 1920 x 1080, H.264, no audio, with the index at the start of the file (often called "faststart" or "moov first"), so it starts at once from a local file.
- **On a slide:** `<video src="..." poster="..." muted playsinline data-autoplay>`. The poster is the clip's first frame, usually its title card. Videos play only on their own slide and rewind on entry (`engine.md`).
- **A run with a clip takes two slides:** the run's text beside two stills cut from the clip, then the clip full screen at its own size on a black slide (`.slide.clip`, `data-chrome="clip"` hides the footer). The clip slide carries the run's morph name, so the run's media grows into the clip and the clip closes back into it. The clip does not loop: it ends on its last frame.
- **Stills from a clip without ffmpeg:** `node tools/clip-stills.mjs <out folder> clip.mp4:0,4.5,9` seeks the video in the browser and saves each frame at native size as lossless PNG. Cut posters and stills from those, never from a scaled screenshot.
- **Making a clip without ffmpeg:** draw it on a canvas and record it with the browser's `MediaRecorder` from `canvas.captureStream(30)`. Current Edge and Chrome record `video/mp4;codecs=avc1.640028` (H.264); the file has a duration and a full seekable range, and replays after a seek. MediaRecorder's WebM (VP8 or VP9) has no duration until it has played through once, so prefer MP4. Check `MediaRecorder.isTypeSupported(...)` first, and play the result back once before using it.
- `node tools/check-clips.mjs` (from `deck/`) plays each clip as the talk reaches it: it decodes, it runs, and it stops when the deck moves on.

## Media still to come

- A `<video>` whose file is missing, with a poster, shows the poster as a still tagged "Clip to come" (`deck.js` marks the slot with `data-clip`, and `check-clips` fails it, so it is never forgotten). Captures log a load error for the missing file until it is restored: the one expected error, and `make-zip.py` refuses to build without the clip.
- A `.media.slot-only` element with a `data-placeholder` and no `<img>` shows a labelled empty slot without a console error. The file drops in by adding the `<img>` and removing `slot-only`. An `<img>` whose file is missing would log an error on every capture.

## Logos, icons and fonts

- **Logos** come from the vendor's own site or brand page, or from the organization's brand folder. Record each one's source. Before using a downloaded file, check it: a real image (its first bytes match the format), and an SVG with no script and no outside references.
- **Icons** come from the product's own icon set, as SVG paths, so the deck speaks the product's visual language.
- **Fonts** ship inside the deck, with their licence (the plain theme's Inter is under the SIL Open Font License, in `assets/theme/OFL.txt`; the .ify theme's fonts carry theirs in `assets/theme/fonts/`). Nothing loads from the internet: the deck must open offline. `check-open` confirms the font loaded.

## Photos of people

Photos come from the people themselves or a directory they appear in, with the presenters' approval. Crop them alike (`visual-design.md`), keep their colours, and collect them in the work folder through the local inbox. Keep any page that lists people's details local.

## Size limits and what goes in a repository

- If the talk is archived in a repository, keep videos and any file over the repository's limit out of it. List each in the talk's README with its size and SHA-256, and say where the shared copy lives.
- A recording can be shrunk to fit instead (above), with the method and the scores in the README.
