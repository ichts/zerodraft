import sys, glob
from PIL import Image

def band_height(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    px = im.load()
    # wall color ~ (216,210,194); paper ~ (247,245,233)
    def is_wall(c):
        return abs(c[0]-216) <= 6 and abs(c[1]-210) <= 6 and abs(c[2]-194) <= 6
    # sample columns across the frame; a row counts as band-row if all samples are wall-ish
    xs = [int(w*f) for f in (0.08, 0.25, 0.5, 0.75, 0.92)]
    n = 0
    for y in range(h):
        if all(is_wall(px[x,y]) for x in xs):
            n += 1
        else:
            break
    return n, w, h

total = 0; bad = []
files = sorted(glob.glob(sys.argv[1]))
for i, f in enumerate(files):
    n, w, h = band_height(f)
    if n > 2:  # tolerate 2px antialias
        bad.append((i+1, n))
print('frames', len(files), 'size', w, h, 'band>2px:', len(bad))
# summarize intervals
ivs = []
for fr, n in bad:
    if ivs and ivs[-1][1] == fr - 1 and abs(ivs[-1][3] - n) < 12:
        ivs[-1][1] = fr; ivs[-1][2] = max(ivs[-1][2], n); ivs[-1][3] = n
    else:
        ivs.append([fr, fr, n, n])
for a,b,mx,last in ivs:
    print(f'  frames {a}-{b} (1-based) max_band={mx}px last={last}')
