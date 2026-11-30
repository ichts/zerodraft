#!/usr/bin/env python3
"""Mux the 145 BPM bed + pinpoint SFX onto the four silent renders.
Music: audio/m676.mp3 (Epical Drums 01), in-point = music beat 20 so accents land on
video beats 8/16/24/...; cue times are absolute video frames / 60 (same grid as the cut).
usage: mux_four.py [tag ...]   tag in jia-full yi-full jia-feed yi-feed
"""
import subprocess, sys

BEAT0, BPM = 5.016, 145.01  # Epical Drums 01: first beat and fitted tempo
S = {  # sfx file, transient offset inside the file (librosa, measured in the open4 scout)
    "key": ("audio/sfx2542.mp3", 0.110), "click": ("audio/sfx2533.mp3", 0.004), "tick": ("audio/sfx1061.mp3", 0.187),
    "impact": ("audio/sfx788.mp3", 1.770), "deep": ("audio/sfx1143.mp3", 0.362), "whoosh": ("audio/sfx1490.mp3", 0.713),
}
fr = lambda n: n / 60
cue = lambda name, frame, g: f"{S[name][0]}:{fr(frame):.4f}:{S[name][1]}:{g}"
bd = lambda n: round(n * 3600 / 145)  # beat n in frames

FILMS = {
    # full grid: deny 198 (presses 202/213/228), room 497 (ticks 497/556/616, wipe 676,
    # throw 662 yi), clock 1191, kept 1323, copy 1493
    "jia-full": dict(dur=1670 / 60, ducks=[(fr(397), fr(676) + 3.5, 0.3), (fr(1191), fr(1323), 0.55)], sfx=[
        cue("key", 202, 0.9), cue("key", 213, 0.8), cue("key", 228, 0.7),
        cue("tick", 497, 0.95), cue("tick", 556, 0.95), cue("tick", 616, 0.95),
        cue("impact", 676, 0.9),
        cue("deep", 1323, 0.7), cue("click", 1493, 0.9),
    ]),
    "yi-full": dict(dur=1670 / 60, ducks=[(fr(397), fr(676) + 3.5, 0.3), (fr(1191), fr(1323), 0.55)], sfx=[
        cue("tick", 0, 0.85),
        cue("key", 274, 0.9), cue("key", 285, 0.8), cue("key", 300, 0.7),
        cue("tick", 497, 0.95), cue("tick", 556, 0.95), cue("tick", 616, 0.95),
        cue("whoosh", 662, 0.5), cue("impact", 676, 0.9),
        cue("deep", 1323, 0.7), cue("click", 1493, 0.9),
    ]),
    # feed grid: deny 149 (presses 153/168/183), room 372 (ticks 372/431/491, wipe 551,
    # throw 537 yi), clock 808, kept 940, copy 1109
    "jia-feed": dict(dur=1234 / 60, ducks=[(fr(311), fr(551) + 3.5, 0.3), (fr(808), fr(940), 0.55)], sfx=[
        cue("key", 153, 0.9), cue("key", 168, 0.8), cue("key", 183, 0.7),
        cue("tick", 372, 0.95), cue("tick", 431, 0.95), cue("tick", 491, 0.95),
        cue("impact", 551, 0.9),
        cue("deep", 940, 0.7), cue("click", 1109, 0.9),
    ]),
    "yi-feed": dict(dur=1234 / 60, ducks=[(fr(276), fr(551) + 3.5, 0.3), (fr(808), fr(940), 0.55)], sfx=[
        cue("tick", 0, 0.85),
        cue("key", 153, 0.9), cue("key", 168, 0.8), cue("key", 183, 0.7),
        cue("tick", 372, 0.95), cue("tick", 431, 0.95), cue("tick", 491, 0.95),
        cue("whoosh", 537, 0.5), cue("impact", 551, 0.9),
        cue("deep", 940, 0.7), cue("click", 1109, 0.9),
    ]),
}

which = sys.argv[1:] or list(FILMS)
for tag in which:
    spec = FILMS[tag]
    cap = {"jia-full": "JiaFull", "yi-full": "YiFull", "jia-feed": "JiaFeed", "yi-feed": "YiFeed"}[tag]
    silent = {"jia-full": "JiaFull-silent.mp4", "yi-full": "YiFull-silent3.mp4",
              "jia-feed": "JiaFeed-silent.mp4", "yi-feed": "YiFeed-silent3.mp4"}[tag]
    cmd = ["python3", "mux.py", f"out/{silent}", f"out/{tag}.mp4", "audio/m676.mp3",
           f"{BEAT0 + 20 * 60 / BPM:.3f}", f"{spec['dur']:.5f}",
           "--duck", *[f"{x:.3f}:{y:.3f}:{g}" for x, y, g in spec["ducks"]],
           "--sfx", *spec["sfx"]]
    print(" ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)
print("mux done")
