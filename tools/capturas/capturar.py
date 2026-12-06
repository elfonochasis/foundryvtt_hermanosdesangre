"""Captura las páginas de tools/capturas/html en docs/capturas (PNG)."""
import pathlib, sys
from playwright.sync_api import sync_playwright
from PIL import Image

RAIZ = pathlib.Path(__file__).resolve().parents[2]
HTML = RAIZ / "tools" / "capturas" / "html"
OUT = RAIZ / "docs" / "capturas"
OUT.mkdir(parents=True, exist_ok=True)
solo = sys.argv[1:] or None

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files", "--disable-web-security"])
    pg = b.new_page(device_scale_factor=1.5, viewport={"width": 1600, "height": 900})
    for f in sorted(HTML.glob("*.html")):
        if solo and f.stem not in solo:
            continue
        pg.goto(f.as_uri())
        pg.wait_for_timeout(700)
        pg.evaluate("document.fonts.ready")
        body = pg.query_selector("body")
        png = OUT / f"{f.stem}.png"
        body.screenshot(path=str(png))
        Image.open(png).convert("RGB").save(OUT / f"{f.stem}.webp", "WEBP", quality=85)
        png.unlink()
        print("ok", f.stem)
    b.close()
