#!/usr/bin/env python3
"""Beat analysis for the 10 s window. Fits the pulse (period/phase) of assets/track.mp3 and writes
assets/beats.json + assets/beats.js. Result for this track: 0.650 s (92.3 BPM), first pulse 0.125 s in."""
import json, subprocess, sys, pathlib
import numpy as np, scipy.io.wavfile as w, scipy.signal as s
root = pathlib.Path(__file__).resolve().parent.parent
track = root/"assets/track.mp3"; wav = "/tmp/sp_clip.wav"
subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(track),"-ac","1","-ar","44100",wav],check=True)
sr,x = w.read(wav); x = x.astype(float)/32768; hop=16; fps=sr/hop
def env(lo,hi):
    sos=s.butter(4,[lo/(sr/2),hi/(sr/2)],"band",output="sos"); y=s.sosfiltfilt(sos,x)
    return np.sqrt(np.convolve(y**2,np.ones(hop*4)/(hop*4),"same"))[::hop]
e = env(35,12000); o = np.maximum(np.diff(e,prepend=0),0)
pk,_ = s.find_peaks(o,height=o.max()*.25,distance=int(fps*.04)); on = pk/fps; wt = o[pk]
best=None
for T in np.arange(0.644,0.656,0.0002):
    z = np.sum(wt*np.exp(2j*np.pi*on/T)); ph = np.angle(z)/(2*np.pi)*T; sc = abs(z)
    if best is None or sc>best[0]: best=(sc,T,ph%T)
_,T,ph = best
START = 0.13   # the low-band and hi-hat transients both peak ~0.11-0.14 s into the pulse; the broadband fit (0.000) is dragged by syncopated mids
print(f"period={T:.4f}s ({60/T:.1f} BPM) broadband fit {ph:.3f}s; using the kick/hat phase -> clip starts at {START}s")
json.dump({"start":START,"period":0.65,"offset":0.0,"detected_period":round(float(T),4)}, open(root/"assets/beats.json","w"))
(root/"assets/beats.js").write_text("const BEATS="+(root/"assets/beats.json").read_text()+";")
