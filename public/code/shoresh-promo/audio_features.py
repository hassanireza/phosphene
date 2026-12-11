"""Cut the 10 s window out of the uploaded mp3, refine the beat phase, and extract per-frame envelopes that drive the motion.

    python audio_features.py path/to/music.mp3      -> out/shoresh_music.wav, features.json

features.json has one value per video frame (0..1): bass (35-130 Hz), mid (180-2500 Hz), hat (6-10.5 kHz).
promo.html reads them so pulses, the ghost letter and the roots breathe with the real audio, not with a guess.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

import timeline as TL

H = Path(__file__).resolve().parent


def bandenv(x, sr, lo, hi, ms=4):
    sos = butter(4, [lo / (sr / 2), hi / (sr / 2)], "band", output="sos")
    e = np.abs(sosfilt(sos, x))
    k = max(1, int(sr * ms / 1000))
    return np.convolve(e, np.ones(k) / k, "same")


def main(mp3):
    (H / "out").mkdir(exist_ok=True)
    # 1) refine the phase of the grid inside a generous window around the cut (bass onsets vs beat positions)
    wav = H / "out" / "_ref.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{TL.SRC_START - 1}", "-t", "13", "-i", mp3, "-ac", "1", "-ar", "22050", str(wav)], check=True)
    sr, x = wavfile.read(wav)
    x = x.astype(float) / 32768
    lo = bandenv(x, sr, 35, 130)
    d = np.maximum(0, np.diff(lo, prepend=0))
    best = None
    for dt in np.arange(-0.05, 0.05, 0.001):
        s = 0.0
        for k in range(2, 22):
            t = 1.0 + k * TL.PER + dt                       # the cut starts 1.0 s into this analysis wav
            i = int(t * sr)
            s += d[i:i + int(0.02 * sr)].max()
        if best is None or s > best[0]:
            best = (s, dt)
    dt = float(best[1])
    src_start = TL.SRC_START + dt
    print(f"phase correction {dt * 1000:+.1f} ms -> SRC_START {src_start:.4f}")

    # 2) the actual cut: 10 s, 5 ms fade in, 80 ms fade out, loudness-normalised for social platforms.
    #    Cut, measure where the bass attacks really land against the beat grid, shift by the mean error, cut again.
    out = H / "out" / "shoresh_music.wav"
    af = "afade=t=in:d=0.005,afade=t=out:st=9.92:d=0.08,loudnorm=I=-14:TP=-1.5:LRA=7"
    for it in range(3):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{src_start:.4f}", "-t", "10", "-i", mp3, "-af", af, "-ar", "48000", "-ac", "2", str(out)], check=True)
        sr, y = wavfile.read(out)
        y = y.astype(float).mean(axis=1) / 32768
        e = bandenv(y, sr, 35, 130, 3)
        dd = np.maximum(0, np.diff(e, prepend=0))
        offs = []
        for kb in range(2, 22):
            t = kb * TL.PER
            a_, b_ = int((t - 0.06) * sr), int((t + 0.06) * sr)
            offs.append(((a_ + np.argmax(dd[a_:b_])) / sr - t) * 1000)
        mean = float(np.mean(offs))
        print(f"pass {it}: bass attacks sit {mean:+.1f} ms from the beat grid (std {np.std(offs):.1f} ms)")
        if abs(mean) < 4:
            break
        src_start += mean / 1000.0      # attacks early (negative) -> start the cut earlier so they move later
    (H / "out").mkdir(exist_ok=True)

    # 3) per-frame envelopes from the final cut
    sr, y = wavfile.read(out)
    y = y.astype(float).mean(axis=1) / 32768
    feats = {}
    for name, (a, b, ms) in {"bass": (35, 130, 6), "mid": (180, 2500, 5), "hat": (6000, 10500, 4)}.items():
        e = bandenv(y, sr, a, b, ms)
        per_frame = np.array([e[int(f / TL.FPS * sr):int((f + 1) / TL.FPS * sr)].mean() for f in range(TL.N)])
        per_frame = per_frame / (np.percentile(per_frame, 99) + 1e-9)
        feats[name] = [round(float(v), 3) for v in np.clip(per_frame, 0, 1.2)]
    feats["src_start"] = round(src_start, 4)
    (H / "features.json").write_text(json.dumps(feats))
    # sanity: bass energy at each beat frame vs. half a beat later (should be high on the beat after the drop)
    b = np.array(feats["bass"])
    on = np.mean([b[f + 3] for f in TL.BEATS[2:22]])
    off = np.mean([b[f + 3] for f in [TL.bf(k + 0.5) for k in range(2, 22)]])
    print(f"bass on-beat {on:.2f}  vs  off-beat {off:.2f}  (cuts and hits are locked when on-beat >> off-beat)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "music.mp3")
