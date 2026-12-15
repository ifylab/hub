# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=12"]
# ///
"""tile.py out.png img1 img2 ...: two columns at half scale, for a quick look."""
import sys
from PIL import Image

out, paths = sys.argv[1], sys.argv[2:]
ims = [Image.open(p).convert("RGB") for p in paths]
w, h = ims[0].size[0] // 2, ims[0].size[1] // 2
rows = (len(ims) + 1) // 2
sheet = Image.new("RGB", (w * 2 + 12, rows * (h + 12)), "white")
for i, im in enumerate(ims):
    sheet.paste(im.resize((w, h)), ((i % 2) * (w + 12), (i // 2) * (h + 12)))
sheet.save(out)
print(out, sheet.size)
