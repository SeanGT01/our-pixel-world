"""
slice_cat_sprites.py - Remove black background cleanly from cat_sheet_raw.jpg
                       and slice into baseline-aligned transparent PNG strips:
                       cat_sit.png, cat_walk.png, cat_lick.png, cat_stretch.png, cat_nap.png.

Run from project root:
    python tools/slice_cat_sprites.py
"""

from collections import deque
from pathlib import Path
from PIL import Image


BG_FLOOD_THRESHOLD = 18
FRINGE_THRESHOLD = 26
INNER_POCKET_THRESHOLD = 10

FRAME_W = 80
FRAME_H = 72
SCALE_TO_PX = 64  # Normalized cell scale so sit/walk/lick/nap all share consistent size


def is_near_black(rgb, threshold):
    return max(rgb[0], rgb[1], rgb[2]) <= threshold


def remove_black_bg(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    bg = [[False] * w for _ in range(h)]
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            if is_near_black(px[x, y], BG_FLOOD_THRESHOLD) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_near_black(px[x, y], BG_FLOOD_THRESHOLD) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx]:
                if is_near_black(px[nx, ny], BG_FLOOD_THRESHOLD):
                    bg[ny][nx] = True
                    q.append((nx, ny))

    # Enclosed pure-black gaps (e.g. between cat legs while walking)
    visited = [[bg[y][x] for x in range(w)] for y in range(h)]
    for y in range(h):
        for x in range(w):
            if not visited[y][x] and is_near_black(px[x, y], INNER_POCKET_THRESHOLD):
                comp = []
                cq = deque([(x, y)])
                visited[y][x] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                            if is_near_black(px[nx, ny], INNER_POCKET_THRESHOLD):
                                visited[ny][nx] = True
                                cq.append((nx, ny))
                # Only remove genuine enclosed background gaps (not tiny eye pupils)
                if len(comp) >= 40:
                    for cx, cy in comp:
                        bg[cy][cx] = True

    # Peel 1px JPEG dark fringe adjacent to transparency
    fringe = []
    for y in range(h):
        for x in range(w):
            if not bg[y][x] and is_near_black(px[x, y], FRINGE_THRESHOLD):
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg[ny][nx]:
                        fringe.append((x, y))
                        break
    for x, y in fringe:
        bg[y][x] = True

    for y in range(h):
        for x in range(w):
            if bg[y][x]:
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
        resized = cropped.resize((nw, nh), Image.Resampling.NEAREST)
        frame = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
        ox = (FRAME_W - nw) // 2
        oy = FRAME_H - nh  # Paws aligned cleanly on bottom ground line
        frame.paste(resized, (ox, oy), resized)
        strip.paste(frame, (i * FRAME_W, 0), frame)
    return strip


def main():
    root = Path(__file__).resolve().parent.parent
    src_path = root / "assets" / "sprites" / "cat_sheet_raw.jpg"
    out_dir = root / "assets" / "sprites"

    im = Image.open(src_path).convert("RGB")
    cell_w = im.width / 4.0
    cell_h = im.height / 4.0

    # Extract all 4x4 cleaned cells
    grid = []
    max_dim = 1
    for r in range(4):
        row_cells = []
        for c in range(4):
            x0 = int(round(c * cell_w))
            y0 = int(round(r * cell_h))
            x1 = int(round((c + 1) * cell_w))
            y1 = int(round((r + 1) * cell_h))
            cleaned = remove_black_bg(im.crop((x0, y0, x1, y1)))
            bb = cleaned.getbbox()
            if bb:
                max_dim = max(max_dim, bb[2] - bb[0], bb[3] - bb[1])
            row_cells.append(cleaned)
        grid.append(row_cells)

    # Use ONE uniform scale factor across all 16 frames so the cat never changes size
    # between sitting, walking, licking, stretching, and napping!
    uniform_scale = min((FRAME_W - 4) / max_dim, (FRAME_H - 4) / max_dim)

    strips = {
        "cat_sit.png": make_strip(grid[0], uniform_scale),
        "cat_walk.png": make_strip(grid[1], uniform_scale),
        "cat_lick.png": make_strip(grid[2], uniform_scale),
        "cat_stretch.png": make_strip([grid[3][0], grid[3][1]], uniform_scale),
        "cat_nap.png": make_strip([grid[3][2], grid[3][3]], uniform_scale),
    }

    for name, img in strips.items():
        img.save(out_dir / name, "PNG", optimize=True)
        print(f"Saved {name}: {img.size}")


if __name__ == "__main__":
    main()
