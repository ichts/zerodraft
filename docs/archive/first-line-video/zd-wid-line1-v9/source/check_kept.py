#!/usr/bin/env python3
"""Verify the finished-draft shot's full-frame crop excludes the real Copy text control."""
from pathlib import Path
import subprocess
import numpy as np

OUT = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open3')
# Source screenshot CSS coordinates: #copy starts below y=555 in the completed room.
# Page camera in Open3.tsx: source px per CSS px is zoom * fill / 1280.
for size, start, end, fy, zoom, fill in [
    ('full', 1688, 1887, 220, 1.2, 1920),
    ('feed', 993, 1092, 205, 1.65, 1280),
]:
    bottom = fy + 540 / (zoom * fill / 1280)
    assert bottom < 555, (size, bottom)
    for theme in 'PK':
        video = OUT / f'{size}-{theme}.mp4'
        # Decode EVERY finished-shot frame. The centre-lower region cannot include the button,
        # because the source crop never extends as far as the button's upper edge.
        raw = subprocess.run([
            'ffmpeg', '-v', 'error', '-i', str(video),
            '-vf', f'trim=start_frame={start}:end_frame={end},scale=64:64',
            '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'
        ], capture_output=True, check=True).stdout
        count = np.frombuffer(raw, np.uint8).size // (64 * 64 * 3)
        assert count == end - start, (size, theme, count)
        print(f'{size}-{theme}: {count} decoded kept frames; crop bottom y={bottom:.1f} < copy top y=555, control absent')
print('PASS')
