#!/usr/bin/env python3
"""Mux music + the synthesized SFX layer onto the four silent v7 renders.
Music: audio/m676.mp3 (Epical Drums 01), in-point = music beat 20 (same as v6/four-films),
145 BPM grid preserved; every cut sits on an integer beat so sync holds by construction.
SFX: the synthesized layer (synth_sfx.py) enters at t=0, cues already on absolute frames.
usage: python3 mux_v7.py [tag ...]   tag in full-P full-K feed-P feed-K"""
import subprocess, sys

BEAT0, BPM = 5.016, 145.01
IN_S = f"{BEAT0 + 20 * 60 / BPM:.3f}"  # 13.291
DUR = {"full": 3674 / 60, "feed": 3327 / 60}
# duck the bed under the countdown and under the AI hand-off
DUCKS = {
    "full": [(1700 / 60, 1887 / 60 + 1.0, 0.3), (3029 / 60, 3426 / 60, 0.5)],
    "feed": [(1520 / 60, 1688 / 60 + 1.0, 0.3), (2731 / 60, 3079 / 60, 0.5)],
}

which = sys.argv[1:] or ["full-P", "full-K", "feed-P", "feed-K"]
for tag in which:
    size = tag.split("-")[0]
    ducks = [f"{a:.3f}:{b:.3f}:{g}" for a, b, g in DUCKS[size]]
    cmd = ["python3", "mux.py", f"out/{tag}-silent.mp4", f"out/{tag}.mp4", "audio/m676.mp3",
           IN_S, f"{DUR[size]:.5f}", "--duck", *ducks, "--sfx", f"out/sfx-{size}.wav:0:0:1"]
    print(" ".join(cmd), flush=True)
    with open(f"out/{tag}-mux.log", "w") as log:
        subprocess.run(cmd, stdout=log, stderr=subprocess.STDOUT, check=True)
    print(tag, "muxed", flush=True)
print("mux done")
