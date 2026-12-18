# Lamplit Key promo v2 - 30 s, 720x1280, 30 fps, 240 BPM (all Python)
    python3 src/score.py                                  # out/score.wav (numpy, scipy)
    python3 src/render.py --still 1,10.1,14               # preview PNGs
    python3 src/render.py --audit                         # safe-space audit (text vs text / faces / margins)
    python3 src/render.py --video out/lamplit_promo_30s_720x1280.mp4   # opencv, pillow, scipy, ffmpeg
1 bar = 1 second. src/cues.py is the single cue sheet (scenes, Morse speed, level times, kicks, strikes); edit it and sound + picture follow.
Drop 1 (10.0 s): call glass shatters (src/shatter.py). Drop 2 (27.0 s): the glass re-forms in reverse into the title.

## Requirements
Python 3.10+, numpy, scipy, opencv-python, Pillow, ffmpeg on PATH.
Run everything from this folder. `out/` is created for the wav and the mp4.
