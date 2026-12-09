"""
slice_hd_couple.py - Slice couple_hug_kiss_raw.jpg and couple_piggyback_raw.jpg
                     (2x4 ultra-crisp sheets on pure black) into transparent
                     256x264 HD horizontal animation strips:
                       - couple_hug.png (4 frames)
                       - couple_kiss.png (4 frames)
                       - couple_carry_mount.png (2 frames)
                       - couple_carry_idle.png (2 frames)
                       - couple_carry_walk.png (4 frames)

Run from project root:
    python tools/slice_hd_couple.py
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter


COUPLE_W = 256
FRAME_H = 264
HUG_TARGET_H = 248     # Matches Sean's 248px HD standing height in boy_idle.png
CARRY_TARGET_H = 258   # Slightly taller when Iza perches above Sean's shoulders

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

    # Enclosed pure-black gaps (between legs/arms/torsos)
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
                if len(comp) >= 26:
                    for cx, cy in comp:
                        bg[cy][cx] = True

    # Strip 1px dark JPEG compression halo bordering transparency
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

    # Remove tiny disconnected edge slivers (< 150px) from neighboring cell bleed
    seen = [[px[x, y][3] == 0 for x in range(w)] for y in range(h)]
    for y in range(h):
        for x in range(w):
            if not seen[y][x]:
                comp = []
                cq = deque([(x, y)])
                seen[y][x] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx]:
                            seen[ny][nx] = True
                            cq.append((nx, ny))
                if len(comp) < 150:
                    for cx, cy in comp:
                        px[cx, cy] = (0, 0, 0, 0)
    return rgba


def crisp_alpha_and_enhance(rgba: Image.Image) -> Image.Image:
    r, g, b, a = rgba.split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.0, percent=40, threshold=3))
    rgb = ImageEnhance.Contrast(rgb).enhance(1.04)
    r2, g2, b2 = rgb.split()
    a_crisp = a.point(lambda v: 255 if v >= 120 else 0)
    return Image.merge("RGBA", (r2, g2, b2, a_crisp))


def extract_2x4_cells(path: Path):
    im = Image.open(path).convert("RGB")
    cw = im.width / 4.0
    ch = im.height / 2.0
    rows = []
    for r in range(2):
        row = []
        y0, y1 = int(round(r * ch)), int(round((r + 1) * ch))
        for c in range(4):
            x0, x1 = int(round(c * cw)), int(round((c + 1) * cw))
            row.append(remove_black_bg(im.crop((x0, y0, x1, y1))))
        rows.append(row)
    return rows


def build_strip(cells, target_h: int) -> Image.Image:
    # Measure uniform reference height across the group so characters never jump in size
    ref_h = max((c.getbbox()[3] - c.getbbox()[1]) for c in cells if c.getbbox())
    scale = target_h / ref_h

    strip = Image.new("RGBA", (COUPLE_W * len(cells), FRAME_H), (0, 0, 0, 0))
    for i, sp in enumerate(cells):
        bb = sp.getbbox()
        if not bb:
            continue
        cr = sp.crop(bb)
        nw = max(1, int(round(cr.width * scale)))
        nh = max(1, int(round(cr.height * scale)))
        # Clamp width if extra wide so nothing clips
        if nw > COUPLE_W - 4:
            adj = (COUPLE_W - 4) / nw
            nw = COUPLE_W - 4
            nh = max(1, int(round(nh * adj)))
        resized = cr.resize((nw, nh), Image.Resampling.LANCZOS)
        resized = crisp_alpha_and_enhance(resized)

        frame = Image.new("RGBA", (COUPLE_W, FRAME_H), (0, 0, 0, 0))
        ox = (COUPLE_W - nw) // 2
        oy = FRAME_H - nh  # Feet aligned cleanly on ground line
        frame.paste(resized, (ox, oy), resized)
        strip.paste(frame, (i * COUPLE_W, 0), frame)
    return strip


def main():
    root = Path(__file__).resolve().parent.parent
    sp = root / "assets" / "sprites"

    hk_rows = extract_2x4_cells(sp / "couple_hug_kiss_raw.jpg")
    pb_rows = extract_2x4_cells(sp / "couple_piggyback_raw.jpg")

    # Use shared scale across all 8 Hug/Kiss cells and all 8 Piggyback cells for zero pop
    hk_all = hk_rows[0] + hk_rows[1]
    hk_ref_h = max((c.getbbox()[3] - c.getbbox()[1]) for c in hk_all if c.getbbox())
    pb_all = pb_rows[0] + pb_rows[1]
    pb_ref_h = max((c.getbbox()[3] - c.getbbox()[1]) for c in pb_all if c.getbbox())

    def build_with_ref(cells, ref_h, target_h):
        scale = target_h / ref_h
        strip = Image.new("RGBA", (COUPLE_W * len(cells), FRAME_H), (0, 0, 0, 0))
        for i, sp_cell in enumerate(cells):
            bb = sp_cell.getbbox()
            if not bb:
                continue
            cr = sp_cell.crop(bb)
            nw = max(1, int(round(cr.width * scale)))
            nh = max(1, int(round(cr.height * scale)))
            if nw > COUPLE_W - 4:
                adj = (COUPLE_W - 4) / nw
                nw = COUPLE_W - 4
                nh = max(1, int(round(nh * adj)))
            resized = cr.resize((nw, nh), Image.Resampling.LANCZOS)
            resized = crisp_alpha_and_enhance(resized)
            frame = Image.new("RGBA", (COUPLE_W, FRAME_H), (0, 0, 0, 0))
            frame.paste(resized, ((COUPLE_W - nw) // 2, FRAME_H - nh), resized)
            strip.paste(frame, (i * COUPLE_W, 0), frame)
        return strip

    outputs = {
        "couple_hug.png": build_with_ref(hk_rows[0], hk_ref_h, HUG_TARGET_H),
        "couple_kiss.png": build_with_ref(hk_rows[1], hk_ref_h, HUG_TARGET_H),
        "couple_carry_mount.png": build_with_ref(pb_rows[0][:2], pb_ref_h, CARRY_TARGET_H),
        "couple_carry_idle.png": build_with_ref(pb_rows[0][2:], pb_ref_h, CARRY_TARGET_H),
        "couple_carry_walk.png": build_with_ref(pb_rows[1], pb_ref_h, CARRY_TARGET_H),
    }

    for name, img in outputs.items():
        img.save(sp / name, "PNG", optimize=True)
        print(f"Saved HD {name}: {img.size}")


if __name__ == "__main__":
    main()
