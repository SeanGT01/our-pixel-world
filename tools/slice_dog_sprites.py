"""
slice_dog_sprites.py - Cleanly chroma-key the magenta (#FF00FF) background from
                       chope_sheet_raw.jpg and panda_sheet_raw.jpg (4x4 sheets)
                       and slice into baseline-aligned transparent PNG strips:
                         - <dog>_sit.png     (4 frames: idle, tail wag, blink, tongue out)
                         - <dog>_walk.png    (4 frames: walk cycle)
                         - <dog>_lick.png    (2 frames: licking paw)
                         - <dog>_scratch.png (2 frames: scratching body/ear)
                         - <dog>_bark.png    (2 frames: playful barking)
                         - <dog>_nap.png     (2 frames: curled-up sleeping)

Run from project root:
    python tools/slice_dog_sprites.py
"""

from pathlib import Path
from PIL import Image

FRAME_W = 112
FRAME_H = 100


def is_magenta_bg(r: int, g: int, b: int) -> bool:
    if r >= 150 and b >= 145 and g <= 115:
        if (r - g) >= 65 and (b - g) >= 65:
            return True
    if r >= 195 and b >= 180 and g <= 155:
        if (r - g) >= 55 and (b - g) >= 48 and abs(r - b) <= 75:
            return True
    return False


def is_magenta_fringe(r: int, g: int, b: int) -> bool:
    # Careful not to touch cute pink tongues (pink tongue has R >> B, e.g. R=240, G=120, B=135)
    # Magenta JPEG bleed has B close to R and much higher than G
    if b >= g + 24 and r >= g + 24:
        if (r + b) // 2 - g >= 34 and b >= r * 0.72:
            return True
    return False


def remove_magenta_bg(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    bg = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if is_magenta_bg(r, g, b):
                bg[y][x] = True

    for _ in range(2):
        to_clear = []
        for y in range(h):
            for x in range(w):
                if bg[y][x]:
                    continue
                r, g, b, _ = px[x, y]
                if not is_magenta_fringe(r, g, b):
                    continue
                touches_bg = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg[ny][nx]:
                        touches_bg = True
                        break
                if touches_bg:
                    lum = (r + g + b) / 3.0
                    if lum > 75 or (r > 100 and b > 95 and g < 62):
                        to_clear.append((x, y))
                    else:
                        ng = g
                        nr = min(r, ng + 14)
                        nb = min(b, ng + 14)
                        px[x, y] = (nr, ng, nb, 255)
        for x, y in to_clear:
            bg[y][x] = True

    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                px[x, y] = (0, 0, 0, 0)

    # Clear isolated 1px JPEG specks
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if px[x, y][3] > 0:
                neighbors = sum(
                    1
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                    if px[nx, ny][3] > 0
                )
                if neighbors == 0:
                    px[x, y] = (0, 0, 0, 0)

    return rgba


def make_strip(cells, uniform_scale: float) -> Image.Image:
    strip = Image.new("RGBA", (FRAME_W * len(cells), FRAME_H), (0, 0, 0, 0))
    for i, sp in enumerate(cells):
        bbox = sp.getbbox()
        if not bbox:
            continue
        cropped = sp.crop(bbox)
        nw = max(1, int(round(cropped.width * uniform_scale)))
        nh = max(1, int(round(cropped.height * uniform_scale)))
        if nw > FRAME_W - 2:
            adj = (FRAME_W - 2) / nw
            nw = FRAME_W - 2
            nh = max(1, int(round(nh * adj)))
        if nh > FRAME_H - 2:
            adj = (FRAME_H - 2) / nh
            nh = FRAME_H - 2
            nw = max(1, int(round(nw * adj)))
        resized = cropped.resize((nw, nh), Image.Resampling.NEAREST)
        frame = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
        ox = (FRAME_W - nw) // 2
        oy = FRAME_H - nh  # Paws cleanly touching bottom ground baseline
        frame.paste(resized, (ox, oy), resized)
        strip.paste(frame, (i * FRAME_W, 0), frame)
    return strip


def slice_dog(prefix: str, src_path: Path, out_dir: Path) -> None:
    im = Image.open(src_path).convert("RGB")
    cell_w = im.width / 4.0
    cell_h = im.height / 4.0

    grid = []
    max_w = 1
    max_h = 1
    for r in range(4):
        row_cells = []
        for c in range(4):
            x0 = int(round(c * cell_w))
            y0 = int(round(r * cell_h))
            x1 = int(round((c + 1) * cell_w))
            y1 = int(round((r + 1) * cell_h))
            cleaned = remove_magenta_bg(im.crop((x0, y0, x1, y1)))
            bb = cleaned.getbbox()
            if bb:
                max_w = max(max_w, bb[2] - bb[0])
                max_h = max(max_h, bb[3] - bb[1])
            row_cells.append(cleaned)
        grid.append(row_cells)

    # Single uniform scale across all 16 frames so dog proportions stay rock-steady across every action
    uniform_scale = min((FRAME_W - 6) / max_w, (FRAME_H - 6) / max_h)

    strips = {
        f"{prefix}_sit.png": make_strip(grid[0], uniform_scale),
        f"{prefix}_walk.png": make_strip(grid[1], uniform_scale),
        f"{prefix}_lick.png": make_strip([grid[2][0], grid[2][1]], uniform_scale),
        f"{prefix}_scratch.png": make_strip([grid[2][2], grid[2][3]], uniform_scale),
        f"{prefix}_bark.png": make_strip([grid[3][0], grid[3][1]], uniform_scale),
        f"{prefix}_nap.png": make_strip([grid[3][2], grid[3][3]], uniform_scale),
    }

    for name, img in strips.items():
        img.save(out_dir / name, "PNG", optimize=True)
        print(f"Saved {name}: {img.size}")


def main():
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "assets" / "sprites"
    slice_dog("chope", out_dir / "chope_sheet_raw.jpg", out_dir)
    slice_dog("panda", out_dir / "panda_sheet_raw.jpg", out_dir)


if __name__ == "__main__":
    main()
