#!/usr/bin/env python3
"""Synthesize the v7 SFX layers (no downloads, no licensed samples: every sound is
generated here with numpy) and place every cue on the absolute frame grid of the two cuts.
Output: out/sfx-full.wav (3674 frames), out/sfx-feed.wav (3327 frames), 48 kHz stereo.
usage: python3 synth_sfx.py"""
import numpy as np, wave

SR = 48000
CUTS = {
    "full": [0, 199, 397, 695, 894, 1092, 1341, 1639, 1887, 2234, 2383, 2830, 3029, 3426, 3674],
    "feed": [0, 199, 397, 646, 844, 1043, 1241, 1490, 1688, 1986, 2135, 2532, 2731, 3079, 3327],
}

def t_of(n):
    # n is a SAMPLE count here; every caller passes sample buffers
    return np.arange(int(n)) / SR

def env(n, a, r, hold=1.0):
    """attack/release envelope, n samples"""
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
    """noise through a moving band-pass (one pole pair per sample block approximation)"""
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    y = 0.0
    lp = 0.0
    for i in range(n):
        fc = f0 * (f1 / f0) ** (i / max(1, n - 1))
        w = 2 * np.pi * fc / SR
        alpha = w / (w + 1 / q)  # coarse one-pole; good enough for a whoosh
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

def crunch(gain=1.0):
    n = int(0.4 * SR)
    s = np.zeros(n)
    for k, (at, g) in enumerate([(0, 1.0), (0.045, 0.75), (0.1, 0.5)]):
        m = int(0.09 * SR)
        i = int(at * SR)
        s[i:i + m] += g * bp_noise(m, 150, 2200, 31 + k) * env(m, 0.002, 0.08)
    s += 0.6 * np.sin(2 * np.pi * 88 * t_of(n)) * np.exp(-t_of(n) * 16)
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

def typing_stream(dur_s, gain=1.0):
    n = int(dur_s * SR)
    s = np.zeros(n)
    rng = np.random.default_rng(97)
    t = 0.0
    while t < dur_s - 0.06:
        k = keypress(0.5 + 0.5 * float(rng.random()), int(rng.integers(1, 9999)))
        i = int(t * SR)
        s[i:i + len(k)] += k[:max(0, n - i)]
        t += 0.062 + 0.03 * float(rng.random())
    return gain * s

CUES = {
    "full": [
        (964, lambda: keypress(0.45)), (993, lambda: keypress(0.95)), (996, lambda: impact(0.95)), (1010, lambda: tick(1500, 0.5)),
        (1132, lambda: whoosh(True, 0.7)), (1132, lambda: tick(900, 0.5)), (1156, lambda: tick(850, 0.45)), (1180, lambda: tick(800, 0.4)), (1204, lambda: tick(750, 0.35)),
        (1700, lambda: pad(0.5)), (1738, lambda: tick(1150, 0.9)), (1787, lambda: tick(1150, 0.95)), (1837, lambda: tick(1150, 1.0)),
        (1977, lambda: whoosh(False, 0.75)), (2015, lambda: crunch(0.9)), (2017, lambda: impact(0.8)), (2030, lambda: end_tone(0.7)),
        (2383, lambda: typing_stream(5.0, 0.8)),
        (2850, lambda: swish(0.6)), (2950, lambda: keypress(0.9)), (2958, lambda: pop(0.7)),
        (3059, lambda: keypress(0.8)), (3093, lambda: tick(1000, 0.45)), (3119, lambda: tick(950, 0.4)), (3141, lambda: tick(950, 0.4)), (3163, lambda: tick(950, 0.4)), (3185, lambda: tick(950, 0.4)), (3207, lambda: tick(950, 0.4)), (3329, lambda: chime(0.55)),
        (3426, lambda: deep(0.75)),
    ],
    "feed": [
        (914, lambda: keypress(0.45)), (943, lambda: keypress(0.95)), (946, lambda: impact(0.95)), (960, lambda: tick(1500, 0.5)),
        (1075, lambda: whoosh(True, 0.7)), (1075, lambda: tick(900, 0.5)), (1099, lambda: tick(850, 0.45)), (1123, lambda: tick(800, 0.4)), (1147, lambda: tick(750, 0.35)),
        (1520, lambda: pad(0.5)), (1564, lambda: tick(1150, 0.9)), (1614, lambda: tick(1150, 0.95)), (1664, lambda: tick(1150, 1.0)),
        (1768, lambda: whoosh(False, 0.75)), (1801, lambda: crunch(0.9)), (1803, lambda: impact(0.8)), (1815, lambda: end_tone(0.7)),
        (2135, lambda: typing_stream(4.333, 0.8)),
        (2552, lambda: swish(0.6)), (2652, lambda: keypress(0.9)), (2660, lambda: pop(0.7)),
        (2761, lambda: keypress(0.8)), (2795, lambda: tick(1000, 0.45)), (2815, lambda: tick(950, 0.4)), (2835, lambda: tick(950, 0.4)), (2855, lambda: tick(950, 0.4)), (2875, lambda: tick(950, 0.4)), (2895, lambda: tick(950, 0.4)), (3031, lambda: chime(0.55)),
        (3079, lambda: deep(0.75)),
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
