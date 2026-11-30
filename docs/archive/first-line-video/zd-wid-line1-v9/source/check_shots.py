#!/usr/bin/env python3
"""Classify every other 60fps frame by full-screen brand ground versus live product.
Checks hard-cut shot schedule, absence of brand ground inside product shots, and still brand background.
"""
from pathlib import Path
import subprocess
import numpy as np

OUT = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-nobksp')
CUTS = {'full': [0, 99, 298, 397, 596, 695, 794, 993, 1092, 1192, 1291, 1490, 1887, 2086, 2284], 'feed': [0, 99, 298, 397, 447, 546, 596, 745, 794, 894, 1092, 1192, 1291]}
BG = {'P': np.array([40, 22, 80]), 'K': np.array([22, 22, 22])}
errors = 0
for size in ('full', 'feed'):
 for theme in ('P', 'K'):
  path = OUT / f'{size}-{theme}.mp4'
  cmd = ['ffmpeg','-v','error','-i',str(path),'-vf','select=not(mod(n\\,2)),scale=64:64','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-']
  raw = subprocess.run(cmd, capture_output=True, check=True).stdout
  frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1,64,64,3).astype(np.int16)
  cuts = CUTS[size]
  violations = []
  for i, frame in enumerate(frames):
   number = 2*i
   shot = next(j for j in range(1,len(cuts)) if number < cuts[j])
   brand = shot in (1,3,5,6,8,13) if size == 'full' else shot in (1,3,5,6,8,12)
   similar = np.max(abs(frame - BG[theme]),axis=2) <= 9
   coverage = similar.mean()
   # At this scale headline glyphs occupy less than 20% of full-screen brand ground.
   if brand:
    if coverage < .76 or not all(similar[y,x] for y,x in [(2,2),(2,61),(61,2),(61,61)]): violations.append((number,shot,'mixed/non-solid brand'))
   elif coverage > .04:
    violations.append((number,shot,'brand ground in product'))
  # Check four encoded background corners between consecutive frames within each brand shot.
  for j in range(1,len(cuts)):
   if not (j in (1,3,5,6,8,13) if size == 'full' else j in (1,3,5,6,8,12)): continue
   sample = frames[np.array([i for i in range(len(frames)) if cuts[j-1] <= 2*i < cuts[j]])]
   corners = sample[:,[2,2,61,61],[2,61,2,61],:]
   if np.ptp(corners,axis=0).max()>3: violations.append((cuts[j-1],j,'moving background'))
  print(f'{size}-{theme}: sampled={len(frames)} violating_frames={len(violations)} examples={violations[:8]}')
  errors += len(violations)
print('RESULT', 'PASS' if errors==0 else 'FAIL')
raise SystemExit(bool(errors))
