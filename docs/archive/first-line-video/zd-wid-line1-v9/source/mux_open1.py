from pathlib import Path
import subprocess
base=Path('/var/tmp/2026-09-24-wid-gtm-open1')
out=Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open1')
out.mkdir(exist_ok=True)
for size in ('full','feed'):
    for theme in ('P','K'):
        name=f'{size}-{theme}'
        args=['python3',str(base/'mux.py'),str(base/f'out/{name}-silent.mp4'),str(out/f'{name}.mp4'),str(base/'audio/m676.mp3'),f'{5.016+20*60/145.01:.3f}',str((1690 if size=='full' else 900)/60)]
        with (base/f'{name}-mux.log').open('w') as log:
            subprocess.run(args,stdout=log,check=True)
        print(name,'mux OK',flush=True)
