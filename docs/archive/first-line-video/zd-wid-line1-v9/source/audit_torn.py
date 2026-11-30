#!/usr/bin/env python3
"""Torn-frame audit: a torn Page draw shows the paper sliced with wall-colored gutters.
Flags any frame with >=3 rows (band y 150-900) that are >=98% wall-gray, dumps every
flagged frame as a thumbnail montage, and prints the ranges. Wall-gray rows also occur
in legit full-page wall margins and the wipe's deep-wash flash, so every flag is meant
to be confirmed by eye in the montage before calling it damage."""
import subprocess, sys
import numpy as np
from pathlib import Path

DATA = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-nobksp')
TMP = Path('/tmp/nb-audit')
FPS = {'full': (1920, 1080), 'feed': (1080, 1080)}
DUR = {'full': 2284, 'feed': 1291}

def audit(name):
    w, h = FPS[name.split('-')[0]]
    path = DATA / f'{name}.mp4'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                         capture_output=True, check=True).stdout
    n = len(raw) // (w * h)
    assert n == DUR[name.split('-')[0]], f'{name}: {n} frames'
    fs = np.frombuffer(raw, dtype=np.uint8).reshape(n, h, w)
    y0, y1 = (150, 900) if name.startswith('full') else (250, 880)  # paper band, no legit wall margins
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
        graph = ';'.join(f'[{i}]scale=256:144[v{i}]' for i in range(len(thumbs)))
        layout = ''.join(f'{i % cols * 256}_{i // cols * 144}' for i in range(len(thumbs)))
        graph += f';{"".join(f"[v{i}]" for i in range(len(thumbs)))}xstack=inputs={len(thumbs)}:layout={layout}[out]'
        subprocess.run(['ffmpeg', '-v', 'error', *[x for p in thumbs for x in ('-i', str(p))],
                        '-filter_complex', graph, '-map', '[out]', '-y', str(DATA / f'torn-{name}.png')], check=True)
        print(f'  montage: torn-{name}.png ({len(thumbs)} frames)')
    return len(torn)

total = 0
for name in sys.argv[1:] or ['full-P', 'full-K', 'feed-P', 'feed-K']:
    total += audit(name)
print('TOTAL flagged:', total)
