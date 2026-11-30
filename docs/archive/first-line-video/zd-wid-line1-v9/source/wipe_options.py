from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import subprocess, math
out=Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-open4/wipe-options');out.mkdir(parents=True,exist_ok=True)
font='/System/Library/Fonts/Supplemental/Courier New.ttf'
mono=lambda n: ImageFont.truetype(font,n)
W,H=1920,1080
lines=['I thought I could find a beginning.','The sentence kept moving forward.','Then I stopped writing.','Nothing here is saved.']
for option in 'abc':
 proc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','30','-i','-','-t','4','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(out/f'{option}.mp4')],stdin=subprocess.PIPE)
 for i in range(120):
  t=i/30
  im=Image.new('RGB',(W,H),'#f1f0eb' if option!='c' else '#281650'); d=ImageDraw.Draw(im)
  if option=='a':
   d.text((155,180),'THE DRAFT',font=mono(35),fill='#6f6a5d')
   for j,line in enumerate(lines):
    x,y=160,300+j*105; erase=max(0,min(1,(t-.5-j*.40)/.52));
    d.text((x,y),line,font=mono(48),fill='#1a1813')
    if erase: d.rectangle((x,y-4,x+int(erase*1470),y+69),fill='#f1f0eb')
   if t>2.65:d.text((155,830),'DRAFT WIPED',font=mono(82),fill='#281650')
  elif option=='b':
   d.rectangle((260,125,1660,955),fill='white')
   if t<1.4:
    for j,line in enumerate(lines): d.text((360,335+j*100),line,font=mono(43),fill='#1a1813')
   else:
    if int(t*2)%2==0:d.rectangle((376,377,382,441),fill='#1a1813')
    if t>2:d.text((360,755),'DRAFT WIPED',font=mono(45),fill='#6f6a5d')
  else:
   if t<1.25:
    d.rectangle((290,120,1630,950),fill='#f1f0eb')
    for j,line in enumerate(lines):d.text((390,320+j*95),line,font=mono(43),fill='#1a1813')
   elif t<1.43: d.rectangle((0,0,W,H),fill='#d8ff78')
   elif t<1.78: d.rectangle((0,0,W,H),fill='#161616')
   else:
    d.text((190,380),'DRAFT WIPED',font=mono(110),fill='#f5ffdb')
    d.text((192,545),'TYPE TO RESTART.',font=mono(50),fill='#d8ff78')
  if i in (20,60,105):im.save(out/f'{option}-{i:03d}.png')
  proc.stdin.write(im.tobytes())
 proc.stdin.close()
 if proc.wait():raise RuntimeError(option)
 print(option)
