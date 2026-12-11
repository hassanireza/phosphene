# Atelier Aura promo (13 s, 1280x720, 30 fps)

Canvas 2D scenes, rendered frame by frame in Chromium (Playwright) and muxed with FFmpeg, the same pipeline as the Theory Gambit film.

    pip install playwright numpy scipy && playwright install chromium
    python render.py          # out/atelier-aura-promo.mp4
    python render.py --qa     # layout QA only: safe area + text/visual collisions on all 390 frames

- `assets/track.mp3` is cut at 93.1655 s, so the first kick of the drop is frame 0. `tools/beatgrid.py` fits the 134 BPM grid (0.4479 s/beat); every entrance, cut and pulse in `src/scenes.js` is placed on a beat number.
- `src/engine.js` holds the tokens (Abyssal Liturgy), the brand mark and wordmark geometry, the aura chevron field and the text/collision system. `src/studies.js` is the site's four studies, rewritten as pure functions of the beat clock.
- Copy lives in the `COPY` object at the top of `src/scenes.js`.
- Brand fonts (Cormorant Garamond, Jost, JetBrains Mono) lead the font stacks. Install them locally for an exact match; without them the render falls back to Crimson Text, DM Sans and DejaVu Sans Mono.
