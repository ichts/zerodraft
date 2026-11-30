#!/usr/bin/env python3
"""Music in-points + SFX cue sheets for the full 16:9 cut and the 1:1 feed cut. Cue times use the same
frame-quantised 145 BPM grid as Full.tsx / Feed.tsx (beatGrid), so picture and sound share one grid."""
import subprocess, sys

A = "audio/"
S = {  # sfx file, transient offset inside the file (librosa, measured in the previous scout)
    "key": (A + "sfx2542.mp3", 0.110), "click": (A + "sfx2533.mp3", 0.004), "tick": (A + "sfx1061.mp3", 0.187),
    "impact": (A + "sfx788.mp3", 1.770), "deep": (A + "sfx1143.mp3", 0.362), "whoosh": (A + "sfx1490.mp3", 0.713),
}
b = lambda n, extra=0: (round(n * 3600 / 145) + extra) / 60
cue = lambda name, t, g: f"{S[name][0]}:{t:.4f}:{S[name][1]}:{g}"
BEAT0, BPM = 5.016, 145.01  # Epical Drums 01: first beat and fitted tempo


def mux(tag, inbeat, dur, ducks, cues):
    cmd = ["python3", "mux.py", f"out/{tag}-silent.mp4", f"out/{tag}.mp4", A + "m676.mp3", f"{BEAT0 + inbeat * 60 / BPM:.3f}", str(dur),
           "--duck", *[f"{x:.3f}:{y:.3f}:{g}" for x, y, g in ducks], "--sfx", *cues]
    subprocess.run(cmd, check=True)


which = sys.argv[1:] or ["full", "feed"]
if "full" in which:  # in-point = music beat 20 -> accents on video beats 8/16/24/28/36/44/52/60
    mux("full", 20, 1690 / 60, [(b(10), b(16), 0.3), (b(48), b(52), 0.55)], [
        cue("key", b(6), 0.9), cue("key", b(6, 19), 0.8), cue("key", b(6, 36), 0.7),
        *[cue("tick", b(n), 1.0) for n in (10, 12, 14)],
        cue("impact", b(16), 0.9),
        cue("key", b(24), 0.9), cue("whoosh", b(28), 0.3), cue("whoosh", b(36), 0.3),
        *[cue("tick", b(n), 0.9) for n in (48, 49, 50)],
        cue("deep", b(52), 0.7), cue("click", b(60), 0.9), cue("whoosh", b(62), 0.5),
    ])
if "feed" in which:  # in-point = music beat 22 -> accents on video beats 6/14/22
    mux("feed", 22, 15, [(0, b(6), 0.35)], [
        *[cue("tick", b(n), 1.0) for n in (0, 2, 4)],
        cue("impact", b(6), 0.9),
        cue("key", b(10), 0.9), cue("key", b(10, 19), 0.8), cue("key", b(10, 36), 0.7),
        cue("key", b(14), 0.9), cue("whoosh", b(16), 0.3),
        cue("deep", b(22), 0.7), cue("click", b(30), 0.9), cue("whoosh", b(31), 0.5),
    ])
