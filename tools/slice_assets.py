"""
slice_assets.py - Split assets/characters.jpg into crisp transparent PNGs
                  (assets/boy.png and assets/girl.png).

Run from the project root:
    python tools/slice_assets.py

Requires Pillow:
    pip install pillow

This script is ONLY an optional local helper for preparing the sprite assets.
The finished website is 100% static HTML/CSS/JS and never requires Python.
"""

from collections import deque
from pathlib import Path
from PIL import Image


# Threshold for exterior black background flood-fill (JPEG background is ~0-5)
BG_FLOOD_THRESHOLD = 18
# Threshold for stripping 1-pixel JPEG dark anti-alias fringe bordering transparency
FRINGE_THRESHOLD = 26
# Threshold for enclosed pure-black background pockets (e.g. gap between legs/arms)
INNER_POCKET_THRESHOLD = 10


def is_near_black(rgb, threshold):
    return max(rgb[0], rgb[1], rgb[2]) <= threshold


def remove_black_background(img: Image.Image) -> Image.Image:
    """
    Remove the black background cleanly while preserving dark interior pixels
    (such as black hair, glasses, shirt, and cargo pants).
    Uses edge flood-fill + enclosed pure-black pocket check + 1px JPEG defringe.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # 1. Flood-fill from all four outer borders
    bg_mask = [[False] * w for _ in range(h)]
    queue = deque()

    for x in range(w):
        for y in (0, h - 1):
            if is_near_black(px[x, y], BG_FLOOD_THRESHOLD) and not bg_mask[y][x]:
                bg_mask[y][x] = True
                queue.append((x, y))

    for y in range(h):
        for x in (0, w - 1):
            if is_near_black(px[x, y], BG_FLOOD_THRESHOLD) and not bg_mask[y][x]:
                bg_mask[y][x] = True
                queue.append((x, y))

    while queue:
        cx, cy = queue.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg_mask[ny][nx]:
                if is_near_black(px[nx, ny], BG_FLOOD_THRESHOLD):
                    bg_mask[ny][nx] = True
                    queue.append((nx, ny))

    # 2. Detect enclosed pure-black background pockets (like gaps between legs/arms)
    # Only remove enclosed pockets that are genuinely pure black (<= 10) and >= 24px
    visited = [[bg_mask[y][x] for x in range(w)] for y in range(h)]
    for y in range(h):
        for x in range(w):
            if not visited[y][x] and is_near_black(px[x, y], INNER_POCKET_THRESHOLD):
                comp = []
                q = deque([(x, y)])
                visited[y][x] = True
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                            if is_near_black(px[nx, ny], INNER_POCKET_THRESHOLD):
                                visited[ny][nx] = True
                                q.append((nx, ny))
                # Pure black regions of at least 24 pixels are background gaps
                # (character dark clothes/hair are dark brown/charcoal >= 18-50)
                if len(comp) >= 24:
                    for cx, cy in comp:
                        bg_mask[cy][cx] = True

    # 3. Peel 1px JPEG compression halo adjacent to background
    fringe = []
    for y in range(h):
        for x in range(w):
            if not bg_mask[y][x] and is_near_black(px[x, y], FRINGE_THRESHOLD):
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg_mask[ny][nx]:
                        fringe.append((x, y))
                        break
    for x, y in fringe:
        bg_mask[y][x] = True

    # 4. Apply transparency mask
    for y in range(h):
        for x in range(w):
            if bg_mask[y][x]:
                px[x, y] = (0, 0, 0, 0)

    return rgba


def find_split_x(img: Image.Image) -> int:
    """Find the cleanest vertical black valley separating the left and right characters."""
    w, h = img.size
    px = img.load()
    start_x = int(w * 0.35)
    end_x = int(w * 0.65)

    dark_cols = []
    for x in range(start_x, end_x):
        col_max = max(max(px[x, y]) for y in range(h))
        if col_max <= BG_FLOOD_THRESHOLD:
            dark_cols.append(x)

    if dark_cols:
        return dark_cols[len(dark_cols) // 2]
    return w // 2


def crop_and_pad(rgba: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """
    Tightly crop a character and place them bottom-centered inside a uniform
    canvas (target_w x target_h) so feet align cleanly on the ground.
    """
    bbox = rgba.getbbox()
    if not bbox:
        raise ValueError("No opaque pixels found in character crop.")
    cropped = rgba.crop(bbox)
    cw, ch = cropped.size

    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    offset_x = (target_w - cw) // 2
    offset_y = target_h - ch  # Feet touch bottom edge cleanly
    canvas.paste(cropped, (offset_x, offset_y))
    return canvas


def main():
    root = Path(__file__).resolve().parent.parent
    src_path = root / "assets" / "characters.jpg"
    boy_out = root / "assets" / "boy.png"
    girl_out = root / "assets" / "girl.png"

    if not src_path.exists():
        raise FileNotFoundError(f"Source image not found: {src_path}")

    src = Image.open(src_path).convert("RGB")
    w, h = src.size
    split_x = find_split_x(src)
    print(f"Loaded {src_path.name} ({w}x{h}), splitting at x={split_x}")

    boy_raw = src.crop((0, 0, split_x, h))
    girl_raw = src.crop((split_x, 0, w, h))

    boy_rgba = remove_black_background(boy_raw)
    girl_rgba = remove_black_background(girl_raw)

    # Measure tight bounding boxes so both sprites share a clean, consistent frame size
    boy_box = boy_rgba.getbbox()
    girl_box = girl_rgba.getbbox()
    max_w = max(boy_box[2] - boy_box[0], girl_box[2] - girl_box[0]) + 16
    max_h = max(boy_box[3] - boy_box[1], girl_box[3] - girl_box[1]) + 12

    # Round up to clean even dimensions
    target_w = ((max_w + 7) // 8) * 8
    target_h = ((max_h + 7) // 8) * 8

    boy_final = crop_and_pad(boy_rgba, target_w, target_h)
    girl_final = crop_and_pad(girl_rgba, target_w, target_h)

    boy_final.save(boy_out, "PNG", optimize=True)
    girl_final.save(girl_out, "PNG", optimize=True)

    print(f"Saved {boy_out} ({boy_final.size})")
    print(f"Saved {girl_out} ({girl_final.size})")


if __name__ == "__main__":
    main()
