#!/usr/bin/env python3
"""Measure peak camera displacement inside a shot from RENDERED frames only.

For each frame in [lo,hi] the paper/text crop is matched against a stable
reference frame (taken just before the event) by exhaustive integer-shift SAD
search: coarse pass at 1/4 scale over +-100 px, fine pass at full resolution
over +-6 px around the coarse minimum. Peak |dx| is the largest camera
displacement seen in the window, exactly what a viewer perceives as the jolt.
"""
import argparse, subprocess, sys
import numpy as np

def frames(path, lo, hi, w, h):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=between(n\\,{lo}\\,{hi})", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = hi - lo + 1
    return np.frombuffer(raw, dtype=np.uint8).reshape(n, h, w).astype(np.int16)

def sad(ref, img, dx, dy, y0, y1, x0, x1):
    h, w = y1 - y0, x1 - x0
    r = ref[y0:y1, x0:x1]
    i = img[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
    return float(np.abs(r - i).mean())

def displacement(ref, img, y0, y1, x0, x1):
    small = 4
    best = (10**9, 0, 0)
    rs, ims = ref[::small, ::small], img[::small, ::small]
    sy0, sy1, sx0, sx1 = y0 // small, y1 // small, x0 // small, x1 // small
    for dy in range(-25, 26):
        for dx in range(-50, 51):
            if sy0 + dy < 0 or sy1 + dy > rs.shape[0] or sx0 + dx < 0 or sx1 + dx > rs.shape[1]:
                continue
            e = sad(rs, ims, dx, dy, sy0, sy1, sx0, sx1)
            if e < best[0]:
                best = (e, dx * small, dy * small)
    _, bx, by = best
    best = (10**9, bx, by)
    for dy in range(by - 6, by + 7):
        for dx in range(bx - 6, bx + 7):
            if y0 + dy < 0 or y1 + dy > ref.shape[0] or x0 + dx < 0 or x1 + dx > ref.shape[1]:
                continue
            e = sad(ref, img, dx, dy, y0, y1, x0, x1)
            if e < best[0]:
                best = (e, dx, dy)
    return best[1], best[2]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--ref", type=int, help="stable reference frame")
    ap.add_argument("--from", dest="lo", type=int, required=True)
    ap.add_argument("--to", dest="hi", type=int, required=True)
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--height", type=int, default=1080)
    ap.add_argument("--square", action="store_true", help="text-line crop for the 1080x1080 cut")
    args = ap.parse_args()
    if args.square:
        y0, y1, x0, x1 = 460, 620, 200, 880
    else:
        y0, y1, x0, x1 = 460, 620, 550, 1400  # the sentence, no keycap, no border
    fs = frames(args.video, args.ref, args.hi, args.width, args.height)
    ref = fs[0]
    peak = (0, 0, 0)
    rows = []
    for k in range(args.lo - args.ref, len(fs)):
        n = args.ref + k
        dx, dy = displacement(ref, fs[k], y0, y1, x0, x1)
        rows.append((n, dx, dy))
        if abs(dx) > abs(peak[1]):
            peak = (n, dx, dy)
    for n, dx, dy in rows:
        if abs(dx) > 3 or abs(dy) > 3:
            print(f"frame {n}: dx={dx:+d} dy={dy:+d}")
    print(f"PEAK frame {peak[0]}: dx={peak[1]:+d} dy={peak[2]:+d} |dx|={abs(peak[1])}")
    return 0

sys.exit(main())
