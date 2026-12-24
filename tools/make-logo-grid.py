"""Turn the logo pictures into the blocks used by the animation.

    python tools/make-logo-grid.py

Needs Pillow. Reads tools/logo-shapes/: triangle.png (the mark in front) and one picture
per company (what stands behind it), all the same size, black on white.
Rewrites js/logo-grid.js. The flat logos are images/logo-mark.svg and images/logos/.
"""
import json
from pathlib import Path
from PIL import Image

LIMIT = 3200  # blocks.js has 3249 blocks in total
here = Path(__file__).parent
pics = {p.stem: Image.open(p).convert("L").point(lambda v: 255 - v) for p in sorted((here / "logo-shapes").glob("*.png"))}


def grid(im, rows):
    cols = round(rows * im.width / im.height)
    small = im.resize((cols, rows), Image.BOX)
    px = small.load()
    return ["".join("#" if px[x, y] > 127 else "." for x in range(cols)) for y in range(rows)]


def count(g):
    return sum(r.count("#") for r in g)


for rows in range(60, 20, -1):
    grids = {k: grid(im, rows) for k, im in pics.items()}
    front = grids.pop("triangle")
    if count(front) + max(map(count, grids.values())) <= LIMIT:
        break
(here.parent / "js" / "logo-grid.js").write_text(
    "/* The logos as grids of blocks, made by tools/make-logo-grid.py. */\nwindow.KHAYYAM_LOGO = "
    + json.dumps({"front": front, "back": grids}, indent=1) + ";\n", encoding="utf-8", newline="\n")
print(rows, "rows, front", count(front), {k: count(g) for k, g in grids.items()})
print("\n".join(front))
