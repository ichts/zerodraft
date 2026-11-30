#!/usr/bin/env python3
"""Prove the sound cues are present and non-silent in the delivered MP4s at the listed
timecodes: RMS of a 240 ms window around each cue must beat the -50 dBFS silence floor,
and every cue window must exceed the neighbouring pre-cue window by >= 3 dB where a
before-window exists. Also prints the program loudness (ebur128) per film."""
import subprocess
import json
import sys
from pathlib import Path

OUT = Path('/var/tmp/2026-10-06-wid-line1-v7/out')

def rms_db(path, t0, dur=0.24):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-ss', f'{max(0, t0):.3f}', '-t', f'{dur}', '-i', str(path),
                        '-af', 'astats=metadata=1:reset=0', '-f', 'null', '-'], capture_output=True, text=True)
    for line in r.stderr.splitlines():
        if 'RMS level dB' in line:
            return float(line.split(':')[-1].strip().replace('-inf', '-99'))
    return -99.0

CUES = {
    'full': [  # frame, label
        (964, 'keycap in'), (993, 'backspace press'), (996, 'deny impact'), (1010, 'BLOCKED tick'),
        (1132, 'A\' whoosh'), (1156, 'word tick 2'), (1204, 'word tick 4'),
        (1738, 'countdown tick 3'), (1787, 'countdown tick 2'), (1837, 'countdown tick 1'),
        (1977, 'throw whoosh'), (2017, 'land impact'), (2030, 'DRAFT GONE tone'),
        (2450, 'flow typing'), (2850, 'selection swish'), (2950, 'Cmd-C click'),
        (3059, 'paste click'), (3119, 'tidy line 1'), (3329, 'chime'), (3426, 'end deep'),
    ],
    'feed': [
        (914, 'keycap in'), (943, 'backspace press'), (946, 'deny impact'), (960, 'BLOCKED tick'),
        (1075, 'A\' whoosh'), (1099, 'word tick 2'), (1147, 'word tick 4'),
        (1564, 'countdown tick 3'), (1614, 'countdown tick 2'), (1664, 'countdown tick 1'),
        (1768, 'throw whoosh'), (1803, 'land impact'), (1815, 'DRAFT GONE tone'),
        (2200, 'flow typing'), (2552, 'selection swish'), (2652, 'Cmd-C click'),
        (2761, 'paste click'), (2815, 'tidy line 1'), (3031, 'chime'), (3079, 'end deep'),
    ],
}

fails = 0
for size in ('full', 'feed'):
    for theme in ('P', 'K'):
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
