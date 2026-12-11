#!/usr/bin/env python3
"""Builds assets/score.wav (DUR s) from the 16 s track: loops a 24-beat (6 bar) phrase cut at the beat-grid start so the
grid never drifts, with 6 ms de-click fades at each loop seam and a 1.2 s fade-out."""
import json, subprocess, pathlib, math, numpy as np, scipy.io.wavfile as w
root = pathlib.Path(__file__).resolve().parent.parent; DUR = 40; SR = 44100
start = json.load(open(root/"assets/beats.json"))["start"]; T = 0.65; beats = 24; n = round(beats*T*SR)
subprocess.run(["ffmpeg","-y","-loglevel","error","-ss",str(start),"-t",str(beats*T+.05),"-i",str(root/"assets/track.mp3"),"-ar",str(SR),"-ac","2",str(root/"assets/_seg.wav")],check=True)
_, x = w.read(root/"assets/_seg.wav"); x = x.astype(np.float64)[:n]
if len(x) < n: x = np.pad(x, ((0, n-len(x)), (0, 0)))
f = int(.006*SR); ramp = np.linspace(0, 1, f)[:, None]; x[:f] *= ramp; x[-f:] *= ramp[::-1]
y = np.tile(x, (math.ceil(DUR*SR/n), 1))[:DUR*SR]; fo = int(1.2*SR); y[-fo:] *= np.linspace(1, 0, fo)[:, None]**1.5
w.write(root/"assets/score.wav", SR, np.clip(y, -32768, 32767).astype(np.int16)); (root/"assets/_seg.wav").unlink()
print(f"score.wav {DUR}s from {beats}-beat loop @ {start}s")
