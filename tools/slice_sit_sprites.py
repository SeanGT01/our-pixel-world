"""
slice_sit_sprites.py - Cleanly remove the black background from
                       assets/sprites/couple_sit_raw.jpg (2x4 sheet)
                       and save baseline-aligned transparent strips:
                       assets/sprites/boy_sit.png and assets/sprites/girl_sit.png.

Run from project root:
    python tools/slice_sit_sprites.py
"""

from collections import deque
from pathlib import Path
from PIL import Image


BG_FLOOD_THRESHOLD = 18
FRINGE_THRESHOLD = 26
INNER_POCKET_THRESHOLD = 10

FRAME_W = 64
FRAME_H = 132
BOY_SIT_H = 116   # Seated height matching 125px standing Sean naturally
GIRL_SIT_H = 108  # Seated height matching 114px standing Iza naturally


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

    # Remove enclosed pure-black gaps (e.g. gap between arms/torso or legs)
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
                if len(comp) >= 28:
                    for cx, cy in comp:
                        bg[cy][cx] = True

    # Strip 1px dark JPEG compression halo adjacent to transparency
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


def slice_row(im: Image.Image, row_idx: int, target_h: int) -> Image.Image:
    cell_w = im.width / 4.0
    cell_h = im.height / 2.0
    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    y0 = int(round(row_idx * cell_h))
    y1 = int(round((row_idx + 1) * cell_h))

    # Measure max height across the 4 frames so transition vs seated frames share uniform scale
    cleaned_cells = []
    ref_h = 1
    for c in range(4):
        x0 = int(round(c * cell_w))
        x1 = int(round((c + 1) * cell_w))
        cleaned = remove_black_bg(im.crop((x0, y0, x1, y1)))
        bb = cleaned.getbbox()
        if bb:
            ref_h = max(ref_h, bb[3] - bb[1])
        cleaned_cells.append(cleaned)

    scale = target_h / ref_h
    for c, sp in enumerate(cleaned_cells):
        bb = sp.getbbox()
        if not bb:
            continue
        cropped = sp.crop(bb)
        nw = max(1, int(round(cropped.width * scale)))
        nh = max(1, int(round(cropped.height * scale)))
        resized = cropped.resize((nw, nh), Image.Resampling.NEAREST)
        frame = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
        ox = (FRAME_W - nw) // 2
        oy = FRAME_H - nh
        frame.paste(resized, (ox, oy), resized)
        strip.paste(frame, (c * FRAME_W, 0), frame)
    return strip


def main():
    root = Path(__file__).resolve().parent.parent
    src_path = root / "assets" / "sprites" / "couple_sit_raw.jpg"
    out_dir = root / "assets" / "sprites"

    im = Image.open(src_path).convert("RGB")
    boy_strip = slice_row(im, 0, BOY_SIT_H)
    girl_strip = slice_row(im, 1, GIRL_SIT_H)

    # Mirror Sean's tilted head (frame 3, above neck y=65) so he leans RIGHT toward Iza
    # while keeping his crossbody shirt strap facing the exact same direction!
    f3 = boy_strip.crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H))
    head = f3.crop((0, 0, FRAME_W, 66)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    body = f3.crop((0, 66, FRAME_W, FRAME_H))
    fixed_f3 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    fixed_f3.paste(body, (0, 66), body)
    fixed_f3.paste(head, (2, 0), head)
    boy_strip.paste(fixed_f3, (3 * FRAME_W, 0))

    boy_strip.save(out_dir / "boy_sit.png", "PNG", optimize=True)
    girl_strip.save(out_dir / "girl_sit.png", "PNG", optimize=True)
    print(f"Saved boy_sit.png: {boy_strip.size}")
    print(f"Saved girl_sit.png: {girl_strip.size}")


if __name__ == "__main__":
    main()
