#!/usr/bin/env python3
"""Atelier Aura promo renderer: 720x1280 (9:16 reel), 30 fps, 13 s, beat-synced.
  python render.py            full render -> out/atelier-aura-reel.mp4
  python render.py --qa       layout QA only (safe area, text/visual collisions), no video
Needs: playwright (chromium), ffmpeg, numpy, scipy."""
import argparse, base64, json, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).parent.resolve()
FPS, DUR = 30, 13
START = 93.1655            # seconds into assets/track.mp3: the first kick of the drop lands on frame 0

def prep():
    subprocess.run([sys.executable, str(ROOT/"tools/beatgrid.py"), str(ROOT/"assets/track.mp3"), str(START), str(DUR)], check=True, cwd=ROOT)
    b = json.load(open(ROOT/"assets/beats.json")); (ROOT/"assets/beats.js").write_text("const BEATS=" + json.dumps(b) + ";")

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--qa", action="store_true"); ap.add_argument("--out", default=str(ROOT/"out/atelier-aura-reel.mp4")); a = ap.parse_args()
    prep(); (ROOT/"out").mkdir(exist_ok=True); n = FPS*DUR; bad = 0
    ff = None
    if not a.qa:
        ff = subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","image2pipe","-framerate",str(FPS),"-c:v","png","-i","-",
            "-ss",str(START),"-t",str(DUR),"-i",str(ROOT/"assets/track.mp3"),
            "-map","0:v","-map","1:a","-c:v","libx264","-preset","slow","-crf","20","-pix_fmt","yuv420p","-r",str(FPS),"-movflags","+faststart",
            "-af",f"afade=t=in:st=0:d=0.012,afade=t=out:st={DUR-0.55}:d=0.55","-c:a","aac","-b:a","256k","-shortest",a.out], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--allow-file-access-from-files"]); pg = br.new_page(viewport={"width":720,"height":1280})
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto((ROOT/"index.html").as_uri()); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(400)
        for f in range(n):
            r = pg.evaluate(f"renderFrame({f},{'false' if a.qa else 'true'})")
            if r["v"]: bad += 1; print(f"frame {f}: {r['v']}")
            if ff: ff.stdin.write(base64.b64decode(r["png"]))
        br.close()
    if ff: ff.stdin.close(); ff.wait()
    print(f"frames={n} layout-violations={bad} js-errors={errs}")
    return 1 if bad or errs else 0
sys.exit(main())
