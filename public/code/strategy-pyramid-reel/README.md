# The Strategy Pyramid, 40 s reel (720x1280, 30 fps)

Canvas 2D scenes rendered frame by frame in Chromium (Playwright), muxed with FFmpeg. Same pipeline as the Atelier Aura reel.

    pip install playwright numpy scipy && playwright install chromium
    python render.py          # out/strategy-pyramid.mp4
    python render.py --qa     # safe-area + text/object collision check on all 1200 frames
    python render.py --stills # also dumps key frames to out/stills/
    # sandbox tip: render in quarters (--part 0..3 --parts 4) then --mux

- Audio: `assets/track.mp3`, cut at 0.13 s (`assets/beats.json`). Pulse = 0.65 s (92.3 BPM); frame 0 is beat 0; the 16 s track is looped on a 24-beat phrase (tools/makeaudio.py) to cover 40 s.
- Timeline in beats (`src/main.js` header): 0-4 hook | 4-54 build, 5 beats (3.25 s) per layer: word slams on beat 0, drops into its bar on beat 1, then a question + definition is held to be read | 50 apex ignites | 54-61.5 cascade Why -> Technique on 16ths + payoff line. Reading time per layer is SLOT in src/main.js.
- Copy and layers live in `LAYERS` at the top of `src/main.js`. Palette in `TOK`, one place, easy to swap for the exact Theory Gambit tokens.
- QA guarantees: all text inside x 56-640 / y 196-1010, no text/text or text/object overlap on any frame.
- Fonts: Anton (display) and JetBrains Mono lead the stacks; fallbacks are Archivo Black/Impact and DejaVu Sans Mono.
