# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
# Builds the copy of the deck to share: one zip with only what the deck needs to run
# (no out/, tools/ or notes), under one top folder, plus a short how-to-open note.
# Clips and images are stored as they are; text files are compressed.
# Usage, from the talk's folder:
#   uv run tools/make-zip.py <out.zip> --name "<the talk, the event, the date>"
# Restore the clips first (the talk's README.md). Keep the zip outside any repository: with
# clips it runs to tens of megabytes.
import os
import re
import sys
import zipfile

DECK = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "deck").replace("\\", "/") + "/"
args = sys.argv[1:]
NAME = None
if "--name" in args:
    k = args.index("--name")
    NAME = args[k + 1] if k + 1 < len(args) else None
    del args[k:k + 2]
if len(args) != 1 or not NAME:
    sys.exit('usage: uv run tools/make-zip.py <out.zip> --name "<the talk, the event, the date>"')
OUT = args[0]
TOP = (re.sub(r"[^A-Za-z0-9]+", "-", NAME).strip("-") or "talk") + "-deck/"
FILES = ["index.html", "theme.css", "deck.css", "deck.js", "stage.js", "stage.css", "presenter.js"]
STORED = (".mp4", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".woff2")
HOW = NAME + """

1. Extract the zip (on Windows: right-click it, Extract All) and open the extracted folder.
   It does not run from inside the zip. If Windows says the files came from another
   computer, right-click the zip, choose Properties, tick Unblock, then extract it again.
2. Open index.html in Microsoft Edge or Google Chrome (right-click it, Open with).
3. Space or the right arrow moves one step; the left arrow goes back.
   F is full screen. S opens the presenter window with the speaker notes.
   A slide number then Enter jumps to that slide.
4. If nothing moves between slides, the computer's animation effects are off
   (on Windows: Settings, Accessibility, Visual effects; on a Mac: Reduce motion in
   System Settings, Accessibility, Display): add ?motion to the end of the address
   and press Enter.

Clips play on their own slides, and a slide may play by itself, on a loop, until you
press Space. Nothing is loaded from the internet.
"""

with open(DECK + "index.html", encoding="utf-8") as f:
    clips = sorted(set(re.findall(r'assets/[^"\' )]+\.mp4', f.read())))
missing = [c for c in clips if not os.path.exists(DECK + c)]
if missing:
    sys.exit("restore the clips first (README.md): " + ", ".join(missing))
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
if os.path.exists(OUT):
    sys.exit(f"{OUT} exists; remove it first")
count = 0
with zipfile.ZipFile(OUT, "w") as z:
    z.writestr(TOP + "HOW TO OPEN.txt", HOW.replace("\n", "\r\n"), compress_type=zipfile.ZIP_DEFLATED)
    paths = [DECK + f for f in FILES]
    for d, _, fs in os.walk(DECK + "assets"):
        paths += [os.path.join(d, f).replace("\\", "/") for f in sorted(fs)]
    for p in paths:
        rel = os.path.relpath(p, DECK).replace("\\", "/")
        if rel.endswith(".md"):
            continue
        kind = zipfile.ZIP_STORED if rel.lower().endswith(STORED) else zipfile.ZIP_DEFLATED
        z.write(p, TOP + rel, compress_type=kind)
        count += 1
with zipfile.ZipFile(OUT) as z:
    bad = z.testzip()
print(f"{OUT}: {count} files + HOW TO OPEN.txt, {os.path.getsize(OUT) / 1e6:.1f} MB, testzip: {bad or 'ok'}")
if bad:
    sys.exit(f"{OUT} is damaged ({bad}): remove it and build it again")
