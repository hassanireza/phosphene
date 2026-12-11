"""Single source of truth for picture AND sound - SHORESH promo.  10.000 s, 60 fps, 600 frames, 720x1280 (9:16).

The music is the uploaded track, cut at SRC_START.  It runs at 134.01 BPM (beat = 0.44772 s = 26.86 frames), so cues are placed on
the *measured* beat grid (audio_features.py), not on a rounded tempo.  The window starts two beats before the track's big drop:

    beat 0-2   riser (logo + wordmark)          beat 2  DROP (bass note on every beat from here)
    beat 2-6   bar 1   beat 6-10  bar 2   beat 10-14  bar 3   beat 14-18  bar 4   beat 18-22  bar 5 + final downbeat hit at beat 22
"""
FPS = 60
N = 600
W, H = 720, 1280

PER = 0.4477187639600727        # seconds per beat, fitted on the track's kicks (residual 2 ms)
SRC_START = 92.35025985         # seconds into the mp3 where the cut starts (refined by audio_features.py -> features.json)
BPM = 60 / PER


def bf(k: float) -> int:
    """frame of beat k (fractions allowed: 0.5 = the '&')"""
    return round(k * PER * FPS)


BEATS = [bf(k) for k in range(0, 23)]

# scene -> (first frame, last frame + 1)
SCENES = {
    "riser":  (0, bf(2)),
    "head":   (bf(2), bf(6)),
    "root":   (bf(6), bf(10)),
    "family": (bf(10), bf(14)),
    "path":   (bf(14), bf(18)),
    "end":    (bf(18), N),
}

# name -> frame.  Every one of these is a beat or an '&' of the measured grid, except the two riser hat hits.
CUES = {
    # riser: logo pops on beat 0, wordmark on the first hat, sparks on the second hat
    "logo": bf(0), "wm": 7, "hat2": 34,
    # bar 1: the drop lands "Learn", "Hebrew" on the '&', "from the" on beat 2, "root." on beat 3
    "h1": bf(2), "h2": bf(2.5), "h3": bf(3), "h4": bf(4),
    # bar 2: three letters on beat 1, the "&" and beat 2, then the meaning lands on beat 3 so it is readable for a full second
    "r1": bf(6), "r2": bf(6.5), "r3": bf(7), "r4": bf(8),
    # bar 3: headline on the bar, one word-card per beat
    "f0": bf(10), "f1": bf(11), "f2": bf(12), "f3": bf(13),
    # bar 4: the level path fills on every '&', second headline line lands on beat 16
    "p1": bf(14), "p2": bf(14.5), "p3": bf(15), "p4": bf(15.5), "p5": bf(16), "p6": bf(16),
    # bar 5: logo on the bar, wordmark, tagline on beat 19, button on beat 20, press on the final downbeat
    "e1": bf(18), "e2": bf(18) + 4, "e3": bf(19), "e4": bf(20), "e5": bf(20) + 14, "final": bf(22),
}
WIPES = [bf(2), bf(6), bf(10), bf(14), bf(18)]     # a colour shutter closes on each of these downbeats


def as_dict() -> dict:
    return dict(fps=FPS, n=N, per=PER, bpm=BPM, beats=BEATS, scenes=SCENES, cues=CUES, wipes=WIPES)
