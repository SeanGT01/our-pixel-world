"""
slice_boy_walk.py - Extract a clean, artifact-free solo walking cycle from
                    assets/sprites/boy_walk_raw.png and scale it to match
                    assets/sprites/boy_idle.png (64x132 frames, character ~125px tall).

Run from project root:
    python tools/slice_boy_walk.py
"""

from collections import deque
from pathlib import Path
from PIL import Image


FRAME_W = 64
FRAME_H = 132
TARGET_CHAR_H = 125  # Matches boy_idle.png exact character height for zero size jump


def keep_largest_component(img: Image.Image) -> Image.Image:
    """Remove any tiny disconnected floating artifact specks while preserving the character."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    visited = [[False] * w for _ in range(h)]
    components = []

    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 16 and not visited[y][x]:
                comp = []
                q = deque([(x, y)])
                visited[y][x] = True
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and px[nx, ny][3] > 16:
                            visited[ny][nx] = True
                            q.append((nx, ny))
                components.append(comp)

    if not components:
        return rgba

    main_comp = max(components, key=len)
    keep_mask = [[False] * w for _ in range(h)]
    for cx, cy in main_comp:
        keep_mask[cy][cx] = True

    for y in range(h):
        for x in range(w):
            if not keep_mask[y][x]:
                px[x, y] = (0, 0, 0, 0)
    return rgba


def main():
    root = Path(__file__).resolve().parent.parent
    src_path = root / "assets" / "sprites" / "boy_walk_raw.png"
    out_path = root / "assets" / "sprites" / "boy_walk.png"

    im = Image.open(src_path).convert("RGBA")
    cell_w = im.width / 5.0
    cell_h = im.height / 5.0

    # Clean, artifact-free 8-frame full left/right walk cycle from the 5x5 sheet:
    # (row, col) pairs covering wide stride -> plant -> pass -> opposite stride -> pass -> return
    selected_cells = [
        (0, 2),  # Right leg forward wide stride
        (0, 3),  # Right leg contact / transition
        (0, 4),  # Passing
        (1, 0),  # Mid-pass
        (1, 1),  # Left leg forward stride
        (1, 3),  # Passing back
        (1, 4),  # Lifting right foot
        (2, 0),  # Stepping into right stride
    ]

    strip = Image.new("RGBA", (FRAME_W * len(selected_cells), FRAME_H), (0, 0, 0, 0))

    for idx, (r, c) in enumerate(selected_cells):
        x0 = int(round(c * cell_w))
        y0 = int(round(r * cell_h))
        x1 = int(round((c + 1) * cell_w))
        y1 = int(round((r + 1) * cell_h))

        cell = keep_largest_component(im.crop((x0, y0, x1, y1)))
        bbox = cell.getbbox()
        if not bbox:
            continue
        cropped = cell.crop(bbox)

        # Scale proportionally to exact target character height (125px) with crisp pixel resampling
        scale = TARGET_CHAR_H / cropped.height
        new_w = max(1, int(round(cropped.width * scale)))
        new_h = TARGET_CHAR_H
        resized = cropped.resize((new_w, new_h), Image.Resampling.NEAREST)

        # Bottom-center inside 64x132 cell (feet cleanly aligned at y=132)
        frame = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
        ox = (FRAME_W - new_w) // 2
        oy = FRAME_H - new_h
        frame.paste(resized, (ox, oy), resized)
        strip.paste(frame, (idx * FRAME_W, 0), frame)

    strip.save(out_path, "PNG", optimize=True)
    print(f"Saved {out_path} ({strip.size}, {len(selected_cells)} frames)")


if __name__ == "__main__":
    main()
