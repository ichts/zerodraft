#!/usr/bin/env python3
"""Full-film paper-fill scan (v9 acceptance): the owner's rule is that in EVERY frame of
both films the paper fills the frame - the beige wall (#d8d2c3) must never appear.
For every frame of an mp4 this scans all four edges for wall-colored runs (a line counts
as wall when >60% of its sampled pixels match the wall color within tolerance). Brand
shots (dark ground) and the wipe flash are not wall and simply pass.
Streams the decode through a pipe frame by frame (no multi-GB buffer).
Output: frame count, violating frames + intervals with max band thickness, RESULT PASS
only when zero frames carry a wall band on any edge.
"""
import subprocess, sys, os
import numpy as np

WALL = np.array([216, 210, 194])
TOL = 7

def edge_run(frame, w, h):
    # returns max wall-run thickness over the four edges of one rgb frame
    wall = (np.abs(frame.astype(np.int16) - WALL) <= TOL).all(axis=2)
    def run(lines):
        t = 0
        for line in lines:
            if line[::16].mean() > 0.6: t += 1
            else: break
        return t
    return max(run(wall[:420]), run(wall[::-1][:420]),
               run(np.transpose(wall[:, :420], (1, 0))),
               run(np.transpose(wall[:, ::-1], (1, 0))))

def scan(path, label):
    w = int(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width','-of','csv=p=0',path],capture_output=True,text=True).stdout.strip().rstrip(','))
    h = int(subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=height','-of','csv=p=0',path],capture_output=True,text=True).stdout.strip().rstrip(','))
    ff = subprocess.Popen(['ffmpeg','-v','error','-i',path,'-map','0:v:0','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    frame_size = w*h*3
    n = 0; worst = []
    while True:
        buf = ff.stdout.read(frame_size)
        if len(buf) < frame_size: break
        frame = np.frombuffer(buf, dtype=np.uint8).reshape(h, w, 3)
        worst.append(edge_run(frame, w, h))
        n += 1
    ff.stdout.close(); ff.wait()
    worst = np.array(worst)
    bad = np.where(worst > 2)[0]
    ivs = []
    for f in bad:
        if ivs and ivs[-1][1] == f-1: ivs[-1][1] = f; ivs[-1][2] = max(ivs[-1][2], int(worst[f]))
        else: ivs.append([int(f), int(f), int(worst[f])])
    print(f'{label}: frames={n} size={w}x{h} frames_with_wall_band={len(bad)}')
    for a,b_,m in ivs: print(f'  frames {a}-{b_} (0-based) max_band={m}px')
    return len(bad)

if __name__ == '__main__':
    total = scan(sys.argv[1], os.path.basename(sys.argv[1]))
    print('RESULT', 'PASS: no wall band on any edge in any frame' if total == 0 else 'FAIL')
    sys.exit(0 if total == 0 else 1)
