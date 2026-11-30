# single-frame glitch detector: frame i differs strongly from both neighbours while the neighbours agree
import sys, subprocess, numpy as np
raw = subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf','scale=96:54','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1,54,96).astype(float)
d = lambda i,j: np.abs(a[i]-a[j]).mean()
bad = [i for i in range(1,len(a)-1) if d(i-1,i) > 12 and d(i,i+1) > 12 and d(i-1,i+1) < 4]
print(sys.argv[1], len(a), 'frames; isolated glitch frames:', bad)
