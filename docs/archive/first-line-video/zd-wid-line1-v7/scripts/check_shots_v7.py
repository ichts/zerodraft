#!/usr/bin/env python3
"""v7 shot-schedule audit, updated for the Open7 grid: classify every other frame by
full-screen brand ground versus live product / demonstration scenes (bone world).
Checks hard cuts, absence of brand ground inside product shots, and still brand background."""
from pathlib import Path
import subprocess
import numpy as np

OUT = Path('/var/tmp/2026-10-06-wid-line1-v7/out')
CUTS = {
    'full': [0, 199, 397, 695, 894, 1092, 1341, 1639, 1887, 2234, 2383, 2830, 3029, 3426, 3674],
    'feed': [0, 199, 397, 646, 844, 1043, 1241, 1490, 1688, 1986, 2135, 2532, 2731, 3079, 3327],
}
BRAND = {'full': [0, 1, 3, 6, 9, 13], 'feed': [0, 1, 3, 6, 9, 13]}
BG = {'P': np.array([40, 22, 80]), 'K': np.array([22, 22, 22])}
errors = 0
for size in ('full', 'feed'):
    for theme in ('P', 'K'):
        path = OUT / f'{size}-{theme}.mp4'
        cmd = ['ffmpeg', '-v', 'error', '-i', str(path), '-vf', 'select=not(mod(n\\,2)),scale=64:64', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
        raw = subprocess.run(cmd, capture_output=True, check=True).stdout
        frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 64, 64, 3).astype(np.int16)
        cuts = CUTS[size]
        brand = BRAND[size]
        violations = []
        for i, frame in enumerate(frames):
            number = 2 * i
            shot = next(j for j in range(1, len(cuts)) if number < cuts[j]) - 1  # 0-based
            similar = np.max(abs(frame - BG[theme]), axis=2) <= 9
            coverage = similar.mean()
            if shot in brand:
                if coverage < .76 or not all(similar[y, x] for y, x in [(2, 2), (2, 61), (61, 2), (61, 61)]):
                    violations.append((number, shot, 'mixed/non-solid brand'))
            elif coverage > .04:
                violations.append((number, shot, 'brand ground in product'))
        for j in range(1, len(cuts)):
            if not ((j - 1) in brand):
                continue
            sample = frames[np.array([i for i in range(len(frames)) if cuts[j - 1] <= 2 * i < cuts[j]])]
            corners = sample[:, [2, 2, 61, 61], [2, 61, 2, 61], :]
            if np.ptp(corners, axis=0).max() > 3:
                violations.append((cuts[j - 1], j - 1, 'moving background'))
        print(f'{size}-{theme}: sampled={len(frames)} violating_frames={len(violations)} examples={violations[:8]}')
        errors += len(violations)
print('RESULT', 'PASS' if errors == 0 else 'FAIL')
raise SystemExit(bool(errors))
