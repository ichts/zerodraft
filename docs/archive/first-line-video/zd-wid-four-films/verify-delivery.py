#!/usr/bin/env python3
"""verify-delivery.py - acceptance gate for the four-films delivery.

Checks BOTH copies (Desktop and data/films):
  1. index.html present, non-empty, all local relative links resolve to existing
     non-empty files inside the same directory (offline file:// requirement).
  2. the four H.264/AAC MP4s: present, codec, resolution/aspect (16:9 and 1:1),
     duration window (full 24-29 s, feed 18-23 s).
  3. real frame posters: frames/ holds the expected per-film beat PNGs, non-empty.
Exit 0 only when everything passes. Prints ffprobe evidence per film.
"""
import os, re, subprocess, sys

DELIVERIES = [
    os.path.expanduser("~/Desktop/Write It Down - Four Films"),
    "/Users/ichts/firstmate-homes/first-line/data/zd-wid-four-films/films",
]
FILMS = {
    "jia-full": dict(w=1920, h=1080, dmin=24.0, dmax=29.0),
    "yi-full": dict(w=1920, h=1080, dmin=24.0, dmax=29.0),
    "jia-feed": dict(w=1080, h=1080, dmin=18.0, dmax=23.0),
    "yi-feed": dict(w=1080, h=1080, dmin=18.0, dmax=23.0),
}
FRAME_BEATS = {
    "jia-full": ["1-opening", "2-deny", "4-countdown", "5-erase-words", "6-wipe-lost", "10-kept", "12-endcard"],
    "yi-full": ["1-cold-open", "3-deny", "4-fold", "5-ball", "6-throw-lost", "10-kept", "12-endcard"],
    "jia-feed": ["1-opening", "2-deny", "3-countdown", "4-erase-words", "5-wipe-lost", "8-kept", "10-endcard"],
    "yi-feed": ["1-cold-open", "2-deny", "3-fold", "4-ball", "5-throw-lost", "8-kept", "10-endcard"],
}

def ffprobe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_name,codec_type,width,height:format=duration,size", "-of", "json", path],
        capture_output=True, text=True, check=True).stdout
    import json
    return json.loads(out)

def check_dir(base, errors):
    if not os.path.isdir(base):
        errors.append(f"{base}: MISSING directory")
        return
    print(f"== {base}")
    idx = os.path.join(base, "index.html")
    if not os.path.isfile(idx) or os.path.getsize(idx) == 0:
        errors.append(f"{base}: index.html missing or empty")
        return
    html = open(idx, encoding="utf-8").read()
    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    local = [r for r in refs if not r.startswith(("http", "#", "mailto", "data:"))]
    for r in local:
        p = os.path.normpath(os.path.join(base, r.split("?")[0]))
        if not os.path.exists(p):
            errors.append(f"{base}: broken link {r}")
        elif os.path.getsize(p) == 0:
            errors.append(f"{base}: zero-byte link {r}")
    print(f"   index.html: {len(local)} local refs, all exist" if not errors else f"   index.html refs checked")
    for tag, spec in FILMS.items():
        mp4 = os.path.join(base, f"{tag}.mp4")
        if not os.path.isfile(mp4) or os.path.getsize(mp4) == 0:
            errors.append(f"{base}: {tag}.mp4 missing or empty")
            continue
        try:
            info = ffprobe(mp4)
        except Exception as e:
            errors.append(f"{base}: {tag}.mp4 ffprobe failed: {e}")
            continue
        streams = info.get("streams", [])
        v = [s for s in streams if s.get("codec_type") == "video"]
        a = [s for s in streams if s.get("codec_type") == "audio"]
        dur = float(info.get("format", {}).get("duration", 0))
        ok = True
        if not v or v[0].get("codec_name") != "h264":
            errors.append(f"{base}: {tag}.mp4 video codec not h264"); ok = False
        if not a or a[0].get("codec_name") not in ("aac",):
            errors.append(f"{base}: {tag}.mp4 audio codec not aac"); ok = False
        if not v or v[0].get("width") != spec["w"] or v[0].get("height") != spec["h"]:
            errors.append(f"{base}: {tag}.mp4 size {v[0].get('width')}x{v[0].get('height')} != {spec['w']}x{spec['h']}"); ok = False
        if not (spec["dmin"] <= dur <= spec["dmax"]):
            errors.append(f"{base}: {tag}.mp4 duration {dur:.2f}s outside {spec['dmin']}-{spec['dmax']}"); ok = False
        print(f"   {tag}.mp4: h264 {spec['w']}x{spec['h']} {dur:.2f}s aac={bool(a)} size={os.path.getsize(mp4)}B {'OK' if ok else 'FAIL'}")
        for beat in FRAME_BEATS[tag]:
            fp = os.path.join(base, "frames", f"{tag}-{beat}.png")
            if not os.path.isfile(fp) or os.path.getsize(fp) == 0:
                errors.append(f"{base}: frames/{tag}-{beat}.png missing or empty")
    n_frames = len([f for f in os.listdir(os.path.join(base, "frames"))]) if os.path.isdir(os.path.join(base, "frames")) else 0
    print(f"   frames/: {n_frames} posters")

def main():
    errors = []
    for base in DELIVERIES:
        before = len(errors)
        check_dir(base, errors)
        if len(errors) == before:
            print(f"   -> {base}: PASS")
    if errors:
        print("\nFAILURES:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("\nALL CHECKS PASSED (exit 0)")

if __name__ == "__main__":
    main()
