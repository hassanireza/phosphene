"""THE CUE SHEET (v2, 30 s). Single source of truth for time: score.py and scenes.py both import it.

240 BPM -> beat 0.25 s, BAR = 1.000 s, so "bar n" is simply second n. 30 bars = 30.000 s = 900 frames @ 30 fps.
(16th = 0.0625 s = 1.875 frames: picture events are placed on the nearest frame, audio is sample-exact.)

    0.0 -  1.5  COLD     rain, incoming call
    1.5 -  6.0  WREN     keys GHOST PROTOCOL            (muted kick, tension)
    6.0 - 10.0  OPERATIVE keys SHADOW ACTIVE            (kick + rolling bass build, snare roll, riser)
   10.0 - 11.25 BRAND    DROP 1: the call glass shatters, the lamp catches, LAMPLIT KEY
   11.25- 24.0  LEVELS   ten levels, 5 beats (1.25 s) each, level 10 gets 6 beats
   24.0 - 27.0  KEY      breakdown: Wren sends V, the player keys it, the gate opens, glass re-forms in reverse
   27.0 - 30.0  LOCKUP   DROP 2: wordmark, tagline, LAMPLIT in Morse, URL
"""
from morse import key_text

FPS, W, H = 30, 720, 1280
DUR = 30.0
NF = int(round(DUR * FPS))
BPM = 240
BEAT = 60.0 / BPM          # 0.25
BAR = 4 * BEAT             # 1.0

SCENES = dict(cold=(0.0, 1.5), wren=(1.5, 6.0), op=(6.0, 10.0), brand=(10.0, 11.25), levels=(11.25, 24.0),
              key=(24.0, 27.0), lock=(27.0, 30.0))

# ---------------------------------------------------------------- Morse (standard 3/7 gaps; first letters slow, then 60 WPM burst)
WREN_DITS = {0: 0.050, 1: 0.040, 2: 0.030}
OP_DITS = {0: 0.036, 1: 0.026}
BURST_DIT = 0.020


def _dits(table):
    return lambda i: table.get(i, BURST_DIT)


WREN = key_text("GHOST PROTOCOL", 1.95, _dits(WREN_DITS), letter_gap=3, word_gap=7)
OP = key_text("SHADOW ACTIVE", 6.45, _dits(OP_DITS), letter_gap=3, word_gap=7)
WREN_LOCK = WREN.t_end + 0.05
OP_LOCK = OP.t_end + 0.05

# ---------------------------------------------------------------- levels (from lamplit-key/src/content/levels.ts)
LV_DUR = 1.25
LV_T = [11.25 + LV_DUR * i for i in range(9)] + [22.5]
LV_END = LV_T[1:] + [24.0]
LEVELS = [  # n, title (2 lines), hook, win, effective WPM, noise
    (1, ("THE", "CELLAR"), "LIGHTS DEAD. DOOR STUCK.", "THE FIRST LATCH GIVES.", 6, 0.0),
    (2, ("KEYPAD", "LANDING"), "THREE LETTERS. TYPE THEM IN.", "COLD AIR RUSHES IN.", 6, 0.0),
    (3, ("ROPE", "LOCKER"), "LISTEN FOR THE WORD.", "THE ROPE IS TIED OFF.", 7, 0.0),
    (4, ("PUMP", "ROOM"), "DIGITS ONLY.", "THE PUMP ROARS.", 8, 0.0),
    (5, ("COLOUR", "SWITCHES"), "THROW THEM IN ORDER.", "THE LIGHTS FLICKER ON.", 9, 0.05),
    (6, ("RELAY", "HALL"), "WREN CAN'T HEAR YOU. KEY IT BACK.", "THE RELAY CLACKS.", 10, 0.08),
    (7, ("BOILER", "STAIRS"), "WRONG ORDER VENTS STEAM.", "THE HATCH SWINGS OPEN.", 11, 0.12),
    (8, ("STORM", "GALLERY"), "WIND. STATIC. A THIN SIGNAL.", "LIGHTNING SHOWS THE WAY.", 12, 0.40),
    (9, ("LAMP", "ROOM"), "KEY BACK ONE WORD: LIGHT.", "THE LAMP CATCHES.", 13, 0.35),
    (10, ("THE HARBOR", "GATE"), "FAST. NOISY. THE LAST DOOR.", "GREY DAWN. YOU ARE OUT.", 14, 0.45),
]
STORM_T = LV_T[7] + 0.0

# ---------------------------------------------------------------- weather: (time, tint, strength) flash + thunder on the same instant
STRIKES = [(1.5, "cool", 1.0), (6.0, "red", 0.45), (10.0, "amber", 1.0), (STORM_T, "cool", 1.0), (24.0, "amber", 0.8), (27.0, "amber", 0.7)]

# ---------------------------------------------------------------- hits (time, weight): camera shake, RGB split, tears, + audio impacts
HITS = [(1.5, 0.8), (WREN_LOCK, 0.6), (6.0, 0.7), (OP_LOCK, 0.6), (10.0, 1.0), (10.25, 0.6)]
HITS += [(t, 0.9 if i in (7, 9) else 0.55) for i, t in enumerate(LV_T)]
HITS += [(24.0, 1.0), (27.0, 1.0), (29.0, 0.8)]

PINGS = [0.45, 0.95]

# ---------------------------------------------------------------- the beat (shared by score and camera pulse)
BEATS = [round(BEAT * i, 4) for i in range(int(DUR / BEAT))]
KICK_SOFT = [b for b in BEATS if 3.0 <= b < 6.0]                      # muted thud under Wren
KICK_MID = [b for b in BEATS if 6.0 <= b < 9.95]                      # building under the operative
KICK_FULL = [b for b in BEATS if 10.0 <= b < 23.5] + [b for b in BEATS if 27.0 <= b < 29.0]
KICKS = KICK_SOFT + KICK_MID + KICK_FULL
HEARTS = [23.5, 24.5, 25.5]                                           # breakdown heartbeat
SNARE_ROLL = [9.0 + 0.125 * i for i in range(6)] + [9.75 + 0.0625 * i for i in range(4)]

# ---------------------------------------------------------------- KEY scene (level 10: SEND V)
SENDV_T = 24.15
KEY_DIT = 0.15
KEY_T0 = 24.95
V_PULSES = []
_t = KEY_T0
for _s in "...-":
    _d = KEY_DIT if _s == "." else 3 * KEY_DIT
    V_PULSES.append((_t, _t + _d, _s))
    _t += _d + KEY_DIT
V_END = V_PULSES[-1][1]                 # 26.25
GATE_T = V_END
REASSEMBLE = (26.45, 27.0)               # glass re-forms into the lockup

# ---------------------------------------------------------------- brand / lockup
SHATTER_T = 10.0
LOCK_MORSE_T0 = 27.9


def frame_t(f):
    return f / FPS


if __name__ == "__main__":
    print("WREN", WREN.t0, round(WREN.t_end, 3), "lock", round(WREN_LOCK, 3))
    print("OP  ", OP.t0, round(OP.t_end, 3), "lock", round(OP_LOCK, 3))
    print("levels", [round(x, 3) for x in LV_T], "V", V_PULSES, V_END)
