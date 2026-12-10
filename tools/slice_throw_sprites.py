"""
slice_throw_sprites.py - Cleanly remove the pure-black (#000000) background from
                         the user-provided 1x8 Gemini throwing sprite sheets via
                         tight exterior flood-fill + exact character span detection
                         (zero hair/arm clipping, zero floating green ball artifact!)
                         and align all 8 frames into crisp 1152x264 (8x 144x264)
                         transparent horizontal strips at exact native heights:
                           - assets/sprites/boy_throw.png  (8x 144x264, h=248)
                           - assets/sprites/girl_throw.png (8x 144x264, h=228)

Run from project root:
    python tools/slice_throw_sprites.py
"""

from collections import deque
from pathlib import Path
from PIL import Image

FRAME_W = 144
FRAME_H = 264
NUM_FRAMES = 8

BOY_TARGET_H = 248   # Exact standing height matching boy_idle.png & boy_walk.png
GIRL_TARGET_H = 228  # Exact standing height matching girl_idle.png & girl_walk.png


def flood_remove_black_bg(img_rgb: Image.Image) -> Image.Image:
    """Remove only exterior connected pure-black background pixels across the full sheet."""
    rgba = img_rgb.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def is_pure_bg(r: int, g: int, b: int) -> bool:
        return max(r, g, b) <= 15 and (r + g + b) <= 36

    bg = [[False] * w for _ in range(h)]
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_pure_bg(r, g, b) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_pure_bg(r, g, b) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if is_pure_bg(r, g, b):
                    bg[ny][nx] = True
                    q.append((nx, ny))

    # Gentle 1px JPEG ringing cleanup ONLY on pixels directly touching removed background
    to_clear = []
    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                continue
            r, g, b, _ = px[x, y]
            if max(r, g, b) <= 19 and (r + g + b) <= 44:
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg[ny][nx]:
                        to_clear.append((x, y))
                        break
    for x, y in to_clear:
        bg[y][x] = True

    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                px[x, y] = (0, 0, 0, 0)

    # Remove the tiny floating flying tennis ball + green trail between Frame 4 and Frame 5
    # (our live game physics launches the real tennis ball right on Frame 4!)
    for y in range(230, 305):
        for x in range(638, 678):
            r, g, b, a = px[x, y]
            if a > 0 and g >= 75 and g > b + 20:
                px[x, y] = (0, 0, 0, 0)

    # Remove any small disconnected islands (< 500px) so no floating trail/specks remain
    visited = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 0 and not visited[y][x]:
                comp = []
                cq = deque([(x, y)])
                visited[y][x] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and px[nx, ny][3] > 0:
                            visited[ny][nx] = True
                            cq.append((nx, ny))
                if len(comp) < 500:
                    for cx, cy in comp:
                        px[cx, cy] = (0, 0, 0, 0)

    return rgba


def find_character_spans(rgba: Image.Image, expected: int = 8) -> list[tuple[int, int]]:
    """Find the exact horizontal spans of all 8 characters using actual empty columns."""
    w, h = rgba.size
    apx = rgba.getchannel("A").load()
    cols = [sum(1 for y in range(h) if apx[x, y] > 180) for x in range(w)]

    spans = []
    in_s = False
    start = 0
    for x, c in enumerate(cols):
        if c > 0 and not in_s:
            in_s = True
            start = x
        elif c == 0 and in_s:
            in_s = False
            if x - start >= 30:
                spans.append((start, x))
    if in_s and w - start >= 30:
        spans.append((start, w))

    if len(spans) != expected:
        raise RuntimeError(f"Expected {expected} character spans, found {len(spans)}: {spans}")
    return spans


def slice_throw_sheet(src_path: Path, out_path: Path, target_h: int) -> None:
    im = Image.open(src_path).convert("RGB")
    cleaned = flood_remove_black_bg(im)
    spans = find_character_spans(cleaned, NUM_FRAMES)

    cells = []
    heights = []
    max_w = 1
    for x0, x1 in spans:
        sub = cleaned.crop((x0, 0, x1, cleaned.height))
        bb = sub.getbbox()
        if not bb:
            raise RuntimeError(f"Empty frame in span {(x0, x1)}")
        crop = sub.crop(bb)
        heights.append(crop.height)
        max_w = max(max_w, crop.width)

        # Anchor horizontally by head center (top 38% of character) for zero head wobble
        apx = crop.getchannel("A").load()
        head_bot = max(1, int(crop.height * 0.38))
        xs = [x for y in range(0, head_bot) for x in range(crop.width) if apx[x, y] > 180]
        head_cx = (min(xs) + max(xs)) / 2.0 if xs else crop.width / 2.0
        cells.append((crop, head_cx))

    ref_h = max(heights)
    scale = min(target_h / ref_h, (FRAME_W - 4) / max_w)
    strip = Image.new("RGBA", (FRAME_W * NUM_FRAMES, FRAME_H), (0, 0, 0, 0))

    print(f"{src_path.name}: spans={spans}")
    print(f"  ref_h={ref_h}, max_w={max_w}, scale={scale:.4f}")
    for i, (crop, head_cx) in enumerate(cells):
        nw = max(1, int(round(crop.width * scale)))
        nh = max(1, int(round(crop.height * scale)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)

        rel_cx = head_cx * scale
        paste_x = int(round(FRAME_W / 2 - rel_cx))
        paste_y = FRAME_H - nh
        paste_x = max(0, min(FRAME_W - nw, paste_x))
        paste_y = max(0, min(FRAME_H - nh, paste_y))

        strip.paste(resized, (i * FRAME_W + paste_x, paste_y), resized)
        print(f"  Frame {i}: src={crop.width}x{crop.height} -> {nw}x{nh} at ({paste_x}, {paste_y})")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out_path)
    print(f"Saved {out_path} ({strip.width}x{strip.height}, mode={strip.mode})")


if __name__ == "__main__":
    sprites_dir = Path(__file__).resolve().parent.parent / "assets" / "sprites"
    slice_throw_sheet(sprites_dir / "boy_throw_raw.jpg", sprites_dir / "boy_throw.png", BOY_TARGET_H)
    slice_throw_sheet(sprites_dir / "girl_throw_raw.jpg", sprites_dir / "girl_throw.png", GIRL_TARGET_H)
