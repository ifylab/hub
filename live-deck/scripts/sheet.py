# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=12"]
# ///
"""Contact sheet of the images in a folder, in name order, each labelled with its
file name. Usage: uv run tools/sheet.py <folder> <out.png> [columns] [thumb width]"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

src = Path(sys.argv[1])
dst = Path(sys.argv[2])
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
tw = int(sys.argv[4]) if len(sys.argv) > 4 else 480
files = sorted(p for p in src.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg"))
if not files:
    sys.exit("no images in " + str(src))
first = Image.open(files[0])
th = round(tw * first.height / first.width)
lab = 22
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (tw + 8) + 8, rows * (th + lab + 8) + 8), (40, 40, 40))
draw = ImageDraw.Draw(sheet)
for n, p in enumerate(files):
    im = Image.open(p).convert("RGB").resize((tw, th), Image.LANCZOS)
    x = 8 + (n % cols) * (tw + 8)
    y = 8 + (n // cols) * (th + lab + 8)
    sheet.paste(im, (x, y + lab))
    draw.text((x + 2, y + 4), p.stem, fill=(235, 235, 235))
sheet.save(dst)
print(dst, sheet.size, len(files), "images")
