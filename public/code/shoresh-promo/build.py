"""Inline the Shoresh app CSS (copied untouched from the repo), the font mapping, timeline and audio features -> promo.html"""
import json
from pathlib import Path

import timeline as TL

H = Path(__file__).resolve().parent

FONTS = """
/* Shoresh asks for Fraunces (display, italic), DM Sans (text) and Noto Serif Hebrew. DM Sans is the real font. Fraunces and Noto Serif Hebrew
   are not installable offline here, so the closest bundled faces answer to the SAME family names: Lora (warm old-style italic) and FreeSerif
   (clean Hebrew with correct vowel-point placement).  The repo CSS stays untouched.  To use the originals, drop the real .ttf files into
   fonts/ and change the src urls below. */
@font-face { font-family: 'Fraunces'; font-style: italic; font-weight: 100 900; src: url('fonts/Lora-Italic-Variable.ttf'); }
@font-face { font-family: 'Fraunces'; font-style: normal; font-weight: 100 900; src: url('fonts/Lora-Variable.ttf'); }
@font-face { font-family: 'DM Sans'; font-style: normal; font-weight: 100 1000; src: url('fonts/DMSans.ttf'); }
@font-face { font-family: 'DM Sans'; font-style: italic; font-weight: 100 1000; src: url('fonts/DMSans-Italic.ttf'); }
@font-face { font-family: 'Noto Serif Hebrew'; font-weight: 100 600; src: url('fonts/FreeSerif.ttf'); }
@font-face { font-family: 'Noto Serif Hebrew'; font-weight: 700 900; src: url('fonts/FreeSerifBold.ttf'); }
"""


def main():
    css = (H / "assets" / "shoresh-app.css").read_text()
    html = (H / "promo.src.html").read_text()
    html = html.replace("/*__FONTS__*/", FONTS).replace("/*__SHORESH_CSS__*/", css)
    html = html.replace("/*__TL__*/", "const TL = " + json.dumps(TL.as_dict()) + ";")
    feats = json.loads((H / "features.json").read_text())
    html = html.replace("/*__FEATURES__*/", "const FEAT = " + json.dumps({k: feats[k] for k in ("bass", "mid", "hat")}) + ";")
    (H / "promo.html").write_text(html)
    print("wrote promo.html", len(html) // 1024, "KB")


if __name__ == "__main__":
    main()
