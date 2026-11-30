#!/usr/bin/env python3
"""Build the acceptance evidence images from rendered films:
- steps-full.png / steps-feed.png: the four-step frame strip of the new shot 07
- shake-compare.png: press-moment frame old vs new, wide and square
Frame numbers come from the shot schedule; all pixels are taken from the mp4s.
"""
from pathlib import Path
import subprocess

NEW = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-nobksp')
OLD = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open5')
TMP = Path('/tmp/nb-strip')

def grab(video, frame, out):
    subprocess.run(['ffmpeg', '-v', 'error', '-i', str(video), '-vf', f'select=eq(n\\,{frame})',
                    '-frames:v', '1', '-fps_mode', 'passthrough', '-y', str(out)], check=True)

TMP.mkdir(exist_ok=True)
# full-P: step frames 878 / 943 / 970 / 985; feed-P: 659 / 708 / 722 / 737
for size, frames in (('full', [878, 943, 970, 985]), ('feed', [659, 708, 722, 737])):
    parts = []
    for i, f in enumerate(frames, 1):
        p = TMP / f'{size}-step{i}.png'
        grab(NEW / f'{size}-P.mp4', f, p)
        parts.append(p)
    w, h = (640, 360) if size == 'full' else (540, 540)
    ins = []
    for i, p in enumerate(parts):
        ins.append(f'[{i}]scale={w}:{h}[v{i}]')
    graph = ';'.join(ins) + ';' + ''.join(f'[v{i}]' for i in range(4)) + 'hstack=inputs=4[out]'
    subprocess.run(['ffmpeg', '-v', 'error', '-i', parts[0], '-i', parts[1], '-i', parts[2], '-i', parts[3],
                    '-filter_complex', graph, '-map', '[out]', '-y', NEW / f'steps-{size}.png'], check=True)
    print(f'steps-{size}.png')

# shake compare: old press peak vs new press peak (full-P 816 vs 970, feed-P 617 vs 722)
pairs = [(OLD / 'full-P.mp4', 816, 'full-old'), (NEW / 'full-P.mp4', 970, 'full-new'),
         (OLD / 'feed-P.mp4', 617, 'feed-old'), (NEW / 'feed-P.mp4', 722, 'feed-new')]
inputs, parts = [], []
for i, (video, frame, name) in enumerate(pairs):
    p = TMP / f'{name}.png'
    grab(video, frame, p)
    inputs += ['-i', str(p)]
    w, h = (960, 540) if name.startswith('full') else (540, 540)
    parts.append(f'[{i}]scale={w}:{h}[v{i}]')
graph = ';'.join(parts) + ';[v0][v1]hstack=inputs=2[top];[v2][v3]hstack=inputs=2,pad=1920:540:420:0:black[bot];[top][bot]vstack=inputs=2[out]'
subprocess.run(['ffmpeg', '-v', 'error', *inputs, '-filter_complex', graph, '-map', '[out]', '-y', NEW / 'shake-compare.png'], check=True)
print('shake-compare.png')

# Jolt proof: rest frame vs peak frame, a white hairline pinned to the sentence's left edge in the
# rest frame - the text sliding off the line IS the measured displacement.
import numpy as np

def edge_of(png, w, h):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', png, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                         capture_output=True, check=True).stdout
    img = np.frombuffer(raw, dtype=np.uint8).reshape(h, w).astype(np.int16)
    band = img[430:650, 100:]
    dark = (band < 120).any(axis=0)
    return 100 + int(np.argmax(dark))  # first column containing ink (skip the warning border)

jobs = [  # (video, rest frame, peak frame, out name, w, h)
    (OLD / 'full-P.mp4', 806, 815, 'old-full', 1920, 1080),
    (NEW / 'full-P.mp4', 964, 971, 'new-full', 1920, 1080),
    (OLD / 'feed-P.mp4', 606, 617, 'old-feed', 1080, 1080),
    (NEW / 'feed-P.mp4', 716, 723, 'new-feed', 1080, 1080),
]
rows = []
for video, rest_f, peak_f, name, w, h in jobs:
    r, p = TMP / f'{name}-rest.png', TMP / f'{name}-peak.png'
    grab(video, rest_f, r)
    grab(video, peak_f, p)
    e = edge_of(r, w, h)
    sw, sh = (960, 540) if w == 1920 else (540, 540)
    se = round(e * sw / w)
    row = TMP / f'{name}-row.png'
    subprocess.run(['ffmpeg', '-v', 'error', '-i', r, '-i', p, '-filter_complex',
                    f'[0]scale={sw}:{sh},drawbox=x={se}:y=0:w=3:h={sh}:color=white[a];'
                    f'[1]scale={sw}:{sh},drawbox=x={se}:y=0:w=3:h={sh}:color=white[b];[a][b]hstack=inputs=2[out]',
                    '-map', '[out]', '-y', row], check=True)
    rows.append(row)
    print(f'{name}: rest edge x={e}, peak shifted (dx measured by shake.py)')
subprocess.run(['ffmpeg', '-v', 'error', '-i', rows[0], '-i', rows[1], '-i', rows[2], '-i', rows[3],
                '-filter_complex',
                '[0][1]hstack=inputs=2[top];[2][3]hstack=inputs=2,pad=3840:540:0:0:white[bot];[top][bot]vstack=inputs=2[out]',
                '-map', '[out]', '-y', NEW / 'shake-jolt.png'], check=True)
print('shake-jolt.png')
