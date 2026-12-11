import sys, base64, json
from playwright.sync_api import sync_playwright
frames=[int(x) for x in sys.argv[1:]]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--allow-file-access-from-files"]); pg=b.new_page(viewport={"width":720,"height":1280})
    errs=[]; pg.on("console",lambda m:errs.append(m.text)); pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("file:///home/claude/w/out/atelier-aura-reel/index.html"); pg.wait_for_timeout(500)
    for f in frames:
        r=pg.evaluate(f"renderFrame({f},true)"); open(f"/tmp/f{f:03d}.png","wb").write(base64.b64decode(r["png"])); print(f,r["v"])
    print(errs[:5]); b.close()
