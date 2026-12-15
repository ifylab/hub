# SPDX-License-Identifier: Apache-2.0
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2", "pillow>=12"]
# ///
"""Shrinks an animated GIF, such as a screen recording, under a size limit with as little
visible loss as the limit allows, keeping its frame timing, and reports how close it stays.

Usage: uv run tools/shrink-gif.py <in.gif> <out.gif> [--max-bytes N] [--display-width W]
          [--resize] [--thin A-B,C-D] [--hold N] [--gifsicle <exe>] [--measure]

  It runs gifsicle -O3 --gamma=1 alone (lossless) first, then raises --lossy step by step
  and keeps the first level whose file fits --max-bytes (default: 5 MiB less 100 KiB).
  --resize      also scales the frames to --display-width, the width the slide shows the
                recording at. Resampled screen text compresses worse, so use it only when
                the full-size file needs a high lossy level.
  --thin A-B    in each span of frames (counted from 0), drops every other frame and gives
                its time to the frame before, so every kept frame starts when it did and the
                recording lasts as long. Use it on brief window animations (a dialog opening
                or closing), where the eye misses a frame. A pixel also keeps its colour until
                the original moves more than --hold levels (default 4) from it, which removes
                a recorder's colour flicker. Works on GIFs whose frames are never disposed.
  --measure     compares every frame with the original at the display width (or full size):
                PSNR, and SSIM on luma with 8x8 windows. It takes minutes per file.

Measured on two desktop recordings (1906 x 1106 px; 393 and 435 frames; 12.5 and 6.9 MB) that
had to fit 5 MiB: lossless gifsicle reached only 11.4 and 6.0 MB, and lossless animated WebP
10.1 and 5.9 MB. Lossy WebP came out larger than the GIFs, and AVIF at a quality that kept text
sharp was larger than GIF on a 60-frame sample. The smaller file fitted at --lossy=78, full
size: SSIM 0.990, worst frame 0.984. The larger one fitted at full size only at --lossy=100,
which speckled its video area; thinning three window animations (ten frames) and scaling to the
display width let it fit at --lossy=55: SSIM 0.964, worst frame 0.940 (scaling alone, 0.985).
Look at the result beside the original, in the deck, before using it.

gifsicle: https://www.lcdf.org/gifsicle/ (its page links a Windows build); tested with 1.97.
Needs NumPy and Pillow. --gifsicle or the GIFSICLE variable names the executable; otherwise it
is looked up on PATH.
"""
import hashlib
import io
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

# None is the lossless run; then the lossy levels, lowest first.
LEVELS = [None, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 120, 140, 160, 200]


# GIF blocks ---------------------------------------------------------------------------------------------------

def sub_blocks(b, q):
    while b[q]:
        q += b[q] + 1
    return q + 1


def parse(b):
    """Header (signature, screen descriptor, global table), then per image: the extension blocks before it
    and the image itself (descriptor, local table, LZW data), then whatever follows the last image."""
    p = 13
    if b[10] & 0x80:
        p += 3 * (2 ** ((b[10] & 7) + 1))
    header, frames, pending = b[:p], [], []
    while p < len(b):
        c = b[p]
        if c == 0x21:
            q = sub_blocks(b, p + 2)
            pending.append(b[p:q])
            p = q
        elif c == 0x2C:
            q = p + 10
            if b[p + 9] & 0x80:
                q += 3 * (2 ** ((b[p + 9] & 7) + 1))
            q = sub_blocks(b, q + 1)
            frames.append({"ext": pending, "image": b[p:q]})
            pending, p = [], q
        elif c == 0x3B:
            break
        else:
            raise SystemExit(f"unexpected byte {c:#x} at {p}")
    return header, frames, pending


def gce_of(frame):
    for e in frame["ext"]:
        if e[1] == 0xF9:
            packed, delay, tidx = e[3], struct.unpack("<H", e[4:6])[0], e[6]
            return {"disposal": (packed >> 2) & 7, "transparent": packed & 1, "delay": delay, "tidx": tidx}
    raise SystemExit("a frame has no graphic control block")


def with_delay(ext, delay):
    return [e[:4] + struct.pack("<H", delay) + e[6:] if e[1] == 0xF9 else e for e in ext]


def canvases(path):
    im = Image.open(path)
    for i in range(im.n_frames):
        im.seek(i)
        yield i, im.info.get("duration", 0), np.asarray(im.convert("RGB"))


# Thinning -----------------------------------------------------------------------------------------------------

def encode_change(shown, target, delay, hold):
    """One frame that turns the picture `shown` into `target`, as near as 255 colours allow. Returns its
    control block, its image bytes and the picture a decoder shows after it."""
    diff = np.abs(shown.astype(np.int16) - target.astype(np.int16)).max(axis=2) > hold
    result = shown.copy()
    if not diff.any():
        x0 = y0 = 0
        idx, palette, tidx = np.zeros((1, 1), np.uint8), np.array([[1, 2, 3]], np.uint8), 0
    else:
        ys, xs = np.nonzero(diff)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        reg, m = target[y0:y1, x0:x1], diff[y0:y1, x0:x1]
        cols, inv = np.unique(reg[m].reshape(-1, 3), axis=0, return_inverse=True)
        inv = inv.reshape(-1)
        if len(cols) > 255:
            # Stable, so colours used equally often keep their colour order: the cut and the palette, and so
            # the file, come out the same on every machine and NumPy version.
            order = np.argsort(-np.bincount(inv, minlength=len(cols)), kind="stable")
            keep, drop = order[:255], order[255:]
            remap = np.empty(len(cols), np.int64)
            remap[keep] = np.arange(255)
            d = ((cols[drop][:, None, :].astype(np.int32) - cols[keep][None, :, :].astype(np.int32)) ** 2).sum(2)
            remap[drop] = d.argmin(1)
            cols, inv = cols[keep], remap[inv]
        tidx = len(cols)
        idx = np.full(m.shape, tidx, np.uint8)
        idx[m] = inv.astype(np.uint8)
        spare = next(c for c in ((1, 2, 3), (3, 2, 1), (7, 7, 7)) if not (cols == c).all(1).any())
        palette = np.vstack([cols, np.array([spare], np.uint8)])
        result[y0:y1, x0:x1][m] = cols[inv]
    im = Image.frombytes("P", (idx.shape[1], idx.shape[0]), idx.tobytes())
    im.putpalette(palette.reshape(-1).tolist() + [0] * (768 - palette.size))
    buf = io.BytesIO()
    im.save(buf, "GIF", transparency=int(tidx), optimize=False, interlace=False)
    hb = buf.getvalue()
    _, single, _ = parse(hb)
    g, img = gce_of(single[0]), single[0]["image"]
    if img[9] & 0x80:
        flags, table = img[9], b""
    else:  # Pillow put the colours in the global table: make it this frame's local table
        flags = 0x80 | (img[9] & 0x40) | (hb[10] & 7)
        table = hb[13:13 + 3 * (2 ** ((hb[10] & 7) + 1))]
    h, w = idx.shape
    descriptor = b"\x2c" + struct.pack("<HHHH", int(x0), int(y0), w, h) + bytes([flags])
    packed = (1 << 2) | (1 if g["transparent"] else 0)
    gce = b"\x21\xf9\x04" + bytes([packed]) + struct.pack("<H", delay) + bytes([g["tidx"]]) + b"\x00"
    return gce, descriptor + table + img[10:], result


def thin(src, dst, spans, hold):
    header, frames, tail = parse(open(src, "rb").read())
    n = len(frames)
    gces = [gce_of(f) for f in frames]
    if any(g["disposal"] not in (0, 1) for g in gces):
        raise SystemExit("only frames that are never disposed can be thinned this way")
    dropped = {i for a, z in spans for i in range(a + 1, z + 1, 2)}
    kept = [i for i in range(n) if i not in dropped]
    delays = [sum(g["delay"] for g in gces[k:(kept[m + 1] if m + 1 < len(kept) else n)]) for m, k in enumerate(kept)]
    out, m, shown = [header], 0, None
    for i, _, canvas in canvases(src):
        if i != kept[m]:
            continue
        if i == 0:
            out += with_delay(frames[i]["ext"], delays[m]) + [frames[i]["image"]]
            shown = canvas
        else:
            gce, image, shown = encode_change(shown, canvas, delays[m], hold)
            out += [e for e in frames[i]["ext"] if e[1] != 0xF9] + [gce, image]
        m += 1
        if m == len(kept):
            break
    out += tail + [b"\x3b"]
    open(dst, "wb").write(b"".join(out))

    # Decode the result and compare every frame with the original at the same moment.
    im, wanted, beyond = Image.open(dst), dict(zip(kept, range(len(kept)))), []
    if im.n_frames != len(kept):
        raise SystemExit(f"wrote {im.n_frames} frames, expected {len(kept)}")
    for i, _, canvas in canvases(src):
        if i not in wanted:
            continue
        im.seek(wanted[i])
        if im.info.get("duration") != delays[wanted[i]] * 10:
            raise SystemExit(f"frame {i}: wrong duration")
        e = np.abs(np.asarray(im.convert("RGB")).astype(np.int16) - canvas.astype(np.int16)).max(axis=2)
        if (e > hold).any():
            bad = e[e > hold]
            beyond.append({"frame": i, "pixels": int(bad.size), "median": float(np.median(bad)), "max": int(bad.max())})
    return kept, {"frames": [n, len(kept)], "dropped": sorted(dropped), "hold": hold,
                  "duration_cs": [sum(g["delay"] for g in gces), sum(delays)], "beyond_hold": beyond}


# Measuring ----------------------------------------------------------------------------------------------------

def psnr(a, b):
    mse = np.mean((a.astype(np.float32) - b.astype(np.float32)) ** 2)
    return 99.0 if mse == 0 else float(10 * np.log10(255.0 ** 2 / mse))


def box(x, k=8):
    c = np.cumsum(np.cumsum(np.pad(x, ((1, 0), (1, 0))), 0), 1)
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


def ssim(a, b):
    la, lb = a @ np.array([0.299, 0.587, 0.114]), b @ np.array([0.299, 0.587, 0.114])
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    ma, mb = box(la), box(lb)
    va, vb, cov = box(la * la) - ma * ma, box(lb * lb) - mb * mb, box(la * lb) - ma * mb
    return float((((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma * ma + mb * mb + c1) * (va + vb + c2))).mean())


def display(rgb, width):
    im = Image.fromarray(rgb)
    if width and im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    return np.asarray(im).astype(np.float64)


def measure(orig, cand, kept, width):
    keep, rows, cand_frames = set(kept), [], canvases(cand)
    for i, _, a in canvases(orig):
        if i not in keep:
            continue
        _, _, b = next(cand_frames)
        A, B = display(a, width), display(b, width)
        rows.append({"frame": i, "psnr": psnr(A, B), "ssim": ssim(A, B)})

    def stats(key):
        v = np.array([r[key] for r in rows])
        return {"mean": round(float(v.mean()), 4), "p5": round(float(np.percentile(v, 5)), 4), "min": round(float(v.min()), 4)}

    return {"frames": len(rows), "psnr": stats("psnr"), "ssim": stats("ssim"),
            "worst": [r["frame"] for r in sorted(rows, key=lambda r: r["ssim"])[:5]]}


# Main ---------------------------------------------------------------------------------------------------------

def main():
    args = sys.argv[1:]
    opts = {"--max-bytes": str(5 * 1024 * 1024 - 100 * 1024), "--display-width": None, "--thin": None,
            "--hold": "4", "--gifsicle": os.environ.get("GIFSICLE") or shutil.which("gifsicle")}
    flags = {"--resize": False, "--measure": False}
    rest, i = [], 0
    while i < len(args):
        if args[i] in opts and i + 1 < len(args):
            opts[args[i]] = args[i + 1]
            i += 2
        elif args[i] in flags:
            flags[args[i]] = True
            i += 1
        else:
            rest.append(args[i])
            i += 1
    if len(rest) != 2:
        sys.exit(__doc__)
    src, dst = rest
    gifsicle = opts["--gifsicle"]
    if not gifsicle:
        sys.exit("gifsicle not found: pass --gifsicle <exe> or set GIFSICLE")
    if os.path.exists(dst):
        sys.exit(f"{dst} exists; remove it first")
    max_bytes = int(opts["--max-bytes"])
    width = int(opts["--display-width"]) if opts["--display-width"] else None
    if flags["--resize"] and not width:
        sys.exit("--resize needs --display-width")
    spans = [tuple(int(x) for x in s.split("-")) for s in opts["--thin"].split(",")] if opts["--thin"] else []
    version = subprocess.run([gifsicle, "--version"], capture_output=True, text=True).stdout.splitlines()[0]
    frames = Image.open(src).n_frames
    report = {"gifsicle": version, "source": {"bytes": os.path.getsize(src), "frames": frames}, "tries": []}
    with tempfile.TemporaryDirectory() as tmp:
        source, kept = src, list(range(frames))
        if spans:
            source = os.path.join(tmp, "thinned.gif")
            kept, report["thinning"] = thin(src, source, spans, int(opts["--hold"]))
        base = ["-O3", "--gamma=1"] + ([f"--resize-width={width}"] if flags["--resize"] else [])
        chosen = None
        for level in LEVELS:
            run_args = base + ([f"--lossy={level}"] if level else [])
            out = os.path.join(tmp, f"try-{level or 0}.gif")
            run = subprocess.run([gifsicle, *run_args, source, "-o", out], capture_output=True, text=True)
            if run.returncode:
                sys.exit(f"gifsicle failed: {run.stderr}")
            size = os.path.getsize(out)
            report["tries"].append({"lossy": level or 0, "bytes": size})
            if size <= max_bytes:
                chosen = (run_args, out)
                break
        if not chosen:
            print(json.dumps(report, indent=1))
            sys.exit(f"nothing up to --lossy={LEVELS[-1]} fits {max_bytes} bytes: try --resize with --display-width, or --thin")
        shutil.copyfile(chosen[1], dst)
    data = open(dst, "rb").read()
    report["result"] = {"gifsicle": " ".join(chosen[0]), "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    if flags["--measure"]:
        report["quality"] = measure(src, dst, kept, width)
    print(json.dumps(report, indent=1))


main()
