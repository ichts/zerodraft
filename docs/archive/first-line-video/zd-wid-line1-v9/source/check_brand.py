#!/usr/bin/env python3
"""Sample each brand beat, verify actual glyph pixels and palette contrast."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
from PIL import Image

OUT=Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open5')
FORBIDDEN=['#1a1813','#191712','#ECE9DD','#f7f4ea','#d8d2c3','#8f4405','#c8392f']
PALETTES={'P':('#281650','#F5FFDB','#D8FF78'),'K':('#161616','#f1f0eb','#f1f0eb')}
TIMES={'full':(0.8,5.8,10.7,12.2,15.7,34.7),'feed':(0.8,5.8,8.3,9.4,11.1,18.8)}
def rgb(s):return tuple(bytes.fromhex(s[1:]))
def near(a,b):return max(abs(x-y) for x,y in zip(a,b))
def lum(c):
    linear=[(v/255)/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4 for v in c]
    return sum(a*b for a,b in zip(linear,(.2126,.7152,.0722)))
def contrast(a,b):
    hi,lo=sorted((lum(a),lum(b)),reverse=True)
    return (hi+.05)/(lo+.05)
failed=False
with TemporaryDirectory() as tmp:
 for size,times in TIMES.items():
  for variant,(bg,fg,accent) in PALETTES.items():
   if variant=='P':
    for token in (bg,fg,accent):
     for prohibited in FORBIDDEN:
      if near(rgb(token),rgb(prohibited))<=6:
       print(f'FAIL forbidden P {token} ~ {prohibited}');failed=True
   for t in times:
    frame=Path(tmp)/f'{size}-{variant}-{t}.png'
    subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',str(OUT/f'{size}-{variant}.mp4'),'-frames:v','1','-vf','scale=480:-1',str(frame)],check=True)
    image=Image.open(frame).convert('RGB')
    ending=t>=31.45 if size=='full' else t>=18.2
    ground=image.getpixel((5,5))
    colors=[rgb(fg),rgb(accent)]
    # Preserve the weaker glyph color as the effective ratio for the brand frame.
    candidates=[p for p in image.getdata() if any(near(p,c)<24 for c in colors)]
    ratio=min(contrast(c,ground) for c in colors)
    ok=len(candidates)>=40 and ratio>=4.5
    print(f'{size}-{variant} {t:.1f}s glyphs={len(candidates)} min-contrast={ratio:.2f} {"PASS" if ok else "FAIL"}')
    failed|=not ok
print('RESULT', 'FAIL' if failed else 'PASS')
raise SystemExit(1 if failed else 0)
