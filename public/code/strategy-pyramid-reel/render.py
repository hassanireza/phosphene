#!/usr/bin/env python3
"""Strategy Pyramid reel renderer: 720x1280 (9:16), 30 fps, 40 s, beat-synced to assets/track.mp3 (looped on the grid).
  python render.py                 full render -> out/strategy-pyramid.mp4
  python render.py --qa            layout QA only (safe area + text/object collisions on all 1200 frames)
  python render.py --stills        also writes key frames to out/stills/
  python render.py --part 0 --parts 4   render one quarter to out/part0.mp4 (video only), then `--mux` joins them with audio
Needs: playwright (chromium), ffmpeg, numpy, scipy."""
import argparse, base64, pathlib, subprocess, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.resolve(); FPS, DUR = 30, 40; OUT = ROOT/"out"
STILLS = {0,50,95,140,150,200,260,290,420,560,700,860,1000,1140,1230-60,1190}
def enc(video_only):
    return ["ffmpeg","-y","-loglevel","error","-f","image2pipe","-framerate",str(FPS),"-c:v","png","-i","-"]
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--qa", action="store_true"); ap.add_argument("--stills", action="store_true")
    ap.add_argument("--part", type=int); ap.add_argument("--parts", type=int, default=4); ap.add_argument("--mux", action="store_true"); ap.add_argument("--out", default=str(OUT/"strategy-pyramid.mp4")); a = ap.parse_args()
    OUT.mkdir(exist_ok=True); (OUT/"stills").mkdir(exist_ok=True)
    if a.mux:
        lst = OUT/"parts.txt"; lst.write_text("".join(f"file 'part{i}.mp4'\n" for i in range(a.parts)))
        subprocess.run(["ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i",str(lst),"-i",str(ROOT/"assets/score.wav"),"-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","256k","-movflags","+faststart","-shortest",a.out],check=True); return 0
    for s in ("beatgrid","makeaudio"): subprocess.run([sys.executable, str(ROOT/f"tools/{s}.py")], check=True, cwd=ROOT)
    n = FPS*DUR; lo, hi = 0, n
    if a.part is not None: lo, hi = n*a.part//a.parts, n*(a.part+1)//a.parts
    full = a.part is None and not a.qa; bad = 0; ff = None
    if not a.qa:
        v = ["-c:v","libx264","-preset","slow","-crf","20","-pix_fmt","yuv420p","-r",str(FPS),"-movflags","+faststart"]
        if full: cmd = enc(0)+["-i",str(ROOT/"assets/score.wav"),"-map","0:v","-map","1:a"]+v+["-c:a","aac","-b:a","256k","-shortest",a.out]
        else: cmd = enc(0)+v+[str(OUT/f"part{a.part}.mp4")]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--allow-file-access-from-files"]); pg = br.new_page(viewport={"width":720,"height":1280}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.goto((ROOT/"index.html").as_uri())
        pg.evaluate("Promise.all([document.fonts.load('100px Anton'),document.fonts.load('16px \"DejaVu Sans Mono\"')])"); pg.wait_for_timeout(400)
        for f in range(lo, hi):
            r = pg.evaluate(f"renderFrame({f},{'false' if a.qa else 'true'})")
            if r["v"]: bad += 1; print(f"frame {f}: {r['v']}")
            if ff:
                png = base64.b64decode(r["png"]); ff.stdin.write(png)
                if a.stills and f in STILLS: (OUT/f"stills/f{f:04d}.png").write_bytes(png)
        br.close()
    if ff: ff.stdin.close(); ff.wait()
    print(f"frames={hi-lo} layout-violations={bad} js-errors={errs}"); return 1 if bad or errs else 0
sys.exit(main())
