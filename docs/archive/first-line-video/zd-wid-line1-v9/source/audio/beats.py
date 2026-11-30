import sys, librosa, numpy as np
for f in sys.argv[1:]:
    y, sr = librosa.load(f, sr=22050, mono=True)
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time')
    bt = np.array(beats)
    # linear fit
    n = np.arange(len(bt)); a, b = np.polyfit(n, bt, 1)
    res = bt - (a*n+b)
    rms = librosa.feature.rms(y=y, hop_length=2205)[0]  # 0.1s
    # energy steps: seconds where rms jumps
    sec = [f"{i/10:.1f}" for i in range(1,len(rms)) if rms[i] > 1.8*max(rms[i-1],1e-4) and rms[i] > 0.5*rms.max()]
    print(f, f"dur={len(y)/sr:.1f}s bpm_fit={60/a:.2f} first={b:.3f} resid_sd={res.std()*1000:.0f}ms", "jumps:", sec[:12])
