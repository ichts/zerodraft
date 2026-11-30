#!/usr/bin/env python3
"""Prove the muxed films sit on the 145 BPM grid: detect audio onsets in each delivered
MP4 and measure each onset's offset to the nearest integer-beat line (beat 0 = the
music in-point of the v8 cuts (13.650 s full / 12.833 s feed, both = music beat 20 on the DELETE press)). PASS if the median offset stays in
the same tolerance class as v6 (< 90 ms)."""
from array import array
from statistics import median
from pathlib import Path
import subprocess

OUT = Path('/var/tmp/2026-10-07-wid-line1-v8b/out')
IN_S = {"full-K": 13.650, "feed-K": 9.517}
BPM = 145.01

def onsets(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', '22050', '-'],
                         capture_output=True, check=True).stdout
    s = array('f'); s.frombytes(raw)
    step = 220  # 10 ms energy frames
    e = [sum(x * x for x in s[i:i + step]) / step for i in range(0, len(s) - step, step)]
    d = [max(0.0, e[i] / (e[i - 3] + 1e-9) - 1.0) for i in range(3, len(e))]
    thr = sorted(d)[int(len(d) * 0.985)]
    picks = [i for i in range(3, len(e)) if d[i - 3] >= thr]
    merged = []
    for p in picks:
        if not merged or p - merged[-1] > 12:
            merged.append(p)
    return [(p * step) / 22050 for p in merged]

ok = True
for tag in ('full-K', 'feed-K'):
    beats = onsets(OUT / f'{tag}.mp4')
    offsets = []
    for t in beats:
        beat_f = (t - IN_S[tag]) * BPM / 60
        offsets.append(abs(beat_f - round(beat_f)) * 60 / BPM * 1000)
    close = [o for o in offsets if o <= 200]
    med = median(close) if close else 999
    print(f'{tag}: onsets={len(beats)} near-grid={len(close)} median-offset={med:.0f}ms')
    if med > 90:
        ok = False
print('RESULT', 'PASS: delivered audio sits on the 145 BPM grid' if ok else 'FAIL')
raise SystemExit(0 if ok else 1)
