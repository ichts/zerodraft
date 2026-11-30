#!/usr/bin/env python3
"""Same source, 145 BPM in-point and two-pass mux as the original full cut."""
import subprocess

BASE = "/var/tmp/2026-09-24-wid-gtm-3"
AUDIO = BASE + "/audio/"
SFX = {"key": ("sfx2542.mp3", .110), "tick": ("sfx1061.mp3", .187), "impact": ("sfx788.mp3", 1.770), "deep": ("sfx1143.mp3", .362), "whoosh": ("sfx1490.mp3", .713)}
BEAT = lambda n: round(n * 3600 / 145) / 60
CUES = {
    "A": [("key", 16, .9), ("tick", 22, .8), ("impact", 24, .9), ("key", 29, .9), ("deep", 58, .7)],
    "B": [("key", 12, .9), ("tick", 20, .8), ("impact", 24, .9), ("key", 33, .9), ("deep", 58, .7)],
    "C": [("key", 16, .9), ("tick", 18, .8), ("impact", 18, .9), ("key", 20, .9), ("deep", 48, .7), ("deep", 58, .7)],
}
OUT = "/Users/ichts/firstmate-homes/first-line/data/zd-wid-gtm-3"
for name, cues in CUES.items():
    args = ["python3", BASE + "/mux.py", BASE + f"/out/{name}-silent.mp4", OUT + f"/{name}.mp4", AUDIO + "m676.mp3", f"{5.016 + 20 * 60 / 145.01:.3f}", str(1690 / 60), "--sfx"]
    args += [f"{AUDIO + SFX[k][0]}:{BEAT(n):.4f}:{SFX[k][1]}:{gain}" for k, n, gain in cues]
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL)
    print(name, "mux OK")
