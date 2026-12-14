"""Draws src/og-card.png, the picture that shows when a page from the site is shared
(WhatsApp, LinkedIn, iMessage, Slack, email previews). 1200x630, the size those apps expect.

It uses the site's own fonts, colours and Doha skyline (the paths in render.js), so the card
matches the banner. Run it again after changing the name or the skyline:

    python3 tools/og-card.py

Needs only Pillow (its FreeType reads the site's .woff2 fonts directly).
"""
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "src" / "fonts"
OUT = ROOT / "src" / "og-card.png"

NAME = "Lamis Quisar"
LINE1 = "Honors Program E-Portfolio"
LINE2 = "Qatar University"

SUN, SUN2, MAROON, MAROON2, HEAD = "#f9cdb0", "#fde7c4", "#7a1230", "#4f0b1f", "#4a2a31"
W, H, SS = 1200, 630, 3  # draw 3x larger, then shrink, for smooth edges


def skyline_paths():
    """The building outlines, read straight from render.js so the card never drifts from the site."""
    src = (ROOT / "src" / "render.js").read_text()
    block = src[src.index("const B = ["):src.index("];", src.index("const B = ["))]
    return re.findall(r'"(M[^"]+)"', block)


def path_points(d, steps=24):
    """A small SVG path reader for the commands the skyline uses: M V H v h l C Q z."""
    toks = re.findall(r"[A-Za-z]|-?\d*\.?\d+", d)
    pts, x, y, cmd, i = [], 0.0, 0.0, None, 0
    num = lambda: float(toks[i])
    while i < len(toks):
        if re.match(r"[A-Za-z]", toks[i]):
            cmd = toks[i]; i += 1
            if cmd in "zZ":
                continue
        if cmd == "M": x, y = float(toks[i]), float(toks[i + 1]); i += 2; pts.append((x, y)); cmd = "L"
        elif cmd == "L": x, y = float(toks[i]), float(toks[i + 1]); i += 2; pts.append((x, y))
        elif cmd == "l": x += float(toks[i]); y += float(toks[i + 1]); i += 2; pts.append((x, y))
        elif cmd == "V": y = num(); i += 1; pts.append((x, y))
        elif cmd == "v": y += num(); i += 1; pts.append((x, y))
        elif cmd == "H": x = num(); i += 1; pts.append((x, y))
        elif cmd == "h": x += num(); i += 1; pts.append((x, y))
        elif cmd == "C":
            x1, y1, x2, y2, x3, y3 = (float(t) for t in toks[i:i + 6]); i += 6
            for s in range(1, steps + 1):
                t = s / steps; u = 1 - t
                pts.append((u**3 * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3,
                            u**3 * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3))
            x, y = x3, y3
        elif cmd == "Q":
            x1, y1, x2, y2 = (float(t) for t in toks[i:i + 4]); i += 4
            for s in range(1, steps + 1):
                t = s / steps; u = 1 - t
                pts.append((u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2))
            x, y = x2, y2
        else:
            raise ValueError(f"Unsupported path command {cmd} in {d}")
    return pts


def main():
    img = Image.new("RGB", (W * SS, H * SS), SUN)
    g = ImageDraw.Draw(img)

    # Skyline: the 1440x120 drawing at 1.5x, centred like the banner's "slice" crop
    k, base_y = 1.5 * SS, H * SS - 120 * 1.5 * SS
    off_x = W * SS / 2 - 720 * k
    tx = lambda p: (off_x + p[0] * k, base_y + p[1] * k)
    r = 54 * k
    cx, cy = tx((896, 96))
    g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=SUN2)
    for d in skyline_paths():
        g.polygon([tx(p) for p in path_points(d)], fill=MAROON)
    g.rectangle((0, base_y + 92 * k, W * SS, H * SS), fill=MAROON)

    # Words, set like the banner: serif name, sans lines under it
    serif = ImageFont.truetype(str(FONTS / "young-serif-latin-400-normal.woff2"), 104 * SS)
    sans6 = ImageFont.truetype(str(FONTS / "figtree-latin-600-normal.woff2"), 38 * SS)
    sans5 = ImageFont.truetype(str(FONTS / "figtree-latin-500-normal.woff2"), 32 * SS)
    left = 88 * SS
    g.text((left, 96 * SS), NAME, font=serif, fill=MAROON2)
    g.text((left, 236 * SS), LINE1, font=sans6, fill=HEAD)
    g.text((left, 290 * SS), LINE2, font=sans5, fill=HEAD)

    img.resize((W, H), Image.LANCZOS).save(OUT, optimize=True)
    print(f"Wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
