# Shoresh promo - source

10.000 s, 720x1280 (9:16), 60 fps, H.264 + AAC. Music = the uploaded track (cut, not re-synthesised).

    pip install numpy scipy playwright pillow && playwright install chromium     # ffmpeg on PATH
    python audio_features.py music.mp3     # cuts the 10 s window, aligns it to the beat grid, writes out/shoresh_music.wav + features.json
    python build.py                        # inlines the Shoresh app CSS + fonts + timeline + audio envelopes -> promo.html
    python render.py --audit               # 9:16 safe-area / collision / size / contrast / reading-time audit
    python render.py --video out/shoresh_promo.mp4 --audio out/shoresh_music.wav     # ~2.5 min

How the music drives the picture
- Track measured at 134.01 BPM (beat 0.44772 s = 26.86 frames at 60 fps). The cut starts 2 beats before the track's drop, so the video opens
  on the riser, the DROP lands on the first headline word, and each of the 5 following 4-beat bars is one idea, ending on the downbeat at beat 22.
- audio_features.py measures where the bass attacks really land against the grid and shifts the cut until they sit within ~1 ms of it.
- timeline.py holds every cue as a frame number computed from the beat grid (beats and '&'s). Colour wipes close on each bar downbeat.
- features.json = per-frame bass / mid / hat envelopes of the actual audio; the ghost letter, logo glow, roots and button breathe with them.
- Verified on the final MP4: all six downbeat impacts land within 1 frame of the wipe (-10.7 .. +3.7 ms).

Brand: Shoresh app CSS (assets/shoresh-app.css, untouched), logo, real components (word rows, root tiles, level cards, primary button), palette
limestone / tekhelet / olive. Fonts: DM Sans is exact; Lora and FreeSerif stand in for Fraunces and Noto Serif Hebrew (see build.py).
9:16 safe area for text: x 48-648, y 160-1040 (clear of Reels / Shorts / Stories UI). No web address in the video.
