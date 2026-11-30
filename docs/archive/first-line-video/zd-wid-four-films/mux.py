#!/usr/bin/env python3
"""Mux music + beat-aligned SFX onto a silent render. Adapted from fz-launch-video-music/mux.py (60 fps, seconds).
usage: mux.py VIDEO OUT MUSIC IN_S DUR_S [--duck T0:T1:GAIN ...] [--sfx PATH:AT_S:ALIGN_S:GAIN ...]
  AT_S    video time where the SFX transient must land
  ALIGN_S offset of that transient inside the SFX file (measured with librosa)
Two-pass loudnorm to -14 LUFS / -1.5 dBTP, AAC 192k 48 kHz stereo, video stream copied, +faststart.
"""
import json, subprocess, sys

vin, out, music, inpt, dur = sys.argv[1:6]
inpt, dur = float(inpt), float(dur)
ducks, sfx, mode = [], [], None
for a in sys.argv[6:]:
    if a in ("--duck", "--sfx"):
        mode = a
        continue
    (ducks if mode == "--duck" else sfx).append(a.split(":"))
FADE = 1.2

vol = "1"
for t0, t1, g in ducks:
    vol = f"if(between(t,{t0},{t1}),{g},{vol})"
args = ["-ss", f"{inpt}", "-t", f"{dur}", "-i", music]
parts = [
    f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='{vol}':eval=frame,"
    f"afade=t=in:st=0:d=0.02,afade=t=out:st={dur - FADE}:d={FADE}[m]"
]
labels = ["[m]"]
for k, (path, at, align, gain) in enumerate(sfx, 1):
    lead = float(at) - float(align)
    ms = int(round(max(0.0, lead) * 1000))
    trim = f"atrim=start={-lead:.4f},asetpts=PTS-STARTPTS," if lead < 0 else ""  # cue at t~0: cut the pre-roll instead
    args += ["-i", path]
    parts.append(f"[{k}:a]{trim}aformat=sample_rates=48000:channel_layouts=stereo,volume={gain},adelay={ms}|{ms}[s{k}]")
    labels.append(f"[s{k}]")
mix = f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=first,atrim=0:{dur}[mx]"
base = ";".join(parts + [mix])


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=True)


r = run(["ffmpeg", "-hide_banner", *args, "-filter_complex", base + ";[mx]loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[o]", "-map", "[o]", "-f", "null", "-"])
m = json.loads(r.stderr[r.stderr.rfind("{"): r.stderr.rfind("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
shifted = base
for k in range(len(labels) - 1, -1, -1):
    shifted = shifted.replace(f"[{k}:a]", f"[{k + 1}:a]")
cmd = ["ffmpeg", "-y", "-hide_banner", "-i", vin, *args, "-filter_complex", shifted + f";[mx]{ln},aresample=48000,alimiter=limit=0.7:level=false[o]",
       "-map", "0:v", "-map", "[o]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-shortest", "-movflags", "+faststart", out]
print(" ".join(cmd))
run(cmd)
r = run(["ffmpeg", "-hide_banner", "-i", out, "-af", "ebur128=peak=true", "-f", "null", "-"])
print("\n".join(r.stderr.strip().splitlines()[-12:]))
