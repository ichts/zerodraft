#!/usr/bin/env python3
"""v7 torn-frame audit (v6 recipe): a torn Page draw shows the paper sliced with
wall-colored gutters. Flags any frame with >=3 rows (paper band) that are >=98%
wall-gray, dumps flagged thumbnails, prints ranges. Deep-wash flash and legit
wall margins also match, so every flag is confirmed by eye before acceptance."""
import subprocess
import numpy as np
from pathlib import Path

DATA = Path('/var/tmp/2026-10-06-wid-line1-v7/out')
TMP = Path('/tmp/v7-audit')
FPS = {'full': (1920, 1080), 'feed': (1080, 1080)}
DUR = {'full': 3674, 'feed': 3327}

def audit(name):
    w, h = FPS[name.split('-')[0]]
    path = DATA / f'{name}.mp4'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                         capture_output=True, check=True).stdout
    n = len(raw) // (w * h)
    assert n == DUR[name.split('-')[0]], f'{name}: {n} frames'
    fs = np.frombuffer(raw, dtype=np.uint8).reshape(n, h, w)
    y0, y1 = (150, 900) if name.startswith('full') else (250, 880)
    torn = []
    for i in range(n):
        band = fs[i][y0:y1]
        rw = ((band >= 200) & (band <= 222)).mean(axis=1)
        if (rw > 0.98).sum() >= 3:
            torn.append(i)
    rng = []
    for t in torn:
        if rng and t - rng[-1][1] <= 1:
            rng[-1][1] = t
        else:
            rng.append([t, t])
    print(f'{name}: flagged {len(torn)} frames, ranges {rng}')
    if torn:
        TMP.mkdir(exist_ok=True)
        thumbs = []
        for k, t in enumerate(torn):
            p = TMP / f'{name}-{t:04d}.png'
            subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t / 60:.4f}', '-i', str(path),
                            '-vf', 'scale=256:144', '-frames:v', '1', '-y', str(p)], check=True)
            thumbs.append(p)
        cols = 8
        rows = (len(thumbs) + cols - 1) // cols
        from PIL import Image
        sheet = Image.new('RGB', (cols * 256, rows * 144), 'white')
        for k, p in enumerate(thumbs):
            sheet.paste(Image.open(p), ((k % cols) * 256, (k // cols) * 144))
        sheet.save(DATA / f'torn-{name}.png')
        print(f'  montage: {DATA}/torn-{name}.png ({len(thumbs)} thumbs)')

for name in ('full-P', 'full-K', 'feed-P', 'feed-K'):
    audit(name)
