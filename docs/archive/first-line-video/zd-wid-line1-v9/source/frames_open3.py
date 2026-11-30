from pathlib import Path
import subprocess
OUT = Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open5')
CUTS = {
    'full': [0, 99, 298, 397, 596, 695, 794, 894, 993, 1092, 1390, 1787, 1986, 2185],
    'feed': [0, 99, 298, 397, 447, 546, 596, 645, 695, 794, 993, 1092, 1192],
}
for size,cuts in CUTS.items():
    for theme in 'PK':
        for shot,(start,end) in enumerate(zip(cuts,cuts[1:]),1):
            frame = start+21 if shot==7 else (start+end-1)//2
            path = OUT/f'{size}-{theme}-shot{shot:02d}.png'
            subprocess.run(['ffmpeg','-v','error','-i',str(OUT/f'{size}-{theme}.mp4'),'-vf',f'select=eq(n\\,{frame})','-frames:v','1','-y',str(path)],check=True)
            print(path.name,frame)
