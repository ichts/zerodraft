#!/usr/bin/env python3
"""Extract stills for every v8b beat (per-shot key frames) from the two delivered K MP4s
into the delivery folder, plus one contact sheet per film (one tile per 24 frames)."""
from pathlib import Path
import subprocess
from PIL import Image

OUT = Path('/var/tmp/2026-10-07-wid-line1-v8b/out')
DELIV = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-line1-v8')
FR = DELIV / 'frames'
FR.mkdir(parents=True, exist_ok=True)

CUTS = {
    'full': [0, 99, 273, 372, 546, 646, 745, 993, 1092, 1241, 1390, 1564, 1862, 2011, 2210, 2284],
    'feed': [0, 99, 199, 298, 397, 447, 497, 646, 695, 844, 993, 1092, 1192, 1291],
}
KEY = {
    'full': {1: [40, 90], 2: [110, 180, 250], 3: [300, 360], 4: [380, 422, 447, 471, 500, 540],
             5: [560, 630], 6: [660, 730], 7: [760, 790, 820, 830, 880, 970],
             8: [1010, 1080], 9: [1100, 1150, 1200, 1235], 10: [1250, 1270, 1320, 1370, 1400],
             11: [1392, 1410, 1450, 1500, 1560], 12: [1570, 1600, 1700, 1800, 1855],
             13: [1870, 1930, 2000], 14: [2030, 2190], 15: [2220, 2270]},
    'feed': {1: [40, 90], 2: [110, 180], 3: [210, 280], 4: [300, 325, 350, 375, 390],
             5: [410, 440], 6: [460, 490], 7: [510, 540, 575, 590, 630],
             8: [655, 690], 9: [700, 760, 820], 10: [850, 875, 925, 975],
             11: [995, 1010, 1050, 1085], 12: [1100, 1150], 13: [1200, 1280]},
}

for size in ('full', 'feed'):
    tag = f'{size}-K'
    src = OUT / f'{tag}.mp4'
    for shot, fr in KEY[size].items():
        for k, frame in enumerate(fr, 1):
            dst = FR / f'{tag}-shot{shot:02d}-{k:02d}-f{frame}.png'
            subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-vf', f'select=eq(n\\,{frame})',
                            '-frames:v', '1', '-fps_mode', 'passthrough', '-y', str(dst)], check=True)
    tiles = []
    for start in range(0, CUTS[size][-1], 24):
        p = f'/tmp/v8bc-{tag}.png'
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
