"""
slice_quote_jar.py - Convert the 2x2 mason_jar_spritesheet into a jar-aligned
                     4-frame transparent horizontal strip (assets/sprites/quote_jar.png).

Run from project root:
    python tools/slice_quote_jar.py
"""

from collections import deque
from pathlib import Path
from PIL import Image


FRAME_W = 180
FRAME_H = 180
BG_THRESH = 14


def remove_black_bg_soft(img: Image.Image) -> Image.Image:
    """
    Flood-fill pure black background to transparent while softly fading any
    faint dark glow pixels bordering transparency so golden magic glow stays smooth.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    bg = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if max(px[x, y][:3]) <= BG_THRESH and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if max(px[x, y][:3]) <= BG_THRESH and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx]:
                if max(px[nx, ny][:3]) <= BG_THRESH:
                    bg[ny][nx] = True
                    q.append((nx, ny))

    # Softly fade low-luminance glow pixels in the upper halo region so they blend smoothly
    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                px[x, y] = (0, 0, 0, 0)
            else:
                r, g, b, _ = px[x, y]
                m = max(r, g, b)
                if m < 44 and y < int(h * 0.52):
                    # Convert subtle dark-gold glow on black into translucent gold alpha
                    alpha = int(((m - BG_THRESH) / (44 - BG_THRESH)) * 220)
                    alpha = max(0, min(255, alpha))
                    px[x, y] = (min(255, int(r * 2.2)), min(255, int(g * 2.2)), min(255, int(b * 2.0)), alpha)
    return rgba


def main():
    root = Path(__file__).resolve().parent.parent
    src_path = root / "assets" / "sprites" / "quote_jar_raw.jpg"
    out_path = root / "assets" / "sprites" / "quote_jar.png"

    im = Image.open(src_path).convert("RGB")
    hw, hh = im.width // 2, im.height // 2

    quads = [
        im.crop((0, 0, hw, hh)),       # Frame 0: closed idle
        im.crop((hw, 0, im.width, hh)),  # Frame 1: cork popping
        im.crop((0, hh, hw, im.height)),  # Frame 2: paper rising
        im.crop((hw, hh, im.width, im.height)),  # Frame 3: scroll unfolding
    ]

    # Clean each quadrant and align all 4 frames by the jar's bottom edge so the jar stays rock-steady!
    cleaned = [remove_black_bg_soft(q) for q in quads]

    # Use a fixed crop region centered on the jar so frames 0..3 stay 100% locked in position
    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))
    for i, cell in enumerate(cleaned):
        # Measure opaque jar bottom (lower half where jar sits)
        apx = cell.getchannel("A").load()
        cw, ch = cell.size
        bottom_y = ch - 1
        for y in range(ch - 1, ch // 2, -1):
            if any(apx[x, y] > 180 for x in range(cw)):
                bottom_y = y
                break
        # Find jar horizontal center from lower 35% (pure jar body, unaffected by floating cork!)
        xs = [x for y in range(int(ch * 0.62), bottom_y + 1) for x in range(cw) if apx[x, y] > 180]
        jar_cx = (min(xs) + max(xs)) // 2 if xs else cw // 2

        # Crop a consistent 420x420 window anchored to jar_cx and bottom_y so jar never shifts!
        win = 420
        sx0 = jar_cx - win // 2 + 24  # Slight extra space on right for floating cork in frames 2 & 3
        sy0 = bottom_y - win + 14
        aligned = Image.new("RGBA", (win, win), (0, 0, 0, 0))
        aligned.paste(cell, (-sx0, -sy0), cell)

        resized = aligned.resize((FRAME_W, FRAME_H), Image.Resampling.NEAREST)
        strip.paste(resized, (i * FRAME_W, 0), resized)

    strip.save(out_path, "PNG", optimize=True)
    print(f"Saved {out_path}: {strip.size}")


if __name__ == "__main__":
    main()
