from pathlib import Path
import subprocess
OUT = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-nobksp')
CUTS = {
    'full': [0, 99, 298, 397, 596, 695, 794, 993, 1092, 1192, 1291, 1490, 1887, 2086, 2284],
    'feed': [0, 99, 298, 397, 447, 546, 596, 745, 794, 894, 1092, 1192, 1291],
}
# shot 07 (index 7) gets the four-step frames: type-out hold, more words done, jolt peak, blocked hold
STEPS = {'full': [878, 943, 970, 985], 'feed': [659, 708, 722, 737]}
for size, cuts in CUTS.items():
    for theme in 'PK':
        for shot, (start, end) in enumerate(zip(cuts, cuts[1:]), 1):
            frames = STEPS[size] if shot == 7 else [(start + end - 1) // 2]
            for k, frame in enumerate(frames, 1):
                suffix = f'-{k}' if shot == 7 else ''
                path = OUT / f'{size}-{theme}-shot{shot:02d}{suffix}.png'
                subprocess.run(['ffmpeg', '-v', 'error', '-i', str(OUT / f'{size}-{theme}.mp4'),
                                '-vf', f'select=eq(n\\,{frame})', '-frames:v', '1', '-fps_mode', 'passthrough', '-y', str(path)], check=True)
            print(path.name, frames)
