"""Turn a logo picture into the blocks used by the opening animation.

    python tools/make-logo-grid.py new-logo.png

Needs Pillow. Use the symbol only (no small text), on a transparent or white background.
Rewrites js/logo-grid.js. Also replace images/logo-mark.svg, which the page header uses.
"""
import json
import sys
from pathlib import Path
from PIL import Image

LIMIT = 3200  # blocks.js has 3249 blocks in total
out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / "js" / "logo-grid.js"
im = Image.open(sys.argv[1]).convert("RGBA")
solid = im.getchannel("A").point(lambda v: 255 if v > 127 else 0)
light = im.convert("RGB").convert("L").point(lambda v: 0 if v > 235 else 255)
if solid.getextrema()[0] == 255:  # no transparency: treat white as background
    solid = light
box = solid.getbbox()
im, solid = im.convert("RGB").crop(box), solid.crop(box)

for width in range(120, 20, -1):
    height = max(1, round(width * im.height / im.width))
    mask = solid.resize((width, height), Image.BOX)
    count = sum(mask.histogram()[128:])
    if count <= LIMIT:
        break

flat = Image.composite(im, Image.new("RGB", im.size, "white"), solid)
small = flat.resize((width, height), Image.NEAREST).quantize(4, dither=Image.Dither.NONE)
pal, px, mk = small.getpalette(), small.load(), mask.load()
used = {}
white = {i for i in range(4) if min(pal[i * 3:i * 3 + 3] or [255]) > 235}
for y in range(height):
    for x in range(width):
        if mk[x, y] > 127 and px[x, y] not in white:
            used[px[x, y]] = used.get(px[x, y], 0) + 1
order = sorted(used, key=used.get, reverse=True)
key = {c: "abcdefgh"[i] for i, c in enumerate(order)}
colors = {key[c]: "#%02x%02x%02x" % tuple(pal[c * 3:c * 3 + 3]) for c in order}
rows = ["".join(key[px[x, y]] if px[x, y] in key and mk[x, y] > 127 else "." for x in range(width)) for y in range(height)]
out.write_text(
    "/* The logo as a grid of blocks, made by tools/make-logo-grid.py. */\nwindow.KHAYYAM_LOGO = "
    + json.dumps({"colors": colors, "rows": rows}, indent=1) + ";\n", encoding="utf-8")
print(f"{width} x {height}, {count} blocks, colours {colors}")
