#!/usr/bin/env python3
"""Extract real poster + story frames from the four finished films into films/frames/.
Run after mux_four.py. Every image is a true frame of the delivered H.264 file.
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "films", "frames")
os.makedirs(OUT, exist_ok=True)

# tag -> [(name, frame), ...]  story beats, frame numbers on the 60 fps timeline
BEATS = {
    "jia-full": [
        ("1-opening", 30), ("2-deny", 214), ("3-silence", 450), ("4-countdown", 510),
        ("5-erase-words", 640), ("6-wipe-lost", 680), ("7-report", 800), ("8-montage", 900),
        ("9-clock", 1210), ("10-kept", 1370), ("11-copy", 1480), ("12-endcard", 1600),
    ],
    "yi-full": [
        ("1-cold-open", 16), ("2-typing", 120), ("3-deny", 280), ("4-fold", 525),
        ("5-ball", 620), ("6-throw-lost", 672), ("7-deep-cut", 690), ("8-release", 760),
        ("9-montage", 860), ("10-kept", 1370), ("11-copy", 1480), ("12-endcard", 1600),
    ],
    "jia-feed": [
        ("1-opening", 30), ("2-deny", 160), ("3-countdown", 400), ("4-erase-words", 520),
        ("5-wipe-lost", 553), ("6-report", 630), ("7-montage", 700), ("8-kept", 960),
        ("9-copy", 1096), ("10-endcard", 1180),
    ],
    "yi-feed": [
        ("1-cold-open", 16), ("2-deny", 200), ("3-fold", 420), ("4-ball", 520),
        ("5-throw-lost", 542), ("6-deep-cut", 570), ("7-montage", 660), ("8-kept", 960),
        ("9-copy", 1096), ("10-endcard", 1180),
    ],
}

def main():
    for tag, beats in BEATS.items():
        src = os.path.join(HERE, "out", f"{tag}.mp4")
        if not os.path.exists(src):
            print(f"SKIP {tag}: out/{tag}.mp4 missing")
            continue
        for name, frame in beats:
            dst = os.path.join(OUT, f"{tag}-{name}.png")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-vf",
                            f"select=eq(n\\,{frame})", "-frames:v", "1", dst], check=True)
            if not os.path.exists(dst) or os.path.getsize(dst) == 0:
                print(f"FAIL {dst}")
                sys.exit(1)
        print(f"{tag}: {len(beats)} frames")

if __name__ == "__main__":
    main()
