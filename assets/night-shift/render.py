"""Draw dumped Night Shift frames the way the page's canvas player does, then encode."""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

src, out_w = sys.argv[1], int(sys.argv[2])
meta = json.load(open(src + ".json"))
W, H, F = meta["W"], meta["H"], meta["frames"]
pal = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in meta["palette"]]
data = np.fromfile(src, dtype="<u2").reshape(F, H, W)

CW, LH = 7, 13
font = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 12)
# Glyph atlas: one white mask per printable character, tinted per palette colour.
masks = {}
for code in range(33, 127):
    m = Image.new("L", (CW, LH), 0)
    d = ImageDraw.Draw(m)
    ch = chr(code)
    w = d.textlength(ch, font=font)
    d.text(((CW - min(w, CW)) / 2, 10), ch, font=font, fill=255, anchor="ls")
    masks[code] = np.asarray(m, dtype=np.float32) / 255.0

out_h = round(out_w * H * LH / (W * CW))
for f in range(F):
    img = np.zeros((H * LH, W * CW, 3), dtype=np.float32)
    img[:] = pal[0]
    cells = data[f]
    for y in range(H):
        for x in range(W):
            v = int(cells[y, x])
            code, colour = v & 255, v >> 8
            if code <= 32:
                continue
            m = masks[code][..., None]
            tile = img[y * LH:(y + 1) * LH, x * CW:(x + 1) * CW]
            tile[:] = tile * (1 - m) + np.array(pal[colour], dtype=np.float32) * m
    base = Image.fromarray(img.clip(0, 255).astype(np.uint8))
    # Glow: blurred copy added on top at 54 %, as in the page's player.
    glow = np.asarray(base.filter(ImageFilter.GaussianBlur(5)), dtype=np.float32)
    lit = (img + glow * 0.54).clip(0, 255).astype(np.uint8)
    Image.fromarray(lit).resize((out_w, out_h), Image.LANCZOS).save(f"png/{f:03d}.png")
    if f % 25 == 0:
        print("frame", f, flush=True)
print(out_w, out_h)
