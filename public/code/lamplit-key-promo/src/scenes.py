"""The director (v2, 30 s, extreme kinetic type). One function per scene, every motion keyed to cues.py.

    cold    0.0-0.8   rain + incoming-call alert, pings on 0.2 / 0.5
    wren    0.8-4.0   female agent, keys GHOST PROTOCOL
    op      4.0-6.4   male agent, keys SHADOW ACTIVE
    brand   6.4-7.2   the lamp catches: LAMPLIT KEY slams in, then flies to the header
    ladder  7.2-9.6   TEN LEVELS: one row per sextuplet, storm strike on row 8
    key     9.6-11.2  Wren sends V, the player keys ...-, the gate opens
    lock    11.2-13   wordmark, tagline, LAMPLIT in Morse, URL
"""
import math

import cv2
import numpy as np

import cues as Q
import fx
import shatter
from design import (COL, H, SAFE, W, Frame, cap_h, clamp, eback, eio, eo3, eo5, expd, glitch_bar, lerp, line, measure, paint,
                    poly, pr, put_tile, radial, rect, ring, rrect, since, text, tile, vgrad)

C = COL
FPS = Q.FPS
ROOT = __import__("pathlib").Path(__file__).resolve().parent.parent

# ------------------------------------------------------------------ assets
_P = {}


def portrait(name):
    if name not in _P:
        im = cv2.imread(str(ROOT / "assets" / "portraits" / name))
        _P[name] = cv2.cvtColor(im, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
    return _P[name]


_BG = {}


def brand_bg():
    """walnut office: vertical gradient + faint vertical grain + lamp light from the top (app.css .app)"""
    if "b" not in _BG:
        ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
        g = C["w1"][None, None, :] * (1 - ys) + C["w0"][None, None, :] * ys
        g = np.broadcast_to(g, (H, W, 3)).copy()
        xs = np.arange(W)
        g += (0.012 * ((xs % 7) < 2))[None, :, None]
        _BG["b"] = g
    return _BG["b"]


# ------------------------------------------------------------------ small widgets
def hexstream(fr, t, side, color, seed=3):
    """decorative hex rail outside the safe area (bleeds)."""
    rng = np.random.default_rng(seed + side)
    x = 12 if side == 0 else W - 22
    for i in range(34):
        y = 150 + i * 28
        k = int((t * 14 + i * 3.7) % 16)
        ch = "0123456789ABCDEF"[(int(rng.integers(0, 16)) + int(t * 11) * (i % 3 == 0) + k) % 16]
        text(fr, ch, "mono", 11, x, y, color, "l", alpha=0.16 + 0.22 * ((i + int(t * 8)) % 7 == 0))


def corners(fr, color, inset=26, leg=46, th=3, alpha=0.9, y0=26, y1=None):
    y1 = H - 26 if y1 is None else y1
    for (cx, cy, sx, sy) in [(inset, y0, 1, 1), (W - inset, y0, -1, 1), (inset, y1, 1, -1), (W - inset, y1, -1, -1)]:
        line(fr, (cx, cy), (cx + sx * leg, cy), color, th, alpha, 0.5)
        line(fr, (cx, cy), (cx, cy + sy * leg), color, th, alpha, 0.5)


def bracket(fr, r, pad, color, leg=34, th=3, alpha=1.0):
    x0, y0, x1, y1 = r[0] - pad, r[1] - pad, r[2] + pad, r[3] + pad
    for (cx, cy, sx, sy) in [(x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)]:
        line(fr, (cx, cy), (cx + sx * leg, cy), color, th, alpha, 0.7)
        line(fr, (cx, cy), (cx, cy + sy * leg), color, th, alpha, 0.7)


def led(fr, cx, cy, r, amt, color=None, off=None):
    color = C["amber"] if color is None else color
    off = C["w3"] if off is None else off
    ring(fr, (cx, cy), r + 3, C["brass_lo"], 3, 0.9)
    ring(fr, (cx, cy), r, off, 1, 1.0, fill=True)
    if amt > 0.01:
        ring(fr, (cx, cy), r, color * (0.55 + 0.45 * amt) + C["amber_hi"] * 0.3 * amt, 1, min(1, amt), 1.4 * amt, fill=True)
        radial(fr, cx, cy, r * (3.0 + 4 * amt), color, 0.55 * amt, True, 2.2)




# ------------------------------------------------------------------ kinetic type toolkit
GLYPHS = "ABCDEF0123456789#/\\<>+*"


def scramble(s, p, seed=1):
    """text decode effect: characters resolve left to right as p goes 0 -> 1, the rest churn"""
    rng = np.random.default_rng(seed + int(p * 40))
    n = int(len(s) * clamp(p))
    return s[:n] + "".join(c if c == " " else GLYPHS[int(rng.integers(0, len(GLYPHS)))] for c in s[n:])


def marquee(fr, t, s, baseline, size, speed, color, alpha, direction=1, track=6):
    """giant outlined type scrolling through the unsafe top/bottom bands (decoration, never under content)"""
    w = measure("anton", size, s, track) + track
    x = -((t * speed * direction) % w)
    while x < W:
        text(fr, s, "anton", size, x, baseline, color, "l", track, alpha, 0.0, stroke=2, outline=True, kind="deco")
        x += w


def entry(style, a):
    """per-glyph entrance, 5 flavours. a = seconds since this glyph's start."""
    k = eo5(a / 0.2)
    p = dict(alpha=clamp(a / 0.02), chroma=9 * (1 - k), glow=1.4 * expd(a, 0.25) if a >= 0 else 0.0)
    if style == 0:        # slam from the lens
        p.update(sx=1 + 2.2 * (1 - k), sy=1 + 2.2 * (1 - k), blur=14 * (1 - k))
    elif style == 1:      # stretch in from the left
        p.update(dx=-520 * (1 - k), sx=1 + 1.8 * (1 - k), blur=8 * (1 - k))
    elif style == 2:      # drop and bounce
        kk = eback(a / 0.26)
        p.update(dy=-640 * (1 - kk), rot=0.6 * (1 - kk))
    elif style == 3:      # flip up
        kk = eback(a / 0.22)
        p.update(sy=max(0.02, kk), blur=6 * (1 - k))
    else:                 # spin in
        p.update(rot=-6.28 * (1 - k), sx=max(0.02, k), sy=max(0.02, k))
    return p


def exit_fx(p, i, ex):
    """scatter on exit: ex 0..1"""
    if ex <= 0:
        return p
    e2 = ex * ex
    sg = 1 if i % 2 else -1
    p = dict(p)
    p["dx"] = p.get("dx", 0.0) + sg * (60 + 38 * (i % 5)) * e2 * 3
    p["dy"] = p.get("dy", 0.0) + (-1 if i % 3 else 1) * 90 * e2
    p["rot"] = p.get("rot", 0.0) + 0.5 * sg * e2
    p["alpha"] = p.get("alpha", 1.0) * (1 - ex)
    p["chroma"] = p.get("chroma", 0.0) + 10 * ex
    p["blur"] = p.get("blur", 0.0) + 6 * ex
    return p


# ------------------------------------------------------------------ COLD OPEN
def cold(fr, t):
    fr.F[:] = C["void"]
    cx, cy = 360, 600
    for tp in Q.PINGS:
        a = t - tp
        if 0 <= a < 0.6:
            k = eo3(a / 0.6)
            ring(fr, (cx, cy), 70 + 250 * k, C["red"], 3, (1 - k) * 0.9, 1.2)
    ring(fr, (cx, cy), 120, C["red_lo"], 2, 0.9)
    for i in range(6):
        a0 = (t * 260 + i * 60) % 360
        ring(fr, (cx, cy), 142, C["red"], 5, 0.95, 1.0, int(a0), int(a0 + 26))
    ring(fr, (cx, cy), 14 + 8 * (since(t, Q.PINGS) < 0.1), C["red_hi"], 1, 1.0, 1.6, fill=True)
    s1 = scramble("ENCRYPTED LINE 07", pr(t, 0.1, 0.7), 3)
    text(fr, s1, "mono", 20, 360, 372, C["red"], "c", 6, clamp(t / 0.1) * 0.9, 0.8, reg="cold_a")

    def fx_w(i, n, ch):
        a = t - (0.4 + 0.045 * i)
        p = entry(0, a)
        if a > 0.3:
            p["dx"] = 5 * math.sin(t * 90 + i * 2) * expd(since(t, [0.95, 1.2]), 0.1)
        return p
    text(fr, "INCOMING", "anton", 124, 360, 905, C["bone"], "c", 4, 1.0, 0.25, fx=fx_w, reg="cold_b")
    text(fr, scramble("UNKNOWN CALLER . NO TRACE", pr(t, 0.75, 1.25), 9), "mono", 18, 360, 950, C["ash"], "c", 4, pr(t, 0.7, 0.8) * 0.85, 0.0, reg="cold_c")
    marquee(fr, t, "INCOMING CALL . ", 1262, 90, 300, C["red"], 0.16, -1)
    marquee(fr, t, "NO TRACE . NO NAME . ", 112, 90, 300, C["red"], 0.16, 1)
    glitch_bar(fr, np.random.default_rng(int(t * 30)), 2, 5, C["red"], 0.25 * (since(t, Q.PINGS) < 0.1))




# ------------------------------------------------------------------ AGENTS
AG = {
    "wren": dict(img="IMG_3330_wren.png", k=Q.WREN, ts=1.5, te=6.0, side="l", name="WREN", role="OVERWATCH . STATION MIND",
                 face_src=(600, 420, 1030, 820), anchor=(470, 500), c_src=(790, 590), s=(1.02, 1.14), tone=1180, lock=Q.WREN_LOCK,
                 rx=None, fn=dict(g=1.0), tape_ph=520),
    "op": dict(img="IMG_3329_operative.png", k=Q.OP, ts=6.0, te=10.0, side="r", name="OPERATIVE", role="FIELD AGENT . CALLSIGN 01",
               face_src=(420, 340, 715, 690), anchor=(360, 530), c_src=(560, 490), s=(1.28, 1.38), tone=760, lock=Q.OP_LOCK,
               rx="RX < WREN < GHOST PROTOCOL.", fn=dict(g=1.0), tape_ph=200),
}
TAPE_Y0, TAPE_Y1 = 770, 806
SPEED = 640.0
LINE_Y = (940, 1058)
SZ = 118


def face_rect(cfg, t):
    s = lerp(cfg["s"][0], cfg["s"][1], eio(pr(t, cfg["ts"], cfg["te"])))
    ax, ay = cfg["anchor"]
    cx, cy = cfg["c_src"]
    fx0, fy0, fx1, fy1 = cfg["face_src"]
    return (ax + (fx0 - cx) * s, ay + (fy0 - cy) * s, ax + (fx1 - cx) * s, ay + (fy1 - cy) * s), s


def agent(fr, t, who):
    cfg = AG[who]
    k, ts = cfg["k"], cfg["ts"]
    left = cfg["side"] == "l"
    age = t - ts
    # --- portrait (full-bleed, slow push-in, handheld drift)
    img = portrait(cfg["img"])
    frect, s = face_rect(cfg, t)
    ax, ay = cfg["anchor"]
    cx, cy = cfg["c_src"]
    drift = 5 * math.sin(t * 1.9 + (0 if left else 2)) + 2 * math.sin(t * 7.3)
    M = np.float32([[s, 0, ax - cx * s + drift], [0, s, ay - cy * s + 3 * math.sin(t * 1.3)]])
    g = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    g = g + 0.6 * (g - cv2.GaussianBlur(g, (0, 0), 1.5))                      # unsharp: portraits are upscaled
    g = np.clip(g, 0, 1) ** 1.05
    lum = g.mean(2, keepdims=True)
    g = np.clip(lum * 0.35 + g * 0.80 + np.array([0.03, 0.0, 0.01]) * lum, 0, 1.2) * (1.05 + 0.12 * expd(age, 0.2))
    fr.F[:] = g
    # scan sweep on every decoded letter
    for L in k.letters:
        d = t - L.t_end
        if 0 <= d < 0.16:
            y = frect[1] - 40 + (frect[3] - frect[1] + 80) * eo3(d / 0.16)
            rect(fr, 0, y, W, y + 3, C["red"], 0.55 * (1 - d / 0.16), 1.0)
    # scrims: header + console
    vgrad(fr, 0, 330, C["void"], C["void"], 0.80, 0.0)
    vgrad(fr, 690, 880, C["void"], C["void"], 0.0, 0.93)
    fr.F[880:] *= 0.07 / 0.07 * 1.0
    rect(fr, 0, 880, W, H, C["void"], 0.93)
    fr.reg("face_" + who, frect, "protect", "art")

    # --- frame corners + face tracker
    corners(fr, C["red"], 24, 44, 3, 0.85, y0=22, y1=H - 22)
    conv = 1 - eo5(age / 0.36)
    bracket(fr, frect, 22 + 90 * conv, C["red"] if age < 0.9 else C["red_hi"], 36, 3, clamp(age / 0.1) * 0.95)
    # --- header cluster
    xa = 48 if left else 672
    anc = "l" if left else "r"
    status = "INCOMING CALL" if age < 0.22 else "CONNECTED"
    blink = 1.0 if age > 0.22 else (0.5 + 0.5 * math.sin(t * 60))
    led_x = 54 if left else 666
    ring(fr, (led_x, 159), 6, C["red"], 1, blink, 1.5, fill=True)
    tx = xa + (22 if left else -22)
    text(fr, status, "mono", 17, tx, 166, C["red_hi"], anc, 3, clamp(age / 0.05) * blink, 0.9, reg=f"{who}_status", group=f"{who}_hdr")
    name = cfg["name"]

    def fx_name(i, n, ch):
        a = age - 0.07 - 0.035 * i
        kk = eo5(a / 0.13)
        return dict(alpha=clamp(a / 0.02), sx=1 + 0.9 * (1 - kk), sy=1 + 0.9 * (1 - kk), blur=7 * (1 - kk), chroma=5 * (1 - kk), glow=1.2 * expd(a, 0.2) if a >= 0 else 0)
    text(fr, name, "anton", 72, xa, 240, C["bone"], anc, 3, 1.0, 0.0, fx=fx_name, reg=f"{who}_name", group=f"{who}_hdr")
    text(fr, cfg["role"], "mono", 15, xa, 268, C["ash"], anc, 2, pr(age, 0.22, 0.34), 0.0, reg=f"{who}_role", group=f"{who}_hdr")
    ct = max(0.0, age)
    if not cfg["rx"]:
      text(fr, f"CALL {int(ct // 60):02d}:{ct % 60:04.1f}", "mono", 15, xa, 291, C["red"], anc, 2, pr(age, 0.22, 0.34) * 0.9, 0.0, reg=f"{who}_timer", group=f"{who}_hdr")
    if cfg["rx"]:
        text(fr, cfg["rx"], "mono", 14, 672, 292, C["ash"], "r", 1, pr(age, 0.08, 0.2) * 0.9, 0.0, reg="rx_line", group=f"{who}_hdr")
    # --- tape band
    ph = cfg["tape_ph"]
    d = 1 if left else -1
    ta = clamp(age / 0.12)
    rect(fr, 0, TAPE_Y0, W, TAPE_Y1, C["void"], 0.75 * ta)
    rect(fr, 0, TAPE_Y0, W, TAPE_Y0 + 1, C["red"], 0.55 * ta, 0.6)
    rect(fr, 0, TAPE_Y1 - 1, W, TAPE_Y1, C["red"], 0.55 * ta, 0.6)
    yc = (TAPE_Y0 + TAPE_Y1) / 2
    for p in k.pulses:
        xs = ph + d * (p.t_on - t) * SPEED
        xe = ph + d * (p.t_off - t) * SPEED
        x0, x1 = (xs, xe) if left else (xe, xs)
        if x1 < -4 or x0 > W + 4:
            continue
        past = p.t_off <= t
        on = p.t_on <= t < p.t_off
        col = C["white"] if on else (C["red"] if past else C["red_lo"])
        rect(fr, x0, yc - 8, max(x1, x0 + 2.5), yc + 8, col, (1.0 if on else 0.9 if past else 0.55) * ta, 1.6 if on else 0.5 if past else 0.0)
    for L in k.letters:  # decoded letter labels ride the tape above their pulses
        if L.t_end <= t:
            xm = ph + d * (((L.t_start + L.t_end) / 2) - t) * SPEED
            if 8 < xm < W - 8:
                text(fr, L.ch, "mono", 14, xm, TAPE_Y0 - 8, C["bone"], "c", 0, 0.85 * ta, 0.3)
    rect(fr, ph - 1, TAPE_Y0 - 14, ph + 1, TAPE_Y1 + 14, C["white"], 0.9 * ta, 1.5)       # playhead
    # key-down lamp (shutter-integrated over the frame, like a real camera)
    cov = k.coverage(t, t + 1 / FPS)
    ring(fr, (led_x, 159), 6, C["white"], 1, cov, 2.5 * cov, fill=True)
    radial(fr, ph, yc, 70, C["red"], 0.5 * cov, True, 2.0)
    # --- decode block
    words = k.text.split(" ")
    xline = 48 if left else 672
    for wi, w in enumerate(words):
        sline = w + ("." if wi == len(words) - 1 else "")
        objs = [L for L in k.letters if L.word == wi]
        yb = LINE_Y[wi]
        text(fr, sline, "anton", SZ, xline, yb, C["red_lo"], anc, 4, 0.55 * ta, 0.0, stroke=2, outline=True)   # ghost outlines = what is still to come

        def fx_l(i, n, ch, objs=objs):
            t_dec = objs[i].t_end if i < len(objs) else cfg["lock"]
            a = t - t_dec
            if a < 0:
                return dict(alpha=0.0)
            kk = eo5(a / 0.15)
            lk = expd(t - cfg["lock"], 0.25) if t >= cfg["lock"] else 0.0
            col = C["white"] * (1 - eio(a / 0.3)) + C["bone"] * eio(a / 0.3)
            col = col * (1 - lk) + C["red_hi"] * lk
            return dict(alpha=clamp(a / 0.015), sx=1 + 0.6 * (1 - kk), sy=1 + 0.6 * (1 - kk), dy=-14 * (1 - kk), blur=7 * (1 - kk), chroma=6 * (1 - kk) + 5 * lk,
                        color=col, glow=1.1 * expd(a, 0.22) + 0.9 * lk)
        text(fr, sline, "anton", SZ, xline, yb, C["bone"], anc, 4, 1.0, 0.0, fx=fx_l, reg=f"{who}_line{wi}", group=f"{who}_dec")

        def fx_e(i, n, ch, objs=objs):          # outlined echo that streaks off every decoded letter
            t_dec = objs[i].t_end if i < len(objs) else cfg["lock"]
            a = t - t_dec
            if a < 0 or a > 0.32:
                return dict(alpha=0.0)
            k_ = eo3(a / 0.32)
            return dict(alpha=0.7 * (1 - k_), dx=(-1 if left else 1) * 46 * k_, sx=1 + 0.35 * k_, sy=1 + 0.35 * k_, color=C["red_hi"], glow=0.8)
        text(fr, sline, "anton", SZ, xline, yb, C["red"], anc, 4, 1.0, 0.0, stroke=2, outline=True, fx=fx_e, kind="deco")
    # lock bar sweeps under the last line
    lk_age = t - cfg["lock"]
    if lk_age >= 0:
        wbar = 624 * eo5(lk_age / 0.22)
        x0 = 48 if left else 672 - wbar
        rect(fr, x0, 1072, x0 + wbar, 1076, C["red"], 0.95 * (0.6 + 0.4 * expd(lk_age, 0.5)), 1.6)
        text(fr, "TRANSMISSION COMPLETE", "mono", 13, xline, 1098, C["red_hi"], anc, 3, 0.9 * pr(lk_age, 0.06, 0.12), 0.5, kind="deco")
    # --- stats block
    done = sum(1 for L in k.letters if L.t_end <= t)
    rows = [f"FREQ {cfg['tone']} HZ", "RATE 60 WPM BURST", f"DECODED {done:02d}/{len(k.letters):02d}"]
    sx_ = 672 if left else 48
    sa = "r" if left else "l"
    for i, r_ in enumerate(rows):
        text(fr, r_, "mono", 16, sx_, 866 + 26 * i, C["red_hi"] if i == 2 else C["ash"], sa, 1, pr(age, 0.3 + 0.04 * i, 0.4 + 0.04 * i) * 0.95, 0.3 if i == 2 else 0, reg=f"{who}_stat{i}", group=f"{who}_stat")
    if who == "op" and t >= 9.45:                                    # stress fractures run through the call glass
        shatter.cracks(fr.F, 40 + 1000 * pr(t, 9.45, 9.99), 0.55 * pr(t, 9.45, 9.6))
    marquee(fr, t, k.text + " . ", 1262, 90, 340, C["red"], 0.14, -1 if left else 1)
    hexstream(fr, t, 0 if left else 1, C["red"])
    hexstream(fr, t, 1 if left else 0, C["red_lo"], 9)




# ------------------------------------------------------------------ BRAND wordmark (reveal, level header, lockup)
def wordmark(fr, t, p, l_t0, k_t0, reg=None, alpha=1.0, key_fill=0.0, echo=0.0):
    """p = 0: big stacked lockup (centered). p = 1: small inline header lockup. echo: 0..1 outlined trail strength."""
    sL = int(round(lerp(206, 44, p)))
    sK = int(round(lerp(250, 26, p)))
    wL = measure("serif", sL, "Lamplit", 0)
    wK = measure("anton", sK, "KEY", lerp(18, 6, p))
    xL = lerp(360 - wL / 2, 48, p)
    yL = lerp(588, 190, p)
    yK = lerp(868, 190, p)
    xK = lerp(360 - wK / 2, 48 + wL + 14, p)

    def fx_L(i, n, ch):
        a = t - (l_t0 + 0.05 * i)
        pp = entry(i % 5 if p < 0.5 and echo > 0 else 0, a)
        return pp
    if echo > 0.01:
        for e in range(1, 4):
            text(fr, "Lamplit", "serif", sL, xL + e * 26 * echo * (1 - p), yL - e * 12 * echo * (1 - p), C["amber"], "l", 0, 0.34 * echo / e, 0.4, stroke=2, outline=True, kind="deco")
    text(fr, "Lamplit", "serif", sL, xL, yL, C["brass_hi"], "l", 0, alpha, 0.55, fx=fx_L, reg=(reg + "_L") if reg else None, group=reg)

    def fx_K(i, n, ch):
        return entry(0, t - (k_t0 + 0.04 * i))
    th = max(1, int(round(lerp(4, 1, p))))
    if echo > 0.01:
        for e in range(1, 4):
            text(fr, "KEY", "anton", sK, xK - e * 20 * echo * (1 - p), yK + e * 14 * echo * (1 - p), C["amber"], "l", lerp(18, 6, p), 0.3 * echo / e, 0.4, stroke=2, outline=True, kind="deco")
    text(fr, "KEY", "anton", sK, xK, yK, C["amber"], "l", lerp(18, 6, p), alpha * 0.9, 0.5, stroke=th, outline=True, fx=fx_K, reg=(reg + "_K") if reg else None, group=reg)
    if key_fill > 0.01:
        text(fr, "KEY", "anton", sK, xK, yK, C["amber_hi"], "l", lerp(18, 6, p), alpha * key_fill, 0.7, fx=fx_K)
    return (xL, yL, xK, yK, sL, sK)


def lamp_bg(fr, glow=1.0):
    fr.F[:] = brand_bg()
    radial(fr, 360, -40, 760, C["amber"], 0.17 * glow, True, 1.8, 0.8)


# ------------------------------------------------------------------ BRAND reveal (drop 1)
def brand(fr, t):
    t0 = Q.SHATTER_T
    age = t - t0
    lamp_bg(fr, 1.0)
    if age >= 0:
        k = eo3(age / 0.5)
        radial(fr, 360, 560, 120 + 640 * k, C["amber"], 0.9 * (1 - 0.65 * k) if age < 0.5 else 0.32, True, 1.6)
        radial(fr, 360, 560, 60 + 220 * k, C["amber_hi"], 0.95 * expd(age, 0.2), True, 2.0)
        w = 820 * eo5(age / 0.12)
        rect(fr, 360 - w / 2, 557, 360 + w / 2, 561, C["amber_hi"], 0.9 * expd(age, 0.4), 2.0, True)
        for j in range(3):
            ring(fr, (360, 560), 40 + 620 * eo3((age - 0.06 * j) / 0.5), C["amber"], 4 - j, 0.8 * (1 - eo3((age - 0.06 * j) / 0.5)), 1.5)
    p = eio(pr(t, 10.95, 11.25))
    kf = clamp((t - 10.25) / 0.1) * (1 - p)
    wordmark(fr, t, p, t0 + 0.02, t0 + 0.27, reg="brand", key_fill=kf, echo=expd(age - 0.1, 0.35) if age > 0.1 else 0.0)
    if t < 10.95:
        s = "A MORSE CODE GAME"
        text(fr, scramble(s, pr(t, 10.55, 10.9), 5), "mono", 21, 360, 936, C["txt"], "c", 8, pr(t, 10.5, 10.58) * (1 - pr(t, 10.88, 10.95)), 0.4, reg="tagline")
    marquee(fr, t, "LAMPLIT KEY . ", 112, 90, 360, C["amber"], 0.18 * clamp(age / 0.2), 1)
    marquee(fr, t, "TEN LEVELS . ", 1262, 90, 360, C["amber"], 0.18 * clamp(age / 0.2), -1)


# ------------------------------------------------------------------ LEVELS: ten full pages
def level_index(t):
    return max(i for i in range(10) if Q.LV_T[i] <= t + 1e-9)


def noise_bars(fr, x, y, n_on, alpha, side_left, a):
    for b in range(5):
        on = b < n_on
        xx = x + (b * 14 if side_left else -b * 14 - 9)
        grow = eo3((a - 0.5 - 0.04 * b) / 0.1) if on else 1.0
        h = (6 + 4 * b) * grow
        rect(fr, xx, y - h, xx + 9, y, C["amber_hi"] if on else C["w3"], alpha * (0.95 if on else 0.9), 0.6 if on else 0.0)


def level_page(fr, t, i):
    n, (l1, l2), hook, win, wpm, noise = Q.LEVELS[i]
    t0, t1 = Q.LV_T[i], Q.LV_END[i]
    a = t - t0
    dur = t1 - t0
    ex = pr(a, dur - 0.14, dur)
    style = i % 5
    left = i % 2 == 0
    lamp_bg(fr, 1.0)
    prog = (i + clamp(a / dur)) / 10
    radial(fr, 360, 600, 560, C["amber"], 0.10 + 0.10 * prog, True, 1.8)
    # flood: rises across the ten levels, under the safe area
    wy = lerp(1262, 1100, eo3(prog))
    xs = np.arange(0, W + 12, 12)
    ys = wy + 5 * np.sin(xs * 0.03 + t * 5) + 3 * np.sin(xs * 0.071 - t * 7)
    poly(fr, list(zip(xs, ys)) + [(W + 12, H + 4), (0, H + 4)], C["verd"], 1, 0.16, 0.0, True, True)
    poly(fr, list(zip(xs, ys)), C["verd"], 2, 0.7, 0.5)
    marquee(fr, t, "TEN LEVELS . ONE VOICE . ", 112, 90, 300, C["amber"], 0.15, 1 if left else -1)
    marquee(fr, t, "SEND IT BACK . ", 1262, 90, 300, C["amber"], 0.15, -1 if left else 1)
    # header: brand left, counter right, ten-segment progress
    wordmark(fr, 99.0, 1.0, 0, 0, reg="lv_brand")
    text(fr, f"LEVEL {n:02d} / 10", "mono", 20, 672, 190, C["amber"], "r", 3, 1.0, 0.4, reg="lv_count", group="lv_count")
    for j in range(10):
        x0 = 48 + j * 62.4
        done = j < i
        cur = j == i
        fill = 1.0 if done else (eo3(a / (dur * 0.9)) if cur else 0.0)
        rect(fr, x0, 214, x0 + 55, 220, C["w3"], 0.9)
        if fill > 0:
            rect(fr, x0, 214, x0 + 55 * fill, 220, C["amber_hi"] if cur else C["amber"], 1.0, 1.0 if cur else 0.3)
    xn = 48 if left else 672
    anc = "l" if left else "r"
    # giant outlined number, echoes + beat-struck fill
    ns = f"{n:02d}"

    def fx_n(k, nn, ch):
        return exit_fx(entry(0, a - 0.035 * k), k, ex)
    since_beat = a % 0.25
    for e in range(1, 5):
        d = (-1 if left else 1) * -1
        text(fr, ns, "anton", 330, xn + d * e * 16 * expd(a, 0.6) * (1 if left else -1), 520 + e * 10 * expd(a, 0.6), C["amber"], anc, 0, 0.45 / e * (1 - ex), 0.4, stroke=2, outline=True, kind="deco")
    text(fr, ns, "anton", 330, xn, 520, C["amber"], anc, 0, 1.0, 0.5, stroke=3, outline=True, fx=fx_n, reg="lv_num", group="lv_num")
    text(fr, ns, "anton", 330, xn, 520, C["amber_hi"], anc, 0, (0.10 + 0.45 * expd(since_beat, 0.07) + 0.4 * expd(a, 0.2)) * (1 - ex), 0.9, fx=lambda k, nn, ch: entry(0, a - 0.035 * k))
    # speed block on the opposite side
    xs_ = 672 if left else 48
    sa = "r" if left else "l"
    prev = Q.LEVELS[i - 1][4] if i else 0
    shown = int(round(lerp(prev, wpm, eo3((a - 0.3) / 0.3))))
    text(fr, "EFFECTIVE SPEED", "mono", 15, xs_, 300, C["ash"], sa, 3, pr(a, 0.25, 0.35) * (1 - ex), 0.0, reg="lv_l1", group="lv_stat1")
    wnum = f"{shown}"
    nw = measure("anton", 150, wnum)
    sx0 = (xs_ - nw - 100) if left else xs_
    text(fr, wnum, "anton", 150, sx0, 440, C["bone"], "l", 0, pr(a, 0.28, 0.36) * (1 - ex), 0.2, fx=lambda k, nn, ch: dict(blur=5 * (1 - eo3((a - 0.3) / 0.2)), chroma=4 * (1 - eo3((a - 0.3) / 0.2))), reg="lv_wpm", group="lv_stat2")
    text(fr, "WPM", "mono", 24, sx0 + nw + 12, 440, C["amber"], "l", 2, pr(a, 0.3, 0.4) * (1 - ex), 0.5, reg="lv_wpmu", group="lv_stat3")
    nb = int(round(noise / 0.45 * 5 + 0.01))
    text(fr, "NOISE", "mono", 15, xs_ if not left else xs_, 480, C["ash"], sa, 3, pr(a, 0.4, 0.5) * (1 - ex), 0.0, reg="lv_noise", group="lv_stat4")
    bx = (xs_ - 5 * 14) if left else xs_
    noise_bars(fr, bx + (0 if left else 0), 518, nb, (1 - ex), True, a)
    # title, two lines, each glyph entering with this level's style
    for li, (ln, delay, yb) in enumerate([(l1, 0.25, 662), (l2, 0.375, 778)]):
        def fx_t(k, nn, ch, delay=delay, li=li):
            return exit_fx(entry(style, a - delay - 0.03 * k), k + li * 3, ex)
        text(fr, ln, "anton", 112, xn, yb, C["bone"], anc, 3, 1.0, 0.0, fx=fx_t, reg=f"lv_t{li}", group="lv_title")
    # hook: typed, every glyph pops from a random offset
    rng = np.random.default_rng(i * 31 + 7)
    jit = rng.uniform(-1, 1, (64, 2))

    def fx_h(k, nn, ch):
        z = a - 0.5 - 0.012 * k
        kk = eo5(z / 0.1)
        return exit_fx(dict(alpha=clamp(z / 0.01), dy=jit[k % 64][1] * 30 * (1 - kk), dx=jit[k % 64][0] * 20 * (1 - kk), sy=1 + 0.8 * (1 - kk), blur=4 * (1 - kk), glow=0.9 * expd(z, 0.2) if z >= 0 else 0), k, ex)
    text(fr, hook, "mono", 25 if len(hook) < 30 else 22, xn, 868, C["txt"], anc, 1, 1.0, 0.25, fx=fx_h, reg="lv_hook", group="lv_hook")
    # win line: strobes in on beat 3
    wz = a - 0.78
    strobe = 1.0 if wz > 0.22 else (1.0 if int(wz * 60) % 2 == 0 else 0.25)
    text(fr, "> " + win, "anton", 46, xn, 972, C["amber_hi"], anc, 2, clamp(wz / 0.01) * strobe * (1 - ex), 0.9, fx=lambda k, nn, ch: dict(dy=-10 * (1 - eo5((wz - 0.012 * k) / 0.1)), blur=3 * (1 - eo5((wz - 0.012 * k) / 0.1))), reg="lv_win", group="lv_win")
    # level-specific moments
    if i == 7:
        dt = t - Q.STORM_T
        if 0 <= dt < 0.2:
            rng2 = np.random.default_rng(5)
            pts = [(30.0, 0.0)]
            for k in range(1, 9):
                pts.append((30 - 14 * k / 8 + rng2.uniform(-12, 12), 640 * k / 8))
            poly(fr, pts, C["white"], 4, expd(dt, 0.07), 2.2)
            poly(fr, pts, C["amber_hi"], 9, expd(dt, 0.07) * 0.35, 1.0)
    if i == 9:
        for j in range(3):
            d_ = a - 0.9 - 0.08 * j
            if d_ >= 0:
                ring(fr, (360, 600), 60 + 700 * eo3(d_ / 0.5), C["amber_hi"], 4, 0.8 * (1 - eo3(d_ / 0.5)), 1.5)


# ------------------------------------------------------------------ KEY scene
def paper_tape(fr, x0, y0, x1, y1, alpha=1.0):
    rect(fr, x0, y0, x1, y1, C["tape"], alpha)
    rect(fr, x0, y0, x1, y0 + 14, C["tape_edge"], 0.55 * alpha)
    rect(fr, x0, y1 - 14, x1, y1, C["tape_edge"], 0.55 * alpha)
    for xx in range(int(x0) + 8, int(x1) - 4, 12):
        rect(fr, xx, y0 + 5, xx + 4, y0 + 9, C["w1"], 0.55 * alpha)
        rect(fr, xx, y1 - 9, xx + 4, y1 - 5, C["w1"], 0.55 * alpha)


def press_amt(t, pulses):
    """lever travel 0..1: fast attack, springy release"""
    a = 0.0
    for on, off, _ in pulses:
        if on <= t < off:
            a = max(a, eo3((t - on) / 0.012))
        elif t >= off:
            a = max(a, expd(t - off, 0.03) * (0.5 + 0.5 * math.cos((t - off) * 120)))
    return clamp(a)


def key_scene(fr, t):
    t0 = Q.SCENES["key"][0]
    age = t - t0
    lamp_bg(fr, 1.0)
    keyed = [(on, off, s) for on, off, s in Q.V_PULSES]
    cov = sum(max(0.0, min(off, t + 1 / FPS) - max(on, t)) for on, off, _ in keyed) * FPS
    cov = clamp(cov)
    wordmark(fr, 9.99, 1.0, 0, 0, reg="key_brand", alpha=1.0, key_fill=0.0)
    led(fr, 656, 170, 13, clamp(cov + 0.9 * expd(t - Q.GATE_T, 0.3) if t >= Q.GATE_T else cov))
    # title block
    a = clamp(age / 0.12)

    def fx_h(i, n, ch):
        z = age - 0.025 * i
        kk = eo5(z / 0.15)
        return dict(alpha=clamp(z / 0.02), sy=1 + 0.9 * (1 - kk), blur=8 * (1 - kk), chroma=6 * (1 - kk), dy=-24 * (1 - kk), glow=0.9 * expd(z, 0.25) if z >= 0 else 0)
    text(fr, "LEVEL 10 . FINAL", "mono", 18, 48, 262, C["amber"], "l", 4, a, 0.3, reg="k_eyebrow", group="k_title")
    text(fr, "THE HARBOR GATE", "anton", 76, 48, 346, C["bone"], "l", 3, 1.0, 0.0, fx=fx_h, reg="k_title", group="k_title")
    # Wren's paper tape prints SEND V
    text(fr, "WREN SENDS", "mono", 15, 48, 394, C["ash"], "l", 3, pr(age, 0.05, 0.15), 0.0, reg="k_lab1", group="k_lab1")
    sl = clamp((age - 0.04) / 0.1)
    paper_tape(fr, 48, 404, 672, 494, sl)
    msg = "SEND V"
    for i, ch in enumerate(msg):
        tp = Q.SENDV_T + i * (2 / 30)
        if t >= tp:
            z = t - tp
            kk = eo5(z / 0.1)
            text(fr, ch, "tape", 64, 82 + i * 56, 470, C["ink"], "l", 0, clamp(z / 0.01), 0.0, fx=lambda i_, n_, c_: dict(sy=1 + 0.4 * (1 - kk), dy=-8 * (1 - kk), blur=3 * (1 - kk)))
    fr.reg("k_tape", (82, 424, 82 + 6 * 56, 478), "text", "k_tape")
    # the player's keyed output
    text(fr, "YOU KEY", "mono", 15, 48, 540, C["ash"], "l", 3, pr(age, 0.3, 0.4), 0.0, reg="k_lab2", group="k_lab2")
    elems = Q.V_PULSES
    wd = [(28 if s == "." else 84) for _, _, s in elems]
    total = sum(wd) + 22 * (len(wd) - 1)
    x = 360 - total / 2
    cy = 592
    for (on, off, s), w_ in zip(elems, wd):
        if t >= on:
            held = clamp((t - on) / max(off - on, 1e-3))
            w_now = w_ if s == "." else max(28, 84 * (held if t < off else 1))
            lit = on <= t < off
            col = C["amber_hi"] if lit else C["amber"]
            rrect(fr, x, cy - 14, x + w_now, cy + 14, 14, col, 1.0 if lit else 0.85, 1.6 if lit else 0.5)
        else:
            rrect(fr, x, cy - 14, x + w_, cy + 14, 14, C["w3"], 0.9, 0.0, th=2)
        x += w_ + 22
    fr.reg("k_glyphs", (360 - total / 2, cy - 14, 360 + total / 2, cy + 14), "art", "k_glyph")
    # the lamp
    lamp_amt = clamp(cov + (0.95 if t >= Q.GATE_T else 0.0))
    lamp_amt = max(lamp_amt, 0.12)
    lcx, lcy = 360, 716
    ring(fr, (lcx, lcy), 46, C["brass_lo"], 4, 1.0)
    ring(fr, (lcx, lcy), 40, C["w2"], 1, 1.0, fill=True)
    ring(fr, (lcx, lcy), 40, C["amber"] * (0.4 + 0.6 * lamp_amt) + C["amber_hi"] * 0.4 * lamp_amt, 1, lamp_amt, 1.6 * lamp_amt, fill=True)
    radial(fr, lcx, lcy, 90 + 360 * lamp_amt, C["amber"], 0.55 * lamp_amt, True, 2.2)
    fr.reg("k_lamp", (lcx - 50, lcy - 50, lcx + 50, lcy + 50), "art", "k_lamp")
    # the straight key
    pa = press_amt(t, keyed)
    px, py = 236, 905
    rrect(fr, 168, 906, 552, 976, 14, C["w3"], 1.0)
    rrect(fr, 168, 906, 552, 976, 14, C["brass_lo"], 1.0, th=2)
    rect(fr, 196, 940, 524, 944, C["w1"], 0.9)
    ang = math.radians(5.5 * pa)
    tipx, tipy = px + 290 * math.cos(ang), py + 290 * math.sin(ang)
    line(fr, (px, py), (tipx, tipy), C["brass"], 16, 1.0, 0.0)
    line(fr, (px, py - 5), (tipx, tipy - 5), C["brass_hi"], 4, 0.9, 0.0)
    ring(fr, (tipx - 30, tipy - 24), 26, C["ox"], 1, 1.0, fill=True)
    ring(fr, (tipx - 30, tipy - 24), 26, C["ox"] * 1.6, 2, 0.8)
    ring(fr, (px, py), 12, C["brass_hi"], 1, 1.0, fill=True)
    ring(fr, (tipx - 70, 936), 8, C["amber_hi"] if pa > 0.5 else C["w1"], 1, 1.0, 1.5 * (pa > 0.5), fill=True)
    fr.reg("k_key", (168, 880, 552, 976), "art", "k_key")
    # prompt
    if t < Q.GATE_T:
        s = "KEY IT BACK."
        n = int(clamp((age - 0.35) / 0.14) * len(s))
        text(fr, s[:n], "anton", 56, 360, 1032, C["amber_hi"], "c", 5, pr(age, 0.3, 0.38), 0.5, reg="k_prompt", group="k_prompt")
    # the lamp catches -> the gate opens onto grey dawn
    if t >= Q.GATE_T:
        d = t - Q.GATE_T
        radial(fr, lcx, lcy, 620, C["amber_hi"], 0.55 * expd(d, 0.2), True, 1.6)
        p = eio(d / (Q.SCENES["lock"][0] - Q.GATE_T))
        half = 360 * (1 - p)
        # dawn behind the doors
        sky = np.linspace(0, 1, H, dtype=np.float32)[:, None]
        dawn = (C["tape"][None, :] * (1 - sky) + C["amber"][None, :] * 0.55 * sky)
        x0, x1 = int(half), int(W - half)
        if x1 > x0:
            bright = 0.9 * eio(clamp(d / 0.08))
            fr.F[:, x0:x1] = fr.F[:, x0:x1] * (1 - bright) + dawn[:, None, :] * bright
            fr.E[:, x0:x1] += dawn[:, None, :] * 0.5 * bright
        # door leaves with brass studs
        for sgn in (-1, 1):
            if sgn < 0:
                xa_, xb_ = 0, int(half)
            else:
                xa_, xb_ = int(W - half), W
            if xb_ > xa_:
                fr.F[:, xa_:xb_] = C["w1"] * 0.9
                for yy in range(110, H, 90):
                    ring(fr, ((xb_ - 14) if sgn < 0 else (xa_ + 14), yy), 5, C["brass"], 1, 0.9, fill=True)
                edge = (xb_ - 3) if sgn < 0 else xa_
                rect(fr, edge, 0, edge + 3, H, C["amber_hi"], 0.95, 1.6)




# ------------------------------------------------------------------ LOCKUP (drop 2)
def lockup(fr, t):
    t0 = Q.SCENES["lock"][0]
    age = t - t0
    lamp_bg(fr, 1.2)
    radial(fr, 360, 560, 520, C["amber"], 0.20, True, 1.7)
    radial(fr, 360, 480, 700, C["amber_hi"], 0.9 * expd(age, 0.12), True, 1.3)
    rect(fr, 0, 0, W, H, C["amber_hi"], 0.5 * expd(age, 0.07), 1.0, True)
    st = t - 29.0
    if st >= 0:                                    # final stamp on the last hit
        radial(fr, 360, 600, 300 + 500 * eo3(st / 0.4), C["amber_hi"], 0.7 * expd(st, 0.18), True, 1.5)
        ring(fr, (360, 600), 80 + 700 * eo3(st / 0.5), C["amber_hi"], 5, 0.9 * (1 - eo3(st / 0.5)), 2.0)
    wordmark(fr, t, 0.0, t0, t0 + 0.16, reg="lock", key_fill=clamp((t - t0 - 0.25) / 0.08) + 0.3 * expd(st, 0.2) * (st >= 0), echo=expd(age - 0.05, 0.6) + 0.8 * expd(st, 0.3) * (st >= 0))
    s = "Learn the code. Hear the line."
    text(fr, s, "serif", 44, 360, 944, C["txt"], "c", 1, 1.0, 0.2, fx=lambda i, n, ch: entry(i % 5, t - (t0 + 0.55 + 0.022 * i)), reg="tagline2", group="tagline2")
    from morse import MORSE
    word = "LAMPLIT"
    dot, dash, gap, lg = 9, 27, 7, 20
    widths = [sum((dot if s_ == "." else dash) for s_ in MORSE[ch]) + gap * (len(MORSE[ch]) - 1) for ch in word]
    total = sum(widths) + lg * (len(word) - 1)
    x = 360 - total / 2
    ycen = 996
    for i, ch in enumerate(word):
        a = t - (Q.LOCK_MORSE_T0 + 0.1 * i)
        for s_ in MORSE[ch]:
            w_ = dot if s_ == "." else dash
            if a >= 0:
                rrect(fr, x, ycen - 4.5, x + w_, ycen + 4.5, 4.5, C["amber_hi"] if a < 0.12 else C["amber"], 1.0, 1.8 * expd(a, 0.15) + 0.4)
            else:
                rrect(fr, x, ycen - 4.5, x + w_, ycen + 4.5, 4.5, C["w3"], 0.9)
            x += w_ + gap
        x += lg - gap
    fr.reg("lock_morse", (360 - total / 2, ycen - 5, 360 + total / 2, ycen + 5), "art", "lock_morse")
    u = "atelieraura.github.io/lamplit-key"
    n = int(clamp((t - 28.3) / 0.6) * len(u))
    text(fr, scramble(u, clamp((t - 28.3) / 0.6), 2)[:max(n + 3, 0)] if n < len(u) else u, "mono", 22, 360, 1046, C["amber"], "c", 1, clamp((t - 28.3) / 0.05), 0.6, reg="url", group="url")
    marquee(fr, t, "LAMPLIT KEY . ", 112, 90, 360, C["amber"], 0.18, 1)
    marquee(fr, t, "SEND IT BACK . ", 1262, 90, 360, C["amber"], 0.18, -1)


# ------------------------------------------------------------------ director
def scene_of(t):
    for k, (a, b) in Q.SCENES.items():
        if a - 1e-9 <= t < b - 1e-9:
            return k
    return "lock"


def render_scene(f):
    t = f / FPS
    sc = scene_of(t)
    fr = Frame()
    bone = np.array([0.82, 0.86, 0.95], np.float32)
    amb = np.array([1.0, 0.82, 0.55], np.float32)
    post = dict(rain=None, fade=1.0, glitch=0.0, bloom_k=1.0)
    if sc == "cold":
        cold(fr, t)
        post["rain"] = dict(tint=bone, gain=0.22)
    elif sc in ("wren", "op"):
        agent(fr, t, sc)
        post["rain"] = dict(tint=bone, gain=0.16)
        post["glitch"] = 0.35 * expd(t - AG[sc]["ts"], 0.1) + (0.7 * pr(t, 9.6, 10.0) if sc == "op" else 0.0)
    elif sc == "brand":
        brand(fr, t)
        post["rain"] = dict(tint=amb, gain=0.10)
    elif sc == "levels":
        i = level_index(t)
        level_page(fr, t, i)
        a = t - Q.LV_T[i]
        ex = pr(a, Q.LV_END[i] - Q.LV_T[i] - 0.14, Q.LV_END[i] - Q.LV_T[i])
        post["rain"] = dict(tint=amb, gain=0.10)
        post["glitch"] = 0.55 * expd(a, 0.09) + 0.9 * ex
    elif sc == "key":
        key_scene(fr, t)
        post["rain"] = dict(tint=amb, gain=0.12)
        post["glitch"] = 0.5 * expd(t - 24.0, 0.1)
    else:
        lockup(fr, t)
        post["rain"] = dict(tint=amb, gain=0.10)
        post["fade"] = 1.0 - 0.95 * pr(t, 29.55, 30.0)
    return fr, post


_TEX = {}


def tex(name, f):
    if name not in _TEX:
        fr, _ = render_scene(f)
        _TEX[name] = fr.F.copy()
    return _TEX[name]


def render(f):
    """frame f: scene + glass overlays (drop-1 shatter over the brand reveal, drop-2 reverse re-assembly into the lockup)"""
    t = f / FPS
    fr, post = render_scene(f)
    if Q.SHATTER_T <= t < 11.3:
        shatter.draw(fr.F, tex("op", 299), t - Q.SHATTER_T)
    elif Q.REASSEMBLE[0] <= t < Q.REASSEMBLE[1]:
        age = 0.049 + (Q.REASSEMBLE[1] - t) / (Q.REASSEMBLE[1] - Q.REASSEMBLE[0]) * 0.75
        shatter.draw(fr.F, tex("lock", 816), age)
        post["glitch"] = max(post["glitch"], 0.6)
    return fr, post
