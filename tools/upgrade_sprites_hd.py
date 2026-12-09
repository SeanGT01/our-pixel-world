"""
upgrade_sprites_hd.py - Rebuild all character & couple sprite strips at crisp 2x HD
                        resolution (128x264 individual, 208x264 couple) so every
                        animation matches the crispness of the sitting sprites while
                        keeping 100% of the exact existing character designs!

Run from project root:
    python tools/upgrade_sprites_hd.py
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter


# 2x HD frame sizes (exact 2x multiple of previous 64x132 and 104x132 -> same aspect ratio)
SINGLE_W = 128
COUPLE_W = 208
FRAME_H = 264

BOY_STAND_H = 248
GIRL_STAND_H = 228
BOY_SIT_H = 232
GIRL_SIT_H = 216

BG_FLOOD_THRESHOLD = 18
FRINGE_THRESHOLD = 26
INNER_POCKET_THRESHOLD = 10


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


def keep_largest_component(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    visited = [[False] * w for _ in range(h)]
    components = []

    for y in range(h):
        for x in range(w):
            if px[x, y][3] > 20 and not visited[y][x]:
                comp = []
                q = deque([(x, y)])
                visited[y][x] = True
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and px[nx, ny][3] > 20:
                            visited[ny][nx] = True
                            q.append((nx, ny))
                components.append(comp)

    if not components:
        return rgba
    main_comp = max(components, key=len)
    keep = [[False] * w for _ in range(h)]
    for cx, cy in main_comp:
        keep[cy][cx] = True
    for y in range(h):
        for x in range(w):
            if not keep[y][x]:
                px[x, y] = (0, 0, 0, 0)
    return rgba


def crisp_alpha_and_enhance(rgba: Image.Image, sharpen_amt: float = 1.25, contrast_amt: float = 1.06) -> Image.Image:
    """
    Harden muddy semi-transparent pixel edges into crisp pixel-art outlines
    and apply gentle RGB sharpening + contrast matching the sitting sprites.
    """
    r, g, b, a = rgba.split()
    rgb = Image.merge("RGB", (r, g, b))
    if sharpen_amt > 1.0:
        rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.0, percent=int((sharpen_amt - 1.0) * 180), threshold=3))
    if contrast_amt != 1.0:
        rgb = ImageEnhance.Contrast(rgb).enhance(contrast_amt)
    r2, g2, b2 = rgb.split()

    # Crisp alpha threshold: eliminate blurry semi-transparent gray edge fuzz
    a_crisp = a.point(lambda v: 255 if v >= 120 else 0)
    return Image.merge("RGBA", (r2, g2, b2, a_crisp))


def place_bottom_center(sprite: Image.Image, frame_w: int, frame_h: int, dy: int = 0) -> Image.Image:
    frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    sw, sh = sprite.size
    ox = (frame_w - sw) // 2
    oy = frame_h - sh + dy
    frame.paste(sprite, (ox, oy), sprite)
    return frame


def build_hd_idle_from_master(master_path: Path, target_h: int) -> Image.Image:
    """
    Build an ultra-crisp 4-frame HD breathing idle strip directly from the
    280x640 master sprite (assets/boy.png or assets/girl.png).
    """
    im = Image.open(master_path).convert("RGBA")
    bb = im.getbbox()
    cropped = im.crop(bb)

    scale = target_h / cropped.height
    base_w = max(1, int(round(cropped.width * scale)))
    base = cropped.resize((base_w, target_h), Image.Resampling.LANCZOS)
    base = crisp_alpha_and_enhance(base, sharpen_amt=1.18, contrast_amt=1.04)

    # 4 gentle breathing frames (upper body subtly rises 2px on inhale, returns smoothly)
    split_y = int(target_h * 0.56)
    offsets = [0, -2, -3, -1]
    strip = Image.new("RGBA", (SINGLE_W * 4, FRAME_H), (0, 0, 0, 0))

    for i, rise in enumerate(offsets):
        frame_sp = Image.new("RGBA", (base_w, target_h + 4), (0, 0, 0, 0))
        # Legs stay firmly planted on the ground
        legs = base.crop((0, split_y, base_w, target_h))
        upper = base.crop((0, 0, base_w, split_y + 4))
        frame_sp.paste(legs, (0, split_y + 4), legs)
        frame_sp.paste(upper, (0, 4 + rise), upper)
        cell = place_bottom_center(frame_sp, SINGLE_W, FRAME_H)
        strip.paste(cell, (i * SINGLE_W, 0), cell)
    return strip


def build_hd_walk(raw_path: Path, selected_cells, target_h: int) -> Image.Image:
    im = Image.open(raw_path).convert("RGBA")
    cw = im.width / 5.0
    ch = im.height / 5.0
    strip = Image.new("RGBA", (SINGLE_W * len(selected_cells), FRAME_H), (0, 0, 0, 0))

    for idx, (r, c) in enumerate(selected_cells):
        x0, y0 = int(round(c * cw)), int(round(r * ch))
        x1, y1 = int(round((c + 1) * cw)), int(round((r + 1) * ch))
        cell = keep_largest_component(im.crop((x0, y0, x1, y1)))
        bb = cell.getbbox()
        if not bb:
            continue
        cropped = cell.crop(bb)
        scale = target_h / cropped.height
        nw = max(1, int(round(cropped.width * scale)))
        # Clean LANCZOS upscale from 196px -> 228/248px + pixel-art alpha & unsharp crispening
        resized = cropped.resize((nw, target_h), Image.Resampling.LANCZOS)
        resized = crisp_alpha_and_enhance(resized, sharpen_amt=1.55, contrast_amt=1.10)
        frame = place_bottom_center(resized, SINGLE_W, FRAME_H)
        strip.paste(frame, (idx * SINGLE_W, 0), frame)
    return strip


def build_hd_sit(raw_path: Path):
    im = Image.open(raw_path).convert("RGB")
    cell_w = im.width / 4.0
    cell_h = im.height / 2.0

    def slice_row(row_idx, target_h):
        strip = Image.new("RGBA", (SINGLE_W * 4, FRAME_H), (0, 0, 0, 0))
        y0, y1 = int(round(row_idx * cell_h)), int(round((row_idx + 1) * cell_h))
        cleaned = []
        ref_h = 1
        for c in range(4):
            x0, x1 = int(round(c * cell_w)), int(round((c + 1) * cell_w))
            sp = remove_black_bg(im.crop((x0, y0, x1, y1)))
            bb = sp.getbbox()
            if bb:
                ref_h = max(ref_h, bb[3] - bb[1])
            cleaned.append(sp)
        scale = target_h / ref_h
        for c, sp in enumerate(cleaned):
            bb = sp.getbbox()
            if not bb:
                continue
            cr = sp.crop(bb)
            nw = max(1, int(round(cr.width * scale)))
            nh = max(1, int(round(cr.height * scale)))
            resized = cr.resize((nw, nh), Image.Resampling.LANCZOS)
            resized = crisp_alpha_and_enhance(resized, sharpen_amt=1.22, contrast_amt=1.04)
            frame = place_bottom_center(resized, SINGLE_W, FRAME_H)
            strip.paste(frame, (c * SINGLE_W, 0), frame)
        return strip

    boy_strip = slice_row(0, BOY_SIT_H)
    girl_strip = slice_row(1, GIRL_SIT_H)

    # Seamless right-tilted head for Sean's frame 3 pivoted cleanly around his neck (64, 130)
    f2 = boy_strip.crop((2 * SINGLE_W, 0, 3 * SINGLE_W, FRAME_H))
    head_layer = Image.new("RGBA", (SINGLE_W, FRAME_H), (0, 0, 0, 0))
    head_layer.paste(f2.crop((0, 0, SINGLE_W, 132)), (0, 0))
    tilted_head = head_layer.rotate(-8, resample=Image.Resampling.BICUBIC, center=(64, 130))
    tilted_head = crisp_alpha_and_enhance(tilted_head, sharpen_amt=1.25, contrast_amt=1.0)

    body_layer = Image.new("RGBA", (SINGLE_W, FRAME_H), (0, 0, 0, 0))
    body_layer.paste(f2.crop((0, 128, SINGLE_W, FRAME_H)), (0, 128))
    fixed_f3 = Image.alpha_composite(body_layer, tilted_head)

    # Subtle rosy blush cheeks right under Sean's glasses rims
    px = fixed_f3.load()
    for cx, cy in ((41, 113), (84, 117)):
        for dy in range(-2, 3):
            for dx in range(-3, 4):
                x, y = cx + dx, cy + dy
                if 0 <= x < SINGLE_W and 0 <= y < FRAME_H:
                    r, g, b, a = px[x, y]
                    if a > 200 and r > 140:
                        px[x, y] = (min(255, int(r * 0.72 + 255 * 0.28)), int(g * 0.72 + 115 * 0.28), int(b * 0.72 + 145 * 0.28), a)

    boy_strip.paste(fixed_f3, (3 * SINGLE_W, 0))
    return boy_strip, girl_strip


def find_bands(mask_1d):
    bands, inside, start = [], False, 0
    for i, v in enumerate(mask_1d):
        if v and not inside:
            start, inside = i, True
        elif not v and inside:
            bands.append((start, i - 1))
            inside = False
    if inside:
        bands.append((start, len(mask_1d) - 1))
    return bands


def build_hd_couple_strips(raw_path: Path):
    im = Image.open(raw_path).convert("RGBA")
    w, h = im.size
    apx = im.getchannel("A").load()

    row_has = [any(apx[x, y] > 16 for x in range(w)) for y in range(h)]
    rbands = find_bands(row_has)
    rows = []
    for y0, y1 in rbands:
        col_has = [any(apx[x, y] > 16 for y in range(y0, y1 + 1)) for x in range(w)]
        cbands = find_bands(col_has)
        boxes = []
        for x0, x1 in cbands:
            crop = im.crop((x0, y0, x1 + 1, y1 + 1))
            bb = crop.getbbox()
            if bb:
                boxes.append(crop.crop(bb))
        rows.append(boxes)

    def make_couple_strip(frames):
        strip = Image.new("RGBA", (COUPLE_W * len(frames), FRAME_H), (0, 0, 0, 0))
        for i, sp in enumerate(frames):
            # Clean 2x HD upscale with edge alpha hardening & contrast boost
            nw, nh = sp.width * 2, sp.height * 2
            up = sp.resize((nw, nh), Image.Resampling.LANCZOS)
            up = crisp_alpha_and_enhance(up, sharpen_amt=1.75, contrast_amt=1.12)
            cell = place_bottom_center(up, COUPLE_W, FRAME_H)
            strip.paste(cell, (i * COUPLE_W, 0), cell)
        return strip

    return {
        "couple_hug.png": make_couple_strip([rows[1][2], rows[1][3], rows[1][4]]),
        "couple_carry_mount.png": make_couple_strip([rows[1][5], rows[2][0], rows[2][1]]),
        "couple_carry_idle.png": make_couple_strip([rows[2][2], rows[2][3], rows[2][4]]),
        "couple_carry_walk.png": make_couple_strip(rows[3] + rows[4]),
    }


def main():
    root = Path(__file__).resolve().parent.parent
    sp_dir = root / "assets" / "sprites"

    # 1. Ultra-crisp HD Idle from 280x640 master sprites
    boy_idle = build_hd_idle_from_master(root / "assets" / "boy.png", BOY_STAND_H)
    girl_idle = build_hd_idle_from_master(root / "assets" / "girl.png", GIRL_STAND_H)
    boy_idle.save(sp_dir / "boy_idle.png", "PNG", optimize=True)
    girl_idle.save(sp_dir / "girl_idle.png", "PNG", optimize=True)
    print("Saved HD boy_idle.png & girl_idle.png:", boy_idle.size)

    # 2. Crisp 2x HD Walking strips
    boy_walk = build_hd_walk(
        sp_dir / "boy_walk_raw.png",
        [(0, 2), (0, 3), (0, 4), (1, 0), (1, 1), (1, 3), (1, 4), (2, 0)],
        BOY_STAND_H,
    )
    girl_walk = build_hd_walk(
        sp_dir / "girl_walk_raw.png",
        [(0, 2), (0, 3), (0, 4), (1, 0), (1, 1), (1, 2), (1, 3), (1, 4)],
        GIRL_STAND_H,
    )
    boy_walk.save(sp_dir / "boy_walk.png", "PNG", optimize=True)
    girl_walk.save(sp_dir / "girl_walk.png", "PNG", optimize=True)
    print("Saved HD boy_walk.png & girl_walk.png:", boy_walk.size)

    # 3. Crisp 2x HD Sitting strips
    boy_sit, girl_sit = build_hd_sit(sp_dir / "couple_sit_raw.jpg")
    boy_sit.save(sp_dir / "boy_sit.png", "PNG", optimize=True)
    girl_sit.save(sp_dir / "girl_sit.png", "PNG", optimize=True)
    print("Saved HD boy_sit.png & girl_sit.png:", boy_sit.size)

    # 4. Crisp 2x HD Couple Hug & Piggyback strips
    couple_strips = build_hd_couple_strips(sp_dir / "couple_sheet_raw.png")
    for name, img in couple_strips.items():
        img.save(sp_dir / name, "PNG", optimize=True)
        print(f"Saved HD {name}: {img.size}")


if __name__ == "__main__":
    main()
