from pathlib import Path
import subprocess
out = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open2')
cuts = {'full': [0,99,199,298,497,596,1092,1490,1690], 'feed': [0,99,199,298,397,497,695,900]}
for size, cc in cuts.items():
    for theme in 'PK':
        for shot, (a,z) in enumerate(zip(cc, cc[1:]),1):
            t = (a+z)/120
            subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',str(out/f'{size}-{theme}.mp4'),'-frames:v','1',str(out/f'{size}-{theme}-shot{shot:02d}.png')],check=True)
print('keyframes', len(list(out.glob('*-shot*.png'))))
