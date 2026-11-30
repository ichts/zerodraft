#!/usr/bin/env python3
"""Extract stills for every v7 beat (per-shot key frames) from the four delivered MP4s
into the delivery folder, plus one contact sheet per film (one tile per beat)."""
from pathlib import Path
import subprocess
from PIL import Image

OUT = Path('/var/tmp/2026-10-06-wid-line1-v7/out')
DELIV = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-line1-v7')
FR = DELIV / 'frames'
FR.mkdir(parents=True, exist_ok=True)

CUTS = {
    'full': [0, 199, 397, 695, 894, 1092, 1341, 1639, 1887, 2234, 2383, 2830, 3029, 3426, 3674],
    'feed': [0, 199, 397, 646, 844, 1043, 1241, 1490, 1688, 1986, 2135, 2532, 2731, 3079, 3327],
}
# frames to still per 0-based shot: story beats, not just mid-shots
KEY = {
    'full': {0: [60, 160], 1: [260, 380], 2: [440, 660], 3: [730, 880], 4: [930, 996, 1010, 1080],
             5: [1100, 1140, 1212, 1330], 6: [1420, 1620], 7: [1700, 1738, 1787, 1837, 1876],
             8: [1900, 1945, 1985, 2040, 2130, 2230], 9: [2250, 2370], 10: [2430, 2580, 2720, 2820],
             11: [2870, 2955, 3020], 12: [3060, 3130, 3300, 3410], 13: [3480, 3660]},
    'feed': {0: [60, 160], 1: [260, 380], 2: [440, 630], 3: [680, 830], 4: [880, 946, 960, 1030],
             5: [1050, 1090, 1160, 1230], 6: [1270, 1470], 7: [1520, 1564, 1614, 1664, 1680],
             8: [1700, 1745, 1780, 1830, 1920, 1980], 9: [2000, 2120], 10: [2180, 2320, 2440, 2520],
             11: [2570, 2655, 2720], 12: [2760, 2830, 3000, 3070], 13: [3130, 3320]},
}

for size in ('full', 'feed'):
    for theme in ('P', 'K'):
        tag = f'{size}-{theme}'
        src = OUT / f'{tag}.mp4'
        for shot, frames in KEY[size].items():
            for k, frame in enumerate(frames, 1):
                dst = DELIV / f'{tag}-shot{shot:02d}-{k:02d}-f{frame}.png'
                subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-vf', f'select=eq(n\\,{frame})',
                                '-frames:v', '1', '-fps_mode', 'passthrough', '-y', str(dst)], check=True)
        # contact sheet: one tile per beat (every 24 frames)
        tiles = []
        for start in range(0, CUTS[size][-1], 24):
            p = f'/tmp/v7c-{tag}.png'
            subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-vf', f'select=eq(n\\,{start}),scale=160:90',
                            '-frames:v', '1', '-fps_mode', 'passthrough', '-y', p], check=True)
            tiles.append(Image.open(p))
        cols = 16
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * 160, rows * 90), 'white')
        for i, tile in enumerate(tiles):
            sheet.paste(tile, ((i % cols) * 160, (i // cols) * 90))
        sheet.save(DELIV / f'contact-{tag}.jpg', quality=88)
        print(tag, 'contact', len(tiles), 'tiles,', len(KEY[size]), 'shots stilled')
print('frames done')
