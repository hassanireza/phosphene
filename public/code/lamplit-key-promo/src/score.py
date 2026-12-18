"""LAMPLIT KEY promo v2 (240 BPM psytrance) - score and sound design, all synthesised from closed-form functions of time
(measure_plan / Umbra spirit): kick = sin(2*pi*int(f0 + df*exp(-k t))), bells = FM, pads = detuned saws, rain =
filtered noise + Poisson droplets, thunder = noise cracks + rolling sub bursts, morse = gated sines.

Everything that has a time reads it from cues.py, the same file the renderer reads, so picture and sound cannot drift.
The hardware sounds (key, sounder, relay, lamp, tape, ambience) are the game's own samples from lamplit-key/public/audio.

    python score.py            ->  out/score.wav (48 kHz stereo, 13.000 s)
"""
import os
import sys
from pathlib import Path

import numpy as np
import scipy.io.wavfile as wf
import scipy.signal as ss

import cues as Q

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
N = int(round((Q.DUR + 1.0) * SR))        # 1 s of tail room for reverb, trimmed at the end
RNG = np.random.default_rng(20261217)
TAU = 2 * np.pi


# ------------------------------------------------------------------ tiny DSP kit
def T(d):
    return np.arange(int(d * SR)) / SR


def sos(kind, fc, order=2):
    return ss.butter(order, fc, kind, fs=SR, output="sos")


def lp(x, fc, o=2):
    return ss.sosfilt(sos("low", fc, o), x)


def hp(x, fc, o=2):
    return ss.sosfilt(sos("high", fc, o), x)


def bp(x, lo, hi, o=2):
    return ss.sosfilt(sos("band", [lo, hi], o), x)


def noise(n):
    return RNG.standard_normal(n)


def smooth(x, ms):
    k = max(1, int(ms * SR / 1000))
    return np.convolve(x, np.ones(k) / k, mode="same")


class Bus:
    def __init__(self):
        self.L = np.zeros(N)
        self.R = np.zeros(N)

    def put(self, sig, t, g=1.0, pan=0.0):
        i = int(round(t * SR))
        if i >= N or i + len(sig) <= 0:
            return
        a, b = max(i, 0), min(i + len(sig), N)
        s = sig[a - i:b - i] * g
        th = (pan + 1) * np.pi / 4
        self.L[a:b] += s * np.cos(th)
        self.R[a:b] += s * np.sin(th)

    def put_st(self, l, r, t, g=1.0):
        i = int(round(t * SR))
        if i >= N:
            return
        b = min(i + len(l), N)
        self.L[i:b] += l[:b - i] * g
        self.R[i:b] += r[:b - i] * g

    def scale(self, env):
        self.L *= env
        self.R *= env


def sample(name):
    sr, x = wf.read(ROOT / "assets" / "sfx" / f"{name}.wav")
    x = x.astype(np.float64) / (32768.0 if x.dtype == np.int16 else 1.0)
    return x


# ------------------------------------------------------------------ voices
def kick(w=1.0, f0=38.0, df=85.0, k=28.0, dec=0.28, length=0.7):
    t = T(length)
    ph = TAU * (f0 * t + df * (1 - np.exp(-k * t)) / k)        # integral of f0 + df*exp(-k t)
    body = np.sin(ph) * np.exp(-t / dec)
    click = lp(noise(len(t)), 3500) * np.exp(-t / 0.004) * 0.35
    return w * (body + click)


def heart():
    lub = kick(0.95, 40, 55, 30, 0.16, 0.5)
    dub = np.zeros(int(0.7 * SR))
    d2 = kick(0.55, 46, 50, 32, 0.12, 0.4)
    dub[: len(lub)] += lub
    o = int(0.27 * SR)
    dub[o:o + len(d2)] += d2[: len(dub) - o]
    return dub


def snare(w=1.0, ghost=False):
    t = T(0.35)
    n = bp(noise(len(t)), 1800, 7500) * np.exp(-t / (0.05 if ghost else 0.11))
    body = np.sin(TAU * (170 + 60 * np.exp(-t * 60)) * t) * np.exp(-t / 0.05)
    snap = hp(noise(len(t)), 3000) * np.exp(-t / 0.006) * 0.6
    return w * (0.9 * n + 0.55 * body + snap) * (0.45 if ghost else 1.0)


def tick(w=1.0, f=7500):
    t = T(0.06)
    return w * hp(noise(len(t)), f) * np.exp(-t / 0.012)


def metal_hit(w=1.0, base=187.0, dec=1.0):
    t = T(2.4)
    y = np.zeros_like(t)
    for r, a, tau in [(1.0, 1.0, 1.0), (1.77, .8, .8), (2.79, .6, .65), (4.34, .45, .5), (6.9, .3, .35), (11.3, .2, .2)]:
        y += a * np.sin(TAU * base * r * t + r) * np.exp(-t / (tau * dec))
    return w * y * 0.25


def boom(w=1.0, long=True):
    t = T(4.0 if long else 1.6)
    sub = np.sin(TAU * (31 * t + 42 * (1 - np.exp(-5 * t)) / 5)) * np.exp(-t / (1.0 if long else 0.5))
    body = lp(noise(len(t)), 320) * np.exp(-t / 0.35)
    crack = hp(noise(len(t)), 1800) * np.exp(-t / 0.03)
    m = np.zeros(len(t))
    mh = metal_hit(1.0, 150, 1.4)[: len(t)]
    m[: len(mh)] = mh
    return w * (1.0 * sub + 0.85 * body + 0.55 * crack) + 0.6 * w * m * np.exp(-t / 1.2)


def bell(f, dur=3.0, idx=2.6, tau=1.6, ratio=2.41):
    t = T(dur)
    mod = idx * np.exp(-t / 0.45) * np.sin(TAU * ratio * f * t)
    y = np.sin(TAU * f * t + mod) * np.exp(-t / tau)
    y += 0.35 * np.sin(TAU * 2 * f * t) * np.exp(-t / (tau * 0.45))
    a = int(0.002 * SR)
    y[:a] *= np.linspace(0, 1, a)
    return y


def pluck(f, dur=0.7, bright=1.0):
    t = T(dur)
    ph = TAU * f * t
    y = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.33 * np.sin(3 * ph) + 0.22 * np.sin(4 * ph) * bright + 0.12 * np.sin(5 * ph) * bright)
    y *= np.exp(-t / 0.26)
    y += 0.6 * np.sin(TAU * 2.0 * f * t + 1.5 * np.exp(-t / 0.05) * np.sin(TAU * 3 * f * t)) * np.exp(-t / 0.18)
    a = int(0.0015 * SR)
    y[:a] *= np.linspace(0, 1, a)
    return y


def saw_voice(f_inst):
    ph = np.cumsum(f_inst) / SR
    return 2 * (ph % 1.0) - 1


def strings(notes, dur, att=0.5, rel=0.8, bright=0.5, vib=0.0035):
    """Detuned saw ensemble (L, R). `bright` crossfades a dark and a bright low-pass."""
    t = T(dur)
    L = np.zeros_like(t)
    R = np.zeros_like(t)
    vibr = vib * np.sin(TAU * 5.1 * t) * np.clip((t - 0.35) / 0.8, 0, 1)
    for f in notes:
        for cents, pan in [(-9, -0.6), (0, 0.0), (9, 0.6)]:
            fi = f * 2 ** (cents / 1200) * (1 + vibr)
            v = saw_voice(fi)
            L += v * np.cos((pan + 1) * np.pi / 4)
            R += v * np.sin((pan + 1) * np.pi / 4)
    env = np.minimum(np.clip(t / att, 0, 1), np.clip((dur - t) / rel, 0, 1)) ** 1.5
    out = []
    for ch in (L, R):
        dark, lite = lp(ch, 700), lp(ch, 3200)
        out.append((dark * (1 - bright) + lite * bright) * env / (3 * len(notes)))
    return out


def vox(notes, dur, att=0.6, rel=0.8):
    """Ghost choir: saws through 'ah' formants (700 / 1220 / 2600 Hz)."""
    t = T(dur)
    src = np.zeros_like(t)
    vibr = 0.004 * np.sin(TAU * 5.4 * t + 1.0)
    for f in notes:
        src += saw_voice(f * (1 + vibr)) + saw_voice(f * 1.004 * (1 + vibr))
    y = 1.0 * bp(src, 620, 780) + 0.55 * bp(src, 1100, 1350) + 0.2 * bp(src, 2400, 2800)
    env = np.minimum(np.clip(t / att, 0, 1), np.clip((dur - t) / rel, 0, 1)) ** 1.6
    return y * env / (2 * len(notes))


def thunder(w=1.0, dur=4.2):
    """crack + rolling rumble. Returns (L, R)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    outs = []
    for ch in range(2):
        crack = hp(noise(n), 1400) * np.exp(-t / 0.045) * 1.0
        crack += hp(noise(n), 900) * np.exp(-np.clip(t - 0.11, 0, None) / 0.06) * (t > 0.11) * 0.5
        rumble = np.zeros(n)
        for off, g, tau in [(0.02, 1.0, 0.9), (0.28, 0.75, 0.8), (0.62, 0.6, 0.9), (1.0, 0.45, 1.0), (1.5, 0.3, 0.9)]:
            e = np.clip((t - off) / 0.05, 0, 1) * np.exp(-np.clip(t - off, 0, None) / tau)
            rumble += g * e * lp(noise(n), 160 + 90 * RNG.random(), 3)
        out = 0.9 * crack + 3.2 * rumble
        outs.append(out)
    sub = np.sin(TAU * (34 * t + 12 * (1 - np.exp(-3 * t)) / 3)) * np.exp(-t / 1.1)
    return w * (outs[0] + 0.7 * sub), w * (outs[1] + 0.7 * sub)


def riser(dur, w=1.0):
    """filtered noise whose centre frequency climbs, + a rising tone. Ends abruptly (the caller leaves a gap)."""
    t = T(dur)
    x = noise(len(t))
    centres = [250, 500, 1000, 2000, 4000, 8000]
    y = np.zeros_like(t)
    for i, c in enumerate(centres):
        band = bp(x, c * 0.7, min(c * 1.4, 20000))
        pos = (i + 0.0) / (len(centres) - 1)
        wgt = np.exp(-((t / dur - pos) ** 2) / (2 * 0.22 ** 2))
        y += band * wgt
    tone = np.sin(TAU * np.cumsum(180 * 2 ** (t / dur * 3.2)) / SR)
    env = (t / dur) ** 2.2
    return w * (y * env * 1.4 + 0.25 * tone * env)


def morse_tone(dur, f, atk=0.0012):
    t = T(dur)
    ph = TAU * f * t
    y = np.sin(ph) + 0.20 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    k = max(2, int(atk * SR))
    e = np.ones(len(t))
    e[:k] = 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k)
    e[-k:] = e[:k][::-1]
    return y * e


def rain_bed(dur):
    """muffled -> open rain: hiss + Poisson droplets + low roof rumble, stereo-decorrelated."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    outs = []
    for ch in range(2):
        hiss = bp(noise(n), 1200, 9500, 2) * 0.55
        imp = np.zeros(n)
        k = int(380 * dur)
        idx = RNG.integers(0, n, k)
        imp[idx] = RNG.random(k) ** 2 * 2.2
        drops = bp(imp, 2200, 7000, 2) * 1.8
        roof = lp(noise(n), 260, 2) * 0.9 + lp(noise(n), 70, 2) * 0.8
        full = hiss + drops + roof * 0.8
        muff = lp(full, 1100, 2)
        w = np.clip(t / 0.85, 0, 1) ** 1.2
        outs.append(muff * (1 - w) + full * w)
    return outs


# ------------------------------------------------------------------ v2 voices
def pkick(w=1.0, soft=False):
    """psytrance kick: sin(2*pi*int(46 + 190 e^-45t)), tight 0.14 s body + sub tail"""
    t = T(0.24)
    ph = TAU * (46 * t + 190 * (1 - np.exp(-45 * t)) / 45)
    y = np.sin(ph) * np.exp(-t / 0.11) + 0.35 * np.sin(TAU * 46 * t) * np.exp(-t / 0.2)
    y += lp(noise(len(t)), 4000) * np.exp(-t / 0.003) * 0.4
    if soft:
        y = lp(y, 140, 2) * 1.6
    else:
        y = np.tanh(y * 1.5) / 1.1
    return w * y


def zap_bass(f, dur=0.058):
    """rolling psy bass: pitch-zapped saw + sub sine, driven"""
    t = T(dur)
    fi = f * (1 + 2.6 * np.exp(-t / 0.011))
    ph = np.cumsum(fi) / SR
    y = lp(2 * (ph % 1) - 1, 900, 2) * 0.8 + np.sin(TAU * ph) * 1.0
    env = np.minimum(1, t / 0.0012) * np.exp(-t / 0.05) * np.minimum(1, (dur - t) / 0.004)
    return np.tanh(y * env * 2.2) * 0.8


def acid(f, dur=0.056, cutoff=1500.0):
    t = T(dur)
    y = saw_voice(np.full(len(t), f)) + 0.5 * saw_voice(np.full(len(t), f * 1.006))
    y = lp(y, cutoff, 2) * np.exp(-t / 0.05) * np.minimum(1, t / 0.001) * np.minimum(1, (dur - t) / 0.004)
    return np.tanh(y * 1.8) * 0.7


def clap(w=1.0):
    t = T(0.3)
    y = bp(noise(len(t)), 900, 3800) * (np.exp(-t / 0.09) + 0.8 * np.exp(-np.clip(t - 0.012, 0, None) / 0.07) * (t > 0.012))
    return w * y * 0.9


def ohat(w=1.0, dec=0.05):
    t = T(0.2)
    return w * hp(noise(len(t)), 7000) * np.exp(-t / dec)


def glass(dur=1.9, w=1.0):
    """shattering pane: crack, a cloud of inharmonic shards tinkling, low crunch"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = hp(noise(n), 2500) * np.exp(-t / 0.03) * 1.2
    y += bp(noise(n), 700, 4800) * np.exp(-t / 0.22) * 0.6
    for _ in range(90):
        on = RNG.random() ** 1.7 * 0.6
        f = RNG.uniform(2800, 11500)
        d = RNG.uniform(0.03, 0.16)
        amp = RNG.uniform(0.08, 0.35)
        i0 = int(on * SR)
        tt = t[: n - i0]
        y[i0:] += amp * np.sin(TAU * f * tt + RNG.random() * 6) * np.exp(-tt / d) * np.minimum(1, tt / 0.0004)
    return w * y * 0.7


def stab(root, w=1.0):
    t = T(0.16)
    y = np.zeros_like(t)
    for r in (1.0, 1.1892, 1.4983, 2.0):
        y += saw_voice(np.full(len(t), root * r)) + saw_voice(np.full(len(t), root * r * 1.007))
    y = lp(y, 2600, 2) * np.exp(-t / 0.07) * np.minimum(1, t / 0.002)
    return w * np.tanh(y * 0.6) * 0.8


def crash(w=1.0):
    t = T(0.7)
    return w * hp(noise(len(t)), 5200) * np.exp(-t / 0.22)


def sidechain(times_depths):
    d = np.ones(N)
    for tk, dep in times_depths:
        i0 = int(tk * SR)
        n = min(int(0.26 * SR), N - i0)
        if n <= 0:
            continue
        seg = 1 - dep * np.exp(-np.arange(n) / SR / 0.075)
        d[i0:i0 + n] = np.minimum(d[i0:i0 + n], seg)
    return d


PH = [0, 1, 3, 5, 7, 8, 10]
ARP = [0, 0, 2, 0, 4, 0, 3, 0, 0, 5, 0, 2, 6, 0, 4, 3]
ARP_OCT = {6, 12, 15}


# ------------------------------------------------------------------ the mix
def build():
    rev = Bus()
    music, bass, arp, perc, hats, sfxb, morse, rainb = (Bus() for _ in range(8))

    def V(bus, sig, t, g=1.0, pan=0.0, send=0.0):
        bus.put(sig, t, g, pan)
        if send:
            rev.put(sig, t, g * send, pan)

    # ---- rain + thunder
    rl, rr = rain_bed(Q.DUR + 0.9)
    rainb.put_st(rl, rr, 0.0, 0.34)
    for t, tint, s in Q.STRIKES:
        l, r = thunder(1.0, 4.2 if s > 0.5 else 2.6)
        rainb.put_st(l, r, t, 0.5 * s + 0.1)
        rev.put_st(l, r, t, 0.25 * s)

    # ---- sub drone: D1 + Eb1 beating; swells to the drop, vanishes in the breakdown, returns for drop 2
    t = T(Q.DUR + 0.9)
    d = np.sin(TAU * 36.71 * t) + 0.35 * np.sin(TAU * 73.42 * t + 0.4)
    eb = np.sin(TAU * 38.89 * t) * np.clip((t - 3.0) / 2.0, 0, 1) * np.clip((10.0 - t) / 0.3, 0, 1)
    swell = 0.35 + 0.65 * np.clip(t / 8.0, 0, 1)
    swell = np.where(t >= 10.0, 1.0, swell)
    swell *= np.where((t > 23.5) & (t < 27.0), 0.25, 1.0)
    music.put(lp((d + 0.8 * eb) * swell, 160), 0.0, 0.55)

    # ---- pads by section
    D2, A2, D3, F3, A3 = 73.42, 110.0, 146.83, 174.61, 220.0
    notes = {"Dm": [D2, A2, D3, F3], "Dm_Eb": [D2, A2, 155.56, F3, 233.08], "Bb": [58.27, 87.31, 116.54, 146.83, 174.61, 233.08],
             "Gm_A": [98.0, 146.83, 196.0, 233.08], "D": [D2, A2, D3, 185.0, 220.0, 293.66]}
    segs = [(0.0, 6.2, "Dm", 0.4, 0.34), (6.0, 10.2, "Dm_Eb", 0.6, 0.38), (10.0, 17.2, "Bb", 0.8, 0.30), (17.0, 24.2, "Gm_A", 0.8, 0.30),
            (24.0, 27.2, "Dm", 0.6, 0.40), (27.0, 30.9, "D", 0.9, 0.34)]
    for a, b, name, br, g in segs:
        l, r = strings(notes[name], b - a, att=0.5 if a else 1.2, rel=0.2, bright=br)
        music.put_st(l, r, a, g)
        rev.put_st(l, r, a, 0.2)
    for a, b, ch in [(1.5, 10.0, [D3, 155.56, A3]), (24.0, 27.0, [D3, F3, A3]), (27.0, 30.9, [D3, 185.0, A3])]:
        v = vox(ch, b - a, 0.8, 0.4)
        music.put(v, a, 0.45)
        rev.put(v, a, 0.4)

    # ---- drums
    for tk in Q.KICK_SOFT:
        perc.put(pkick(0.8, True), tk, 0.45)
    for tk in Q.KICK_MID:
        perc.put(pkick(0.9, False), tk, 0.60 + 0.25 * (tk - 6.0) / 4.0)
    for tk in Q.KICK_FULL:
        perc.put(pkick(1.0, False), tk, 0.95)
    hb = heart()
    for tk in Q.HEARTS:
        perc.put(hb, tk, 0.8)
    # clap on 2 & 4: build (8-10), drop 1, drop 2
    for bar in list(range(8, 10)) + list(range(10, 23)) + [27, 28]:
        for off in (0.25, 0.75):
            V(hats, clap(1.0), bar + off, 0.42 if bar >= 10 else 0.28, pan=0.05, send=0.15)
    # snare roll into the drop
    for i, tt_ in enumerate(Q.SNARE_ROLL):
        V(hats, snare(1.0, True), tt_, 0.18 + 0.05 * i, send=0.2)
    # hats: offbeat open (psy) + 16th ticks
    seq16 = np.arange(0, Q.DUR, 0.0625)
    for tt_ in seq16:
        in_drop = (10.0 <= tt_ < 23.5) or (27.0 <= tt_ < 29.0)
        k16 = int(round(tt_ / 0.0625)) % 4
        if k16 == 2 and (in_drop or 6.0 <= tt_ < 9.95):
            hats.put(ohat(1.0, 0.045), float(tt_), 0.30 if in_drop else 0.16, pan=0.2)
        elif in_drop and k16 in (1, 3):
            hats.put(tick(1.0, 8500), float(tt_), 0.11, pan=-0.2)
        elif 4.0 <= tt_ < 6.0 and k16 in (1, 3):
            hats.put(tick(1.0, 8500), float(tt_), 0.07 + 0.02 * (tt_ - 4.0))

    # ---- rolling bass + acid arp
    def root_at(tk):
        n = int(tk)
        r = [73.42, 73.42, 77.78, 73.42][(n // 2) % 4] if False else [73.42, 73.42, 77.78, 73.42][n % 4]
        return r * (2 ** (3 / 12) if 19 <= tk < 23.5 else 1.0)
    bass_spans = [(6.0, 9.95), (10.0, 23.5), (27.0, 29.0)]
    for a, b in bass_spans:
        beats = [x for x in Q.BEATS if a <= x < b]
        for bt in beats:
            prog = (bt - 6.0) / 4.0 if a == 6.0 else 1.0
            for j in (1, 2, 3):
                bass.put(zap_bass(root_at(bt)), bt + 0.0625 * j, (0.35 + 0.5 * prog) * 0.9)
    arp_spans = [(7.0, 9.95, 0.35), (10.0, 23.5, 0.6), (27.0, 29.0, 0.6)]
    for a, b, g in arp_spans:
        st = int(round(a / 0.0625))
        en = int(round(b / 0.0625))
        for s_ in range(st, en):
            tk = s_ * 0.0625
            step = s_ % 16
            deg = ARP[step]
            semi = PH[deg % 7] + (12 if step in ARP_OCT else 0)
            lv = max(0, int((tk - 11.25) // 1.25)) if 11.25 <= tk < 24 else 0
            f = 293.66 * 2 ** ((semi + lv * 0.5) / 12)
            cut = 600 + 2800 * (0.5 + 0.5 * np.sin(tk * 2.0 * np.pi / 4.0 - 1.2)) + 120 * lv
            arp.put(acid(f, 0.056, cut), tk, g * (1.0 if step % 4 == 0 else 0.7), pan=-0.35 if s_ % 2 else 0.35)
            rev.put(acid(f, 0.056, cut), tk, g * 0.12)

    # ---- risers / impacts / glass
    for end, dur in [(3.0, 1.4), (5.95, 0.8), (9.95, 1.4), (22.95, 0.7), (26.95, 1.6), (Q.LV_T[7] - 0.02, 0.6)]:
        V(sfxb, riser(dur, 1.0), end - dur, 0.34, send=0.2)
    V(sfxb, glass(2.0, 1.0), Q.SHATTER_T, 0.55, send=0.35)                  # the call glass shatters on the drop
    V(sfxb, glass(1.2, 1.0)[::-1], Q.REASSEMBLE[1] - 1.2, 0.5, send=0.2)    # and re-forms (reversed) into the lockup
    for t_, w in Q.HITS:
        if t_ in (10.0, 27.0, 24.0):
            V(sfxb, boom(1.0, True), t_, 0.62 * w, send=0.35)
        else:
            V(sfxb, boom(1.0, False), t_, 0.30 * w, send=0.3)
    # volume-up sub: a long distorted sine that "breaks the glass"
    for t_ in (10.0, 27.0):
        tt = T(2.2)
        sub = np.sin(TAU * (34 + 40 * np.exp(-tt / 0.15)) * tt) * np.exp(-tt / 1.1)
        V(bass, np.tanh(sub * 3.2) * 0.9, t_, 0.9)
    for t in (Q.WREN_LOCK, Q.OP_LOCK):
        V(sfxb, metal_hit(1.0, 311, 1.2), t, 0.5, send=0.4)
    # level stabs: root climbs a semitone every level
    for i, tl in enumerate(Q.LV_T):
        V(sfxb, stab(146.83 * 2 ** (i / 12), 1.0), tl, 0.30, send=0.25)
        V(sfxb, crash(1.0), tl, 0.22)
        V(sfxb, sample(f"sounder-close-{i % 5 + 1}"), tl, 0.55, pan=-0.3 if i % 2 else 0.3, send=0.1)
        V(sfxb, bell(587.33 * 2 ** (i / 12), 1.2, 1.8, 0.6), tl + 0.0, 0.05, send=0.4)

    # ---- phone UI
    def ping(f, d=0.09):
        tt = T(d)
        return (np.sin(TAU * f * tt) + 0.3 * np.sin(TAU * 2 * f * tt)) * np.exp(-tt / 0.03) * np.minimum(1, tt / 0.002)

    def chirp(f0, f1, d=0.07):
        tt = T(d)
        ph = TAU * np.cumsum(np.linspace(f0, f1, len(tt))) / SR
        return np.sin(ph) * np.minimum(1, tt / 0.003) * np.minimum(1, (d - tt) / 0.01)
    for i, tt_ in enumerate(Q.PINGS):
        V(sfxb, ping(880 if i == 0 else 1318.5), tt_, 0.26, send=0.35)
    V(sfxb, chirp(500, 2200), 1.54, 0.22)
    V(sfxb, chirp(380, 1500), 6.04, 0.2)

    # ---- Morse
    for k, f, pan in [(Q.WREN, 1180.0, -0.4), (Q.OP, 760.0, 0.4)]:
        mb = Bus()
        for p in k.pulses:
            mb.put(morse_tone(p.t_off - p.t_on, f), p.t_on, 0.6, pan)
        morse.L += bp(mb.L, 420, 4200, 2)
        morse.R += bp(mb.R, 420, 4200, 2)
    rev.L += morse.L * 0.18
    rev.R += morse.R * 0.18
    for k, nm in [(Q.WREN, "relay-1"), (Q.OP, "relay-3")]:
        V(sfxb, sample(nm), k.t0 - 0.05, 0.7, pan=-0.2)
        V(sfxb, sample("relay-2"), k.t_end + 0.02, 0.55, pan=0.2)

    # ---- brand reveal + key scene + lockup (the game's own sounds)
    V(sfxb, sample("lamp"), 10.02, 0.9, send=0.3)
    for i, f in enumerate([233.08, 293.66, 349.23, 466.16, 587.33, 698.46, 932.33]):
        V(sfxb, bell(f, 2.0, 2.0, 0.9), 10.0 + 0.06 * i, 0.08, pan=-0.3 + 0.1 * i, send=0.45)
    V(sfxb, bell(466.16, 2.5, 2.4, 1.3), 10.25, 0.1, send=0.5)
    for j, (nm, dt) in enumerate([("tape-1", 0.0), ("tape-2", 0.13), ("tape-1", 0.27)]):
        V(sfxb, sample(nm), Q.SENDV_T + dt, 0.55, pan=-0.15)
    for j, (a, b, s) in enumerate(Q.V_PULSES):
        V(sfxb, sample(f"key-down-{j % 4 + 1}"), a, 0.8, pan=0.1)
        V(sfxb, sample(f"sounder-close-{j % 5 + 1}"), a + 0.004, 0.5, pan=-0.15, send=0.1)
        V(sfxb, sample(f"key-up-{j % 4 + 1}"), b, 0.6, pan=0.1)
        V(sfxb, sample(f"sounder-open-{j % 5 + 1}"), b + 0.004, 0.45, pan=-0.15, send=0.1)
        V(morse, morse_tone(b - a, 640.0, 0.003), a, 0.34, pan=0.05, send=0.2)
    V(sfxb, sample("lamp"), Q.GATE_T, 1.0, send=0.35)
    for i, f in enumerate([146.83, 220.0, 293.66, 440.0, 587.33, 739.99, 880.0]):
        V(sfxb, bell(f, 3.2, 2.2, 1.6), 27.0 + 0.02 * i, 0.09, pan=-0.4 + 0.13 * i, send=0.55)
    for i in range(7):
        V(sfxb, tick(0.9, 4200), Q.LOCK_MORSE_T0 + 0.1 * i, 0.22, pan=-0.3 + 0.1 * i)
        V(sfxb, pluck([293.66, 349.23, 440.0, 523.25, 587.33, 698.46, 880.0][i], 0.6), Q.LOCK_MORSE_T0 + 0.1 * i, 0.12, send=0.4)
    for f in (146.83, 220.0, 293.66, 587.33):
        V(sfxb, bell(f, 1.9, 2.0, 1.1), 29.0, 0.09, send=0.5)                     # final stamp
    V(sfxb, boom(1.0, True), 29.0, 0.55, send=0.4)

    amb_r, amb_l, amb_m = sample("amb-radio"), sample("amb-line"), sample("amb-room")
    ramp = lambda x, a, b: x * np.concatenate([np.linspace(0, 1, int(a * SR)), np.ones(max(0, len(x) - int((a + b) * SR))), np.linspace(1, 0, int(b * SR))])[: len(x)]
    sfxb.put(ramp(amb_r, 0.4, 0.5), 1.5, 0.5, -0.2)
    sfxb.put(ramp(amb_m, 0.3, 0.4), 12.0, 0.35)
    sfxb.put(ramp(amb_m, 0.3, 0.4), 24.0, 0.4)

    # ---- sidechain: every kick pumps pad / bass / arp / sub; dialogue ducks the music bed
    sc = sidechain([(tk, 0.45) for tk in Q.KICK_SOFT] + [(tk, 0.6) for tk in Q.KICK_MID] + [(tk, 0.88) for tk in Q.KICK_FULL])
    for b_ in (music, bass, arp):
        b_.scale(sc)
    act = np.zeros(N)
    for k in (Q.WREN, Q.OP):
        for p in k.pulses:
            act[int(p.t_on * SR):int(p.t_off * SR)] = 1.0
        act[int(k.t0 * SR):int(k.t_end * SR)] = np.maximum(act[int(k.t0 * SR):int(k.t_end * SR)], 0.6)
    dk = 1 - 0.30 * smooth(act, 90)
    for b_ in (music, bass, arp, hats):
        b_.scale(dk)
    rainb.scale(1 - 0.25 * smooth(act, 90))
    if os.environ.get("LAMP_DEBUG"):
        for nm, b in [("music", music), ("bass", bass), ("arp", arp), ("perc", perc), ("hats", hats), ("sfx", sfxb), ("morse", morse), ("rain", rainb)]:
            print(f"  bus {nm:6s} rms {20 * np.log10(np.sqrt(np.mean(b.L ** 2)) + 1e-9):6.1f} dB  peak {np.max(np.abs(b.L)):.2f}")

    n_ir = int(2.4 * SR)
    ti = np.arange(n_ir) / SR
    irs = []
    for ch in range(2):
        x = noise(n_ir) * np.exp(-ti / 0.55)
        x = lp(x, 6500) * 0.5 + lp(x, 1800) * 0.5
        x[: int(0.018 * SR)] = 0
        irs.append(x / np.sqrt(np.sum(x ** 2)))
    rl = ss.fftconvolve(rev.L, irs[0])[:N]
    rr = ss.fftconvolve(rev.R, irs[1])[:N]
    G = dict(music=0.28, bass=1.0, arp=1.9, perc=1.1, hats=1.5, sfx=1.0, morse=1.6, rain=0.55, rev=0.5)
    buses = dict(music=music, bass=bass, arp=arp, perc=perc, hats=hats, sfx=sfxb, morse=morse, rain=rainb)
    L = sum(G[k] * b.L for k, b in buses.items()) + G["rev"] * rl
    R = sum(G[k] * b.R for k, b in buses.items()) + G["rev"] * rr

    tt_ = np.arange(N) / SR
    env = np.interp(tt_, [0, 1.5, 2.0, 6.0, 9.9, 10.0, 23.4, 23.6, 26.9, 27.0, 29.0, 30.0], [0.35, 0.40, 0.45, 0.62, 0.80, 1.0, 1.0, 0.55, 0.60, 1.0, 1.0, 0.8])
    L, R = L * env, R * env
    n_out = int(Q.DUR * SR)
    out = np.stack([hp(L, 24)[:n_out], hp(R, 24)[:n_out]], 1)
    out = np.tanh(out * 1.35) / np.tanh(1.35)          # glue / loudness
    out *= 0.93 / np.max(np.abs(out))
    fi, fo = int(0.01 * SR), int(0.6 * SR)
    out[:fi] *= np.linspace(0, 1, fi)[:, None]
    out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    return out.astype(np.float32)


def main(path=None):
    path = Path(path or ROOT / "out" / "score.wav")
    path.parent.mkdir(exist_ok=True)
    y = build()
    wf.write(path, SR, (y * 32767).astype(np.int16))
    rms = 20 * np.log10(np.sqrt(np.mean(y.astype(np.float64) ** 2)))
    print(f"wrote {path}  {len(y) / SR:.3f}s  peak {np.max(np.abs(y)):.2f}  rms {rms:.1f} dBFS")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
