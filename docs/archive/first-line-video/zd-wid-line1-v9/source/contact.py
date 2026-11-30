#!/usr/bin/env python3
"""Contact sheet of a rendered film: every 10th frame, 320px wide tiles, 8 columns."""
import subprocess, sys, math

video, out = sys.argv[1], sys.argv[2]
probes = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', video], capture_output=True, text=True, check=True).stdout.strip().splitlines()[0].rstrip(',')
n = int(float(probes))
step, cols, tw, th = 10, 8, 320, 180
rows = math.ceil((n // step) / cols)
cmd = ['ffmpeg', '-v', 'error', '-i', video, '-vf',
       f'select=not(mod(n\\,{step})),scale={tw}:{th},tile={cols}x{rows}', '-frames:v', '1', '-fps_mode', 'passthrough', '-y', out]
subprocess.run(cmd, check=True)
print(f'{out}: {n} frames -> {n // step} tiles {cols}x{rows}')
