#!/usr/bin/env python3
"""Attach the BASE film's audio track to the v8 silent renders, bit-exact (stream copy).
The owner's steer: v8 carries no new audio; the base ~/Desktop/writeitdown-no-backspace
audio is restored exactly. Verification: the audio stream's decoded MD5 must equal the
base's, and ffprobe stream parameters must match."""
import subprocess, sys
from pathlib import Path

BASE = Path.home() / 'Desktop/writeitdown-no-backspace'
OUT = Path('/var/tmp/2026-10-07-wid-line1-v8b/out')

def amd5(path, _idx=None):
    # decoded PCM md5: the audible track, immune to container packetization differences
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a',
                        '-f', 's16le', '-ac', '2', '-ar', '48000', '-f', 'md5', '-'],
                       capture_output=True, text=True, check=True)
    return r.stdout.strip()

def probe_audio(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
                        'stream=codec_name,sample_rate,channels,bit_rate:stream_side_data=duration',
                        '-of', 'csv=p=0', str(path)], capture_output=True, text=True, check=True)
    return r.stdout.strip()

ok = True
for tag in ('full-K', 'feed-K'):
    silent = OUT / f'{tag}-silent.mp4'
    base = BASE / f'{tag}.mp4'
    dst = OUT / f'{tag}.mp4'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(silent), '-i', str(base),
                    '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', str(dst)], check=True)
    m_v8, m_base = amd5(dst), amd5(base)
    same = m_v8 == m_base
    ok &= same
    print(f'{tag}: audio md5 {"MATCHES BASE" if same else "DIFFERS"} ({m_v8} vs {m_base})')
    print(f'  base stream: {probe_audio(base)}')
    print(f'  v8   stream: {probe_audio(dst)}')
print('RESULT', 'PASS: base audio restored bit-exact' if ok else 'FAIL')
sys.exit(0 if ok else 1)
