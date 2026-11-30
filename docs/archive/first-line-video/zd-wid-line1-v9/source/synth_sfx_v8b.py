#!/usr/bin/env python3
"""Synthesize the v8 SFX layers (same generators as v7, no downloads or licensed samples)
and place every cue on the absolute frame grid of the v8b cuts.
v8 differences: three soft keys for the typed dots on card 1, no A'-retreat ticks and no
paper-ball crunch (both scenes are gone), a settle tone on the wiped page, a steadier and
slower typing stream for the restart flow.
Output: out/sfx-full.wav (2284 frames), out/sfx-feed.wav (1291 frames), 48 kHz stereo.
usage: python3 synth_sfx_v8b.py"""
import numpy as np, wave

SR = 48000
CUTS = {
    "full": [0, 99, 273, 372, 546, 646, 745, 993, 1092, 1241, 1390, 1564, 1862, 2011, 2210, 2284],
    "feed": [0, 99, 199, 298, 397, 447, 497, 646, 695, 844, 993, 1092, 1192, 1291],
}

def t_of(n):
    return np.arange(int(n)) / SR

def env(n, a, r, hold=1.0):
    e = np.ones(n) * hold
    na, nr = int(a * SR), int(r * SR)
    if na > 0: e[:na] = np.linspace(0, hold, na)
    if nr > 0: e[-nr:] *= np.linspace(1, 0, nr)
    return e

def bp_noise(n, lo, hi, seed=0):
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, n)

def sweep_noise(n, f0, f1, q=8.0, seed=1):
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    lp = 0.0
    for i in range(n):
        fc = f0 * (f1 / f0) ** (i / max(1, n - 1))
        w = 2 * np.pi * fc / SR
        alpha = w / (w + 1 / q)
        lp += alpha * (x[i] - lp)
        out[i] = lp
    return out / (np.abs(out).max() + 1e-9)

def keypress(gain=1.0, seed=3):
    n = int(0.05 * SR)
    s = bp_noise(n, 2000, 5500, seed) * env(n, 0.0008, 0.045)
    s += 0.5 * np.sin(2 * np.pi * 175 * t_of(n)) * env(n, 0.001, 0.03)
    return gain * s / (np.abs(s).max())

def impact(gain=1.0):
    n = int(0.6 * SR)
    s = np.sin(2 * np.pi * 54 * t_of(n) * (1 + 0.4 * np.exp(-t_of(n) * 18))) * np.exp(-t_of(n) * 7)
    s += 0.7 * bp_noise(n, 60, 900, 7) * np.exp(-t_of(n) * 22)
    m = int(0.02 * SR)
    s[:m] += 0.25 * bp_noise(m, 1500, 6000, 8) * np.exp(-t_of(m) * 200)
    return gain * s / (np.abs(s).max())

def whoosh(down=True, gain=1.0):
    n = int(0.55 * SR)
    f0, f1 = (3200, 420) if down else (380, 2600)
    s = sweep_noise(n, f0, f1, 6.0, 11 if down else 12)
    s *= env(n, 0.16, 0.24) * np.sin(np.pi * np.arange(n) / n) ** 0.5
    return gain * s

def tick(freq=1150, gain=1.0):
    n = int(0.05 * SR)
    s = np.sin(2 * np.pi * freq * t_of(n)) * env(n, 0.001, 0.042)
    s += 0.3 * bp_noise(n, 2500, 7000, 21) * env(n, 0.0006, 0.02)
    return gain * s / (np.abs(s).max())

def end_tone(gain=1.0):
    n = int(1.6 * SR)
    s = np.sin(2 * np.pi * 220 * t_of(n)) + 0.6 * np.sin(2 * np.pi * 330 * t_of(n)) + 0.25 * np.sin(2 * np.pi * 440 * t_of(n))
    return gain * s / 1.85 * env(n, 0.05, 1.1)

def pad(gain=1.0):
    n = int(3.2 * SR)
    s = np.sin(2 * np.pi * 55 * t_of(n)) + 0.7 * np.sin(2 * np.pi * 82.5 * t_of(n)) + 0.3 * np.sin(2 * np.pi * 110 * t_of(n))
    return gain * s / 2.0 * env(n, 0.9, 1.0)

def swish(gain=1.0):
    n = int(0.32 * SR)
    s = sweep_noise(n, 2600, 900, 5.0, 41) * env(n, 0.06, 0.18)
    return gain * s

def pop(gain=1.0):
    n = int(0.07 * SR)
    f = 900 * np.exp(-t_of(n) * 30) + 420
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.055)
    return gain * s / (np.abs(s).max())

def chime(gain=1.0):
    n = int(0.9 * SR)
    def pluck(f, at):
        m = n - int(at * SR)
        x = np.zeros(n)
        x[int(at * SR):] = (np.sin(2 * np.pi * f * t_of(m)) + 0.4 * np.sin(2 * np.pi * 2 * f * t_of(m))) * env(m, 0.004, 0.7)
        return x
    s = pluck(659, 0) + 0.8 * pluck(880, 0.14)
    return gain * s / (np.abs(s).max())

def deep(gain=1.0):
    n = int(2.6 * SR)
    s = np.sin(2 * np.pi * 49 * t_of(n)) + 0.6 * np.sin(2 * np.pi * 73.5 * t_of(n)) + 0.2 * bp_noise(n, 40, 200, 55)
    return gain * s / 1.8 * env(n, 0.25, 1.6)

def typing_stream(dur_s, gain=1.0, base=0.062, spread=0.03):
    # v7 sprint: base .062/spread .03 (~77 ms/press). v8 flow passes a slower cadence.
    n = int(dur_s * SR)
    s = np.zeros(n)
    rng = np.random.default_rng(97)
    t = 0.0
    while t < dur_s - 0.06:
        k = keypress(0.5 + 0.5 * float(rng.random()), int(rng.integers(1, 9999)))
        i = int(t * SR)
        s[i:i + len(k)] += k[:max(0, n - i)]
        t += base + spread * float(rng.random())
    return gain * s

CUES = {
    "full": [
        # the establishing type (shot 2, from zero - kept from v6)
        (99, lambda: typing_stream(2.5, 0.5)),
        # the three typed dots on the carried line (shot 4)
        (422, lambda: keypress(0.5, 71)), (447, lambda: keypress(0.55, 72)), (471, lambda: keypress(0.6, 73)),
        # DELETE deny (shot 7, jia effect)
        (774, lambda: keypress(0.45)), (819, lambda: keypress(0.95)), (822, lambda: impact(0.95)), (833, lambda: tick(1500, 0.5)),
        # the second line typed on the carried draft (shot 9)
        (1106, lambda: typing_stream(2.4, 0.55)),
        # warn + 3 2 1 + wipe (shot 10)
        (1253, lambda: pad(0.5)), (1266, lambda: tick(1150, 0.9)), (1316, lambda: tick(1150, 0.95)), (1366, lambda: tick(1150, 1.0)),
        (1390, lambda: whoosh(False, 0.75)), (1392, lambda: impact(0.85)),
        # the wiped page verdict + restart line (shot 11)
        (1396, lambda: end_tone(0.7)), (1435, lambda: pop(0.5)),
        # the restart: sentence retyped, then the session montage (shots 11-12)
        (1508, lambda: typing_stream(2.6, 0.6)),
        (1574, lambda: typing_stream(8.0, 0.7, 0.105, 0.05)),
        # the kept page (shot 13) and the end card (shot 14)
        (1872, lambda: chime(0.55)), (2011, lambda: deep(0.75)),
    ],
    "feed": [
        (99, lambda: typing_stream(1.6, 0.5)),
        (323, lambda: keypress(0.5, 71)), (348, lambda: keypress(0.55, 72)), (373, lambda: keypress(0.6, 73)),
        (525, lambda: keypress(0.45)), (571, lambda: keypress(0.95)), (574, lambda: impact(0.95)), (585, lambda: tick(1500, 0.5)),
        (709, lambda: typing_stream(2.4, 0.55)),
        (856, lambda: pad(0.5)), (869, lambda: tick(1150, 0.9)), (919, lambda: tick(1150, 0.95)), (969, lambda: tick(1150, 1.0)),
        (993, lambda: whoosh(False, 0.75)), (995, lambda: impact(0.85)),
        (997, lambda: end_tone(0.7)), (1023, lambda: pop(0.5)),
        (1063, lambda: typing_stream(2.2, 0.6)),
        (1102, lambda: chime(0.55)), (1192, lambda: deep(0.75)),
    ],
}

for name, cues in CUES.items():
    total = int(CUTS[name][-1] * SR / 60)
    mix = np.zeros(total)
    for frame, gen in cues:
        s = gen()
        i = int(frame * SR / 60)
        j = min(total, i + len(s))
        mix[i:j] += s[:j - i]
    peak = np.abs(mix).max()
    mix = mix / peak * 0.85
    data = (np.stack([mix, mix], axis=1) * 32767).astype(np.int16)
    with wave.open(f"out/sfx-{name}.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(data.tobytes())
    print(f"sfx-{name}.wav: {total/SR:.3f}s peak {peak:.3f} cues {len(cues)}")
print("done")
