import sys, subprocess, librosa, numpy as np
f, bpm = sys.argv[1], float(sys.argv[2]); keys = [float(x) for x in sys.argv[3:]]
subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-ac','1','-ar','22050','/tmp/wid-bc.wav'],check=True)
y,sr=librosa.load('/tmp/wid-bc.wav',sr=22050)
on=librosa.onset.onset_detect(y=y,sr=sr,units='time')
bt=np.array([round(n*3600/bpm)/60 for n in range(40)])
d=np.array([np.min(np.abs(o-bt)) for o in on])
print(f'{f}: {len(on)} onsets, median |onset - beat grid| = {np.median(d)*1000:.0f} ms')
for n in keys:
    t=round(n*3600/bpm)/60; near=on[np.argmin(abs(on-t))]; print(f'  beat {n:g} @ {t:.3f}s -> nearest onset {near:.3f}s ({(near-t)*1000:+.0f} ms)')
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time')
half = 60/bpm/2
d = [((b0 - bt[0]) % (60/bpm)) for b0 in beats]
d = [min(x, 60/bpm - x) for x in d]
print(f'  music beat_track: {len(beats)} beats, median offset from video beat grid {np.median(d)*1000:.0f} ms')
