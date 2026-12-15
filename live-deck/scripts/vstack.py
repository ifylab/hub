# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=12"]
# ///
# vstack.py out.png a.png b.png ...: stack images vertically at full width.
import sys
from PIL import Image
ims = [Image.open(p).convert("RGB") for p in sys.argv[2:]]
w = max(i.width for i in ims)
out = Image.new("RGB", (w, sum(i.height for i in ims)), (20, 20, 20))
y = 0
for i in ims:
    out.paste(i, (0, y)); y += i.height
out.save(sys.argv[1]); print(sys.argv[1], out.size)
