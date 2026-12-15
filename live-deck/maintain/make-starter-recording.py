# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2", "pillow>=12"]
# ///
"""Draws the starter deck's sample screen recording, assets/media/recording.gif: a made-up
chat in which a request is sent and an answer arrives line by line, 960 x 540, about 8 s,
looping, with its last frame held 3 s. Every frame shares one palette, so the GIF stays small.

Usage: uv run maintain/make-starter-recording.py   (from hub/live-deck)
Needs Pillow with FreeType (it reads the deck's own Inter font) and NumPy.
"""
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PKG = Path(__file__).resolve().parent.parent
DECK = PKG / "starter"
FONT = PKG / "themes" / "plain" / "fonts" / "InterVariable.woff2"
OUT = DECK / "assets" / "media" / "recording.gif"

W, H = 960, 540
BG, PANEL, INK, MUTED, EDGE, ACCENT = "#ffffff", "#f3f5f8", "#1f2937", "#5b6675", "#d5dbe3", "#1d4ed8"


def font(size, weight):
    f = ImageFont.truetype(str(FONT), size)
    f.set_variation_by_axes([min(32, max(14, size)), weight])  # optical size, weight
    return f


F_TITLE, F_TEXT, F_BOLD, F_SMALL = font(20, 650), font(19, 400), font(19, 600), font(16, 500)
REQUEST = "Summarize the site visit notes in five points"
ANSWER = [
    ("Five points from the notes:", F_BOLD),
    ("1. The visit took two hours.", F_TEXT),
    ("2. Three rooms were checked.", F_TEXT),
    ("3. Two items need a follow-up.", F_TEXT),
    ("4. The photos are in the shared folder.", F_TEXT),
    ("5. The next visit is in four weeks.", F_TEXT),
]


def frame(sent, status_dots, lines, chip):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 56), fill=PANEL)
    d.line((0, 56, W, 56), fill=EDGE, width=1)
    d.text((28, 17), "Assistant", font=F_TITLE, fill=INK)
    # The composer: the request waits there until it is sent.
    d.rounded_rectangle((28, H - 76, W - 28, H - 24), radius=12, outline=EDGE, width=2, fill=BG)
    if not sent:
        d.text((48, H - 62), REQUEST, font=F_TEXT, fill=INK)
    d.rounded_rectangle((W - 120, H - 68, W - 36, H - 32), radius=8, fill=ACCENT)
    d.text((W - 98, H - 61), "Send", font=F_BOLD, fill="#ffffff")
    if sent:
        tw = d.textlength(REQUEST, font=F_TEXT)
        x0 = W - 28 - tw - 36
        d.rounded_rectangle((x0, 80, W - 28, 126), radius=14, fill=ACCENT)
        d.text((x0 + 18, 92), REQUEST, font=F_TEXT, fill="#ffffff")
    if status_dots is not None:
        d.text((28, 150), "Reading notes.docx" + "." * status_dots, font=F_SMALL, fill=MUTED)
    y = 150
    for text, f in ANSWER[:lines]:
        d.text((28, y), text, font=f, fill=INK)
        y += 36
    if chip:
        cw = d.textlength("notes.docx", font=F_SMALL) + 28
        d.rounded_rectangle((28, y + 8, 28 + cw, y + 40), radius=16, outline=EDGE, width=2, fill=PANEL)
        d.text((42, y + 14), "notes.docx", font=F_SMALL, fill=MUTED)
    return im


frames, durations = [], []


def add(im, ms):
    frames.append(im)
    durations.append(ms)


add(frame(False, None, 0, False), 900)
add(frame(True, None, 0, False), 400)
for _ in range(2):
    for dots in (1, 2, 3):
        add(frame(True, dots, 0, False), 250)
for n in range(1, len(ANSWER) + 1):
    add(frame(True, None, n, False), 350)
add(frame(True, None, len(ANSWER), True), 3000)  # the result holds before the loop starts again

# One palette for every frame, with no dithering: the 256 colours that cover the most pixels
# across all frames. The flat colours (white, the header's grey, the accent) stay exact; the
# rarer edge shades of text go to their nearest kept colour. A median cut merged the white
# and the grey into one averaged colour.
counts = Counter()
for f in frames:
    for n, c in f.getcolors(1 << 20):
        counts[c] += n
colours = [c for c, _ in counts.most_common(256)]
flat = [v for c in colours for v in c]
PAL = np.array(colours, dtype=np.int32)


def to_palette(img):
    # Exact nearest-colour mapping. Pillow's quantize(palette=...) looks colours up in a
    # coarse cube, and it sent pure white to a near-white entry although white is entry 0.
    a = np.asarray(img, dtype=np.int32).reshape(-1, 3)
    uniq, inv = np.unique(a, axis=0, return_inverse=True)
    nearest = ((uniq[:, None, :] - PAL[None, :, :]) ** 2).sum(-1).argmin(1).astype(np.uint8)
    p = Image.fromarray(nearest[inv.ravel()].reshape(img.height, img.width), mode="P")
    p.putpalette(flat)
    return p


paletted = [to_palette(f) for f in frames]
OUT.parent.mkdir(parents=True, exist_ok=True)
paletted[0].save(OUT, save_all=True, append_images=paletted[1:], duration=durations, loop=0, optimize=False, disposal=1)
check = Image.open(OUT)
print(OUT.relative_to(PKG), f"{OUT.stat().st_size} bytes, {check.n_frames} frames, {sum(durations) / 1000} s")
