#!/usr/bin/env python3
"""Mux music + the synthesized SFX layer onto the two v8b K renders.
Music: audio/m676.mp3 (Epical Drums 01), in-point chosen so music beat 20 lands exactly on
the DELETE press (full: frame 819 = 13.650 s, feed: frame 571 = 9.517 s); 145 BPM grid
preserved, every cut sits on an integer beat so sync holds by construction.
SFX: the synthesized layer (synth_sfx_v8b.py) enters at t=0, cues already on absolute frames.
usage: python3 mux_v8b.py [tag ...]   tag in full-K feed-K"""
import subprocess, sys

DUR = {"full": 2284 / 60, "feed": 1291 / 60}
# duck the bed under the countdown/wipe and under the kept-page payoff
DUCKS = {
    "full": [(1253 / 60, 1396 / 60 + 1.0, 0.3), (1862 / 60, 2011 / 60, 0.5)],
    "feed": [(856 / 60, 997 / 60 + 1.0, 0.3), (1092 / 60, 1192 / 60, 0.5)],
}

which = sys.argv[1:] or ["full-K", "feed-K"]
for tag in which:
    size = tag.split("-")[0]
    press_s = {"full": 819 / 60, "feed": 571 / 60}[size]
    beat0 = press_s - 20 * 60 / 145.01
    in_s = f"{beat0 + 20 * 60 / 145.01:.3f}"
    ducks = [f"{a:.3f}:{b:.3f}:{g}" for a, b, g in DUCKS[size]]
    cmd = ["python3", "mux.py", f"out/{tag}-silent.mp4", f"out/{tag}.mp4", "audio/m676.mp3",
           in_s, f"{DUR[size]:.5f}", "--duck", *ducks, "--sfx", f"out/sfx-{size}.wav:0:0:1"]
    print(" ".join(cmd), flush=True)
    with open(f"out/{tag}-mux.log", "w") as log:
        subprocess.run(cmd, stdout=log, stderr=subprocess.STDOUT, check=True)
    print(tag, "muxed", flush=True)
print("mux done")
