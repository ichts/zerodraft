#!/usr/bin/env python3
"""Compare each cut's music attacks with the original at 145 BPM."""
from array import array
from statistics import median
from pathlib import Path
import subprocess
SOURCE=Path('/var/tmp/2026-09-24-wid-launch-full/out/full.mp4')
OUT=Path('/Users/ichts/firstmate-homes/first-line/data/zd-wid-nobksp')
def transients(path):
 raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-f','f32le','-ac','1','-ar','22050','-'],capture_output=True,check=True).stdout
 samples=array('f');samples.frombytes(raw);step=220
 return [sum(x*x for x in samples[i:i+step])/step for i in range(0,len(samples)-step,step)]
def nearest(energies,beat):
 target=round(beat*60/145*100)
 i=max(range(max(2,target-14),min(len(energies)-2,target+15)),key=lambda j:energies[j]-energies[j-2])
 return (i-target)*10
original=transients(SOURCE)
for size in ('full','feed'):
 beats=(8,16,24,28,36,44,52,60) if size=='full' else (8,16,24,28,32,36,40,44)
 reference=[nearest(original,n) for n in beats]
 for variant in ('P','K'):
  actual=[nearest(transients(OUT/f'{size}-{variant}.mp4'),n) for n in beats]
  diffs=[abs(a-b) for a,b in zip(actual,reference)]
  print(f'{size}-{variant}: offsets={actual} original={reference} median-delta={median(diffs):.0f}ms max-delta={max(diffs)}ms')
  if median(diffs)>90:raise SystemExit('FAIL beat alignment')
print('PASS: all four cuts retain original 145 BPM music grid')
