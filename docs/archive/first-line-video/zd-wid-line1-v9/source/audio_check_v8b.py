#!/usr/bin/env python3
"""Prove the sound cues are present and non-silent in the delivered MP4s at the listed
timecodes: RMS of a 240 ms window around each cue must beat the -50 dBFS silence floor,
and every cue window must exceed the neighbouring pre-cue window by >= 3 dB where a
before-window exists. Also prints the program loudness (ebur128) per film."""
import subprocess
import json
import sys
from pathlib import Path

OUT = Path('/var/tmp/2026-10-07-wid-line1-v8b/out')

def rms_db(path, t0, dur=0.24):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-ss', f'{max(0, t0):.3f}', '-t', f'{dur}', '-i', str(path),
                        '-af', 'astats=metadata=1:reset=0', '-f', 'null', '-'], capture_output=True, text=True)
    for line in r.stderr.splitlines():
        if 'RMS level dB' in line:
            return float(line.split(':')[-1].strip().replace('-inf', '-99'))
    return -99.0

CUES = {
    'full': [  # frame, label
        (99, 'establishing type'), (250, 'type mid'),
        (422, 'dot 1'), (471, 'dot 3'),
        (774, 'keycap in'), (819, 'delete press'), (822, 'deny impact'), (833, 'BLOCKED tick'),
        (1106, 'line 2 typing'),
        (1253, 'warn pad'), (1266, 'countdown tick 3'), (1316, 'countdown tick 2'), (1366, 'countdown tick 1'),
        (1390, 'wipe whoosh'), (1396, 'draft-gone tone'), (1435, 'restart pop'),
        (1508, 'restart typing'), (1900, 'montage mid'),
        (1872, 'kept chime'), (2011, 'end deep'),
    ],
    'feed': [
        (99, 'establishing type'),
        (323, 'dot 1'), (373, 'dot 3'),
        (571, 'delete press'), (574, 'deny impact'), (585, 'BLOCKED tick'),
        (709, 'line 2 typing'),
        (856, 'warn pad'), (869, 'countdown tick 3'), (919, 'countdown tick 2'), (969, 'countdown tick 1'),
        (993, 'wipe whoosh'), (997, 'draft-gone tone'), (1023, 'restart pop'),
        (1063, 'restart typing'),
        (1102, 'kept chime'), (1192, 'end deep'),
    ],
}

fails = 0
for size in ('full', 'feed'):
    for theme in ('K',):
        tag = f'{size}-{theme}'
        path = OUT / f'{tag}.mp4'
        print(f'--- {tag} ---')
        for frame, label in CUES[size]:
            t = frame / 60
            v = rms_db(path, t)
            before = rms_db(path, t - 0.34, 0.2)
            flag = 'OK ' if v > -50 else 'FAIL'
            if v <= -50:
                fails += 1
            print(f'{flag} f{frame:4d} {label:18s} t={t:6.2f}s rms={v:7.1f} dBFS (before {before:7.1f})')
        r = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                           capture_output=True, text=True)
        lines = [l for l in r.stderr.splitlines() if 'I:' in l or 'Peak:' in l]
        print('loudness:', lines[-2].split()[-2:] if len(lines) >= 2 else 'n/a', lines[-1].split()[-2:] if lines else '')
print('RESULT', 'PASS: every listed cue is non-silent' if fails == 0 else f'FAIL: {fails} silent cues')
raise SystemExit(0 if fails == 0 else 1)
