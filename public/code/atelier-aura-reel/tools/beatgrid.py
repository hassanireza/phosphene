"""Beat analysis for the promo. Cuts the 13 s window from the track, detects kick
onsets (40-140 Hz) and hat onsets (7-10.5 kHz), fits a regular grid and writes
assets/beats.json. Every animation in scenes.js is driven by this grid."""
import json, subprocess, sys
import numpy as np, scipy.io.wavfile as w, scipy.signal as s

def analyse(track, start, dur, wav="/tmp/aura_clip.wav"):
    subprocess.run(["ffmpeg","-y","-loglevel","error","-ss",f"{start:.4f}","-t",str(dur),"-i",track,"-ac","1","-ar","44100",wav],check=True)
    sr,x = w.read(wav); x = x.astype(np.float64)/32768
    hop = 32; fps = sr/hop
    def env(lo, hi):
        sos = s.butter(4,[lo/(sr/2),hi/(sr/2)],"band",output="sos"); y = s.sosfiltfilt(sos,x)
        return np.sqrt(np.convolve(y**2,np.ones(hop*2)/(hop*2),"same"))[::hop]
    def onsets(e, thr, dist):
        on = np.maximum(np.diff(e,prepend=0),0)
        pk,_ = s.find_peaks(on,height=on.max()*thr,distance=int(fps*dist)); return pk/fps
    return onsets(env(40,140),.22,.3), onsets(env(7000,10500),.3,.15)

def fit(t):
    best = None
    for T in np.arange(0.440,0.456,0.00002):
        ph = np.angle(np.mean(np.exp(2j*np.pi*t/T)))/(2*np.pi)*T
        err = np.mean(np.abs(((t-ph+T/2)%T)-T/2))
        if best is None or err < best[0]: best = (err,T,ph)
    return best

if __name__ == "__main__":
    track, start, dur = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
    kicks, hats = analyse(track,start,dur)
    err,T,ph = fit(kicks)
    if ph > T/2: ph -= T
    print(f"kicks={len(kicks)} period={T:.5f}s ({60/T:.2f} BPM) phase={ph*1000:.1f}ms residual={err*1000:.1f}ms")
    json.dump({"start":start,"duration":dur,"period":T,"offset":ph,"kicks":[round(float(k),4) for k in kicks],"hats":[round(float(h),4) for h in hats]},
              open("assets/beats.json","w"))
