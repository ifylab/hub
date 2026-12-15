# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pymupdf>=1.27", "numpy>=2", "pillow>=12"]
# ///
# Joins the pages deck/tools/export-pdf.mjs printed (deck/out/pdf/) into the deck's PDF, one
# page per slide at its last step, and checks every page: drawn back at 1920 x 1080, it is
# compared with the browser's screenshot of the same state. The two renderers place text up
# to 2 pixels apart, so each pixel is matched against the screenshot within 2 pixels, and a
# page fails when any 8 x 8 block still differs by more than LIMIT levels on average. On the
# deck this was made for, real pages reached 24; a 16-pixel element taken out of a page
# scored 43 or more.
# The PDF carries no links: links in the slides (placeholders in product screens, say) are
# dropped.
# Its images are marked DeviceRGB, as the page's own colours already are. The browser tags
# each image with an sRGB profile, and PDFium, the engine of Chrome's PDF viewer, draws a
# tagged image of 210,912 pixels or more in 52 levels per channel instead of 256. A screen
# recording's frame can hold faint leftovers one level from the background (recorders often
# redraw only pixels that changed by more than a few levels); that rounding puts them five
# levels apart, and they read as ghost text.
# Usage, from the talk's folder: uv run tools/make-pdf.py <out.pdf> [--title "<title>"]
#   The title (the PDF's metadata) defaults to the deck's <title>.
# uv run reads its dependencies (PyMuPDF, NumPy, Pillow) from the header above. Keep the PDF outside any repository:
# with recordings in it, it runs to megabytes.
import html
import json
import os
import re
import sys

import pymupdf as fitz
import numpy as np
from PIL import Image

TALK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = os.path.join(TALK, "deck", "out", "pdf")
LIMIT = 32
W, H, B, SHIFT = 1920, 1080, 8, 2


def difference(drawn, shot):
    """Per pixel, the smallest difference from the screenshot moved by up to SHIFT pixels."""
    pad = np.pad(shot, ((SHIFT, SHIFT), (SHIFT, SHIFT), (0, 0)), mode="edge")
    best = None
    for dy in range(-SHIFT, SHIFT + 1):
        for dx in range(-SHIFT, SHIFT + 1):
            moved = pad[SHIFT + dy : SHIFT + dy + H, SHIFT + dx : SHIFT + dx + W]
            d = np.abs(drawn - moved).max(axis=2)
            best = d if best is None else np.minimum(best, d)
    return best


def plain_rgb(doc, page):
    """Marks the page's three-channel ICC images DeviceRGB; returns how many."""
    marked = 0
    for image in page.get_images(full=True):
        kind, space = doc.xref_get_key(image[0], "ColorSpace")
        if kind == "array" and space.startswith("[/ICCBased") and doc.xref_get_key(int(space.split()[1]), "N")[1] == "3":
            doc.xref_set_key(image[0], "ColorSpace", "/DeviceRGB")
            marked += 1
    return marked


args = sys.argv[1:]
title = None
if "--title" in args:
    k = args.index("--title")
    title = args[k + 1] if k + 1 < len(args) else sys.exit("--title needs a value")
    del args[k:k + 2]
if len(args) != 1:
    sys.exit('usage: uv run tools/make-pdf.py <out.pdf> [--title "<title>"]')
OUT = args[0]
if title is None:
    with open(os.path.join(TALK, "deck", "index.html"), encoding="utf-8") as f:
        m = re.search(r"<title>(.*?)</title>", f.read(), re.S)
    title = html.unescape(m.group(1).strip()) if m else "Slides"
if os.path.exists(OUT):
    sys.exit(f"{OUT} exists; remove it first")
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
with open(os.path.join(PAGES, "pages.json"), encoding="utf-8") as f:
    report = json.load(f)
if report["errors"]:
    sys.exit("export-pdf.mjs reported console errors: " + "; ".join(report["errors"][:5]))

doc = fitz.open()
rows = []
marked = 0
for p in report["pages"]:
    with fitz.open(os.path.join(PAGES, p["file"] + ".pdf")) as one:
        if one.page_count != 1:
            sys.exit(f"{p['file']}.pdf has {one.page_count} pages, not 1")
        doc.insert_pdf(one, links=False, annots=False)
    page = doc[-1]
    marked += plain_rgb(doc, page)
    pix = page.get_pixmap(matrix=fitz.Matrix(W / page.rect.width, H / page.rect.height), alpha=False)
    drawn = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].astype(np.int16)
    shot = np.asarray(Image.open(os.path.join(PAGES, p["file"] + ".png")).convert("RGB"), dtype=np.int16)
    if drawn.shape != shot.shape:
        sys.exit(f"{p['file']}: page drawn at {drawn.shape[1]} x {drawn.shape[0]}, screenshot {shot.shape[1]} x {shot.shape[0]}")
    diff = difference(drawn, shot)
    worst = diff.reshape(H // B, B, W // B, B).mean(axis=(1, 3)).max()
    words = len(page.get_text().split())
    rows.append((p["n"], p["id"], float(np.mean(diff > 48) * 100), float(worst), words))

doc.set_metadata({"title": title})
doc.save(OUT, garbage=4, deflate=True)

print(f"{'#':>3}  {'slide':20} {'px >48':>7} {'worst block':>11} {'words':>6}")
for n, sid, share, worst, words in rows:
    print(f"{n:3d}  {sid:20} {share:6.2f}% {worst:11.1f} {words:6d}{'  FAIL' if worst > LIMIT else ''}")
with fitz.open(OUT) as done:
    links = sum(len(pg.get_links()) for pg in done)
    sizes = {(round(pg.rect.width), round(pg.rect.height)) for pg in done}
    icc = sum(1 for x in range(1, done.xref_length()) if "/ICCBased" in done.xref_object(x, compressed=True))
    print(f"{OUT}: {done.page_count} pages, page size {sizes} pt, {links} links, {marked} images marked DeviceRGB, {icc} ICC references left")
    print(f"{os.path.getsize(OUT):,} bytes, made in {report['browser']}")
failed = [r for r in rows if r[3] > LIMIT]
if failed:
    sys.exit(f"{len(failed)} pages differ from their screenshots: " + ", ".join(r[1] for r in failed))
if icc:
    sys.exit(f"{icc} objects still use an ICC profile, which PDFium may draw in 52 levels: extend plain_rgb")
