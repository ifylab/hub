# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Contrast ratio of colour pairs, as WCAG 2 counts it, against the two thresholds a projected
deck uses: 4.5:1 for text under 24 px (under 18.66 px when bold), and 3:1 for larger text and
for marks that carry meaning on their own: chart marks, icons, an outline that alone shows a
control. A card edge around a tinted card is not one of those (docs/visual-design.md in
hub/live-deck).

Usage: uv run tools/contrast.py <colour> <colour> [<colour> <colour> ...]
  Colours are #rgb, #rrggbb or oklch(L C H), given in pairs (text, then what it sits on).
  L is a percentage or 0-1, C a number (or a percentage of 0.4), H in degrees. An oklch
  colour outside sRGB is clipped to it, as a screen shows it. One line per pair.
Example: uv run tools/contrast.py "#ffffff" "#1d4ed8" "oklch(45% 0.022 190)" "oklch(99% 0.004 196)"
"""

import math
import re
import sys


def srgb_channel(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_luminance(colour):
    h = colour.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    if len(h) != 6 or not re.fullmatch(r"[0-9a-fA-F]{6}", h):
        raise SystemExit(f"not a colour: {colour}")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * srgb_channel(r) + 0.7152 * srgb_channel(g) + 0.0722 * srgb_channel(b)


OKLCH = re.compile(
    r"oklch\(\s*([\d.]+)(%?)\s+([\d.]+)(%?)\s+([\d.]+)(?:deg)?\s*\)",
    re.IGNORECASE,
)


def oklch_luminance(colour):
    m = OKLCH.fullmatch(colour.strip())
    if not m:
        raise SystemExit(f"not a colour (alpha is not supported): {colour}")
    lightness = float(m[1]) / (100 if m[2] else 1)
    chroma = float(m[3]) * (0.4 / 100 if m[4] else 1)
    hue = math.radians(float(m[5]))
    a, b = chroma * math.cos(hue), chroma * math.sin(hue)
    l_ = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (
        4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
        -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
        -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_,
    )
    r, g, b = (min(1.0, max(0.0, c)) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def luminance(colour):
    if colour.strip().lower().startswith("oklch("):
        return oklch_luminance(colour)
    return hex_luminance(colour)


args = sys.argv[1:]
if not args or len(args) % 2:
    raise SystemExit(__doc__)
for fg, bg in zip(args[::2], args[1::2]):
    hi, lo = sorted((luminance(fg), luminance(bg)), reverse=True)
    ratio = (hi + 0.05) / (lo + 0.05)
    if ratio >= 4.5:
        verdict = "fine for text"
    elif ratio >= 3:
        verdict = "large text and marks only"
    else:
        verdict = "too low to carry meaning"
    print(f"{fg} on {bg}: {ratio:.2f}:1  {verdict}")
