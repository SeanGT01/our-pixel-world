"""
build_fetch_sprites.py - Finalize crisp, hole-free HD 4-frame pixel-art sprite strips
                         for Sean & Iza throwing the tennis ball and celebrating when
                         Chope or Panda brings it back:
                           - assets/sprites/boy_throw.png        (4x 128x264)
                           - assets/sprites/girl_throw.png       (4x 128x264)
                           - assets/sprites/boy_fetch_cheer.png  (4x 128x264)
                           - assets/sprites/girl_fetch_cheer.png (4x 128x264)

Run from project root:
    python tools/build_fetch_sprites.py
"""

import math
from collections import deque
from pathlib import Path
from PIL import Image

FRAME_W = 128
FRAME_H = 264
PX = 3  # Native art-pixel grid matching boy_walk / girl_walk HD sprites


def snap(v: float) -> int:
    return int(round(v / PX)) * PX


def put_block(px, x: int, y: int, color, w: int = PX, h: int = PX):
    for dy in range(h):
        yy = y + dy
        if 0 <= yy < FRAME_H:
            for dx in range(w):
                xx = x + dx
                if 0 <= xx < FRAME_W:
                    px[xx, yy] = color


def draw_tennis_ball(img: Image.Image, cx: int, cy: int):
    """Draw a crisp HD pixel tennis ball matching activities.js's vibrant tennis ball."""
    px = img.load()
    cx = snap(cx)
    cy = snap(cy)
    pattern = [
        ".OOO.",
        "OHLWO",
        "OLWLO",
        "OWDSO",
        ".OOO.",
    ]
    palette = {
        "O": (26, 20, 28, 255),
        "H": (244, 255, 168, 255),
        "L": (208, 255, 72, 255),
        "W": (255, 255, 255, 255),
        "D": (162, 214, 38, 255),
        "S": (122, 174, 24, 255),
    }
    ox = cx - 2 * PX
    oy = cy - 2 * PX
    for r, row in enumerate(pattern):
        for c, ch in enumerate(row):
            if ch != ".":
                put_block(px, ox + c * PX, oy + r * PX, palette[ch])


def draw_pixel_heart(img: Image.Image, ox: int, oy: int, scale: int = 2):
    px = img.load()
    pattern = [
        ".OO.OO.",
        "OPPOPPO",
        "OPHHPPP",
        ".OPPPO.",
        "..OPO..",
        "...O...",
    ]
    pal = {
        "O": (70, 20, 42, 255),
        "P": (255, 118, 164, 255),
        "H": (255, 210, 228, 255),
    }
    for r, row in enumerate(pattern):
        for c, ch in enumerate(row):
            if ch != ".":
                put_block(px, ox + c * scale, oy + r * scale, pal[ch], scale, scale)


def draw_pixel_sparkle(img: Image.Image, cx: int, cy: int, color=(255, 224, 102, 255)):
    px = img.load()
    put_block(px, cx, cy, (255, 255, 245, 255), 3, 3)
    for dx, dy in ((-3, 0), (3, 0), (0, -3), (0, 3)):
        put_block(px, cx + dx, cy + dy, color, 3, 3)


def draw_pixel_arm(
    img: Image.Image,
    pts: list[tuple[int, int]],
    skin_hi,
    skin_mid,
    skin_sh,
    outline,
    sleeve_color=None,
    sleeve_sh=None,
    sleeve_frac: float = 0.28,
    radius: float = 5.0,
    hand_radius: float = 5.6,
    open_hand: bool = False,
):
    """Draw a crisp 3px-grid pixel-art arm (sleeve + skin + shaded underside + charcoal outline)."""
    samples = []
    total_len = 0.0
    seg_lens = []
    for i in range(len(pts) - 1):
        l = math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
        seg_lens.append(l)
        total_len += l
    total_len = max(total_len, 1.0)

    acc = 0.0
    for i, l in enumerate(seg_lens):
        steps = max(6, int(l / 1.2))
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        for s in range(steps + 1):
            t = s / steps
            frac = (acc + l * t) / total_len
            samples.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, frac))
        acc += l

    skin_cells = {}
    min_gx = min(int(x // PX) for x, _, _ in samples) - 4
    max_gx = max(int(x // PX) for x, _, _ in samples) + 4
    min_gy = min(int(y // PX) for _, y, _ in samples) - 4
    max_gy = max(int(y // PX) for _, y, _ in samples) + 4

    hx, hy = pts[-1]
    for gy in range(min_gy, max_gy + 1):
        cy = gy * PX + PX * 0.5
        for gx in range(min_gx, max_gx + 1):
            cx = gx * PX + PX * 0.5
            best_d = 999.0
            best_frac = 0.0
            best_dy = 0.0
            for sx, sy, frac in samples:
                d = math.hypot(cx - sx, cy - sy)
                if d < best_d:
                    best_d = d
                    best_frac = frac
                    best_dy = cy - sy
            r_here = hand_radius if math.hypot(cx - hx, cy - hy) <= hand_radius + 1 else radius
            if best_d <= r_here:
                is_sleeve = sleeve_color is not None and best_frac <= sleeve_frac
                skin_cells[(gx, gy)] = (is_sleeve, best_dy > 1.8, best_dy < -1.5)

    sx0, sy0 = pts[0]
    outline_cells = set()
    for gx, gy in skin_cells:
        for nx, ny in ((gx - 1, gy), (gx + 1, gy), (gx, gy - 1), (gx, gy + 1)):
            if (nx, ny) not in skin_cells:
                # Keep shoulder seam smooth where sleeve attaches into shirt
                if math.hypot(nx * PX - sx0, ny * PX - sy0) <= radius + 3.0 and sleeve_color is not None:
                    continue
                outline_cells.add((nx, ny))

    px = img.load()
    for gx, gy in outline_cells:
        put_block(px, gx * PX, gy * PX, outline)
    for (gx, gy), (is_sleeve, is_bot, is_top) in skin_cells.items():
        if is_sleeve:
            col = sleeve_sh if is_bot and sleeve_sh else sleeve_color
        else:
            col = skin_sh if is_bot else (skin_hi if is_top else skin_mid)
        put_block(px, gx * PX, gy * PX, col)

    if open_hand:
        fx = snap(hx + 4)
        fy = snap(hy - 4)
        put_block(px, fx + PX, fy, outline)
        put_block(px, fx, fy, skin_hi)


def draw_motion_swoosh(img: Image.Image, pts: list[tuple[int, int]], color=(224, 255, 138, 235)):
    px = img.load()
    for x, y in pts:
        put_block(px, snap(x), snap(y), color)


def fill_small_interior_holes(img: Image.Image, max_hole_pixels: int = 80):
    """Detect and seamlessly fill any unintended transparent pinholes enclosed inside the sprite body."""
    px = img.load()
    # Flood-fill exterior transparent background starting from borders
    exterior = [[False] * FRAME_W for _ in range(FRAME_H)]
    q = deque()
    for x in range(FRAME_W):
        for y in (0, FRAME_H - 1):
            if px[x, y][3] < 128 and not exterior[y][x]:
                exterior[y][x] = True
                q.append((x, y))
    for y in range(FRAME_H):
        for x in (0, FRAME_W - 1):
            if px[x, y][3] < 128 and not exterior[y][x]:
                exterior[y][x] = True
                q.append((x, y))
    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H and not exterior[ny][nx] and px[nx, ny][3] < 128:
                exterior[ny][nx] = True
                q.append((nx, ny))

    # Find connected components of interior transparent pixels
    visited = [[False] * FRAME_W for _ in range(FRAME_H)]
    filled = 0
    for y in range(1, FRAME_H - 1):
        for x in range(1, FRAME_W - 1):
            if px[x, y][3] < 128 and not exterior[y][x] and not visited[y][x]:
                comp = []
                border_colors = []
                cq = deque([(x, y)])
                visited[y][x] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H:
                            if px[nx, ny][3] < 128 and not exterior[ny][nx] and not visited[ny][nx]:
                                visited[ny][nx] = True
                                cq.append((nx, ny))
                            elif px[nx, ny][3] >= 200:
                                border_colors.append(px[nx, ny])
                if len(comp) <= max_hole_pixels and border_colors:
                    # Fill using median-like darkest opaque neighbor (cleanly matches shirt/trousers)
                    border_colors.sort(key=lambda c: c[0] + c[1] + c[2])
                    fill_col = border_colors[len(border_colors) // 2]
                    for hx, hy in comp:
                        px[hx, hy] = fill_col
                    filled += len(comp)
    return filled


def remove_floating_specks(img: Image.Image, max_speck_pixels: int = 24):
    """Remove any tiny disconnected leftover outline/bag specks outside the main character silhouette."""
    px = img.load()
    visited = [[False] * FRAME_W for _ in range(FRAME_H)]
    comps = []
    for y in range(FRAME_H):
        for x in range(FRAME_W):
            if px[x, y][3] > 0 and not visited[y][x]:
                comp = []
                q = deque([(x, y)])
                visited[y][x] = True
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < FRAME_W and 0 <= ny < FRAME_H and not visited[ny][nx] and px[nx, ny][3] > 0:
                            visited[ny][nx] = True
                            q.append((nx, ny))
                comps.append(comp)
    if len(comps) <= 1:
        return 0
    comps.sort(key=len, reverse=True)
    removed = 0
    for comp in comps[1:]:
        if len(comp) <= max_speck_pixels:
            for cx, cy in comp:
                px[cx, cy] = (0, 0, 0, 0)
            removed += len(comp)
    return removed


def is_skin_or_arm_shadow(r: int, g: int, b: int) -> bool:
    """Detect skin and warm-brown forearm shadow pixels without touching black shirt or strap badge."""
    if r >= 160 and g >= 96 and b >= 72 and (r - b) >= 16:
        return True
    if r >= 82 and r > b + 15 and g < 135 and (r - g) >= 10:
        return True
    return False


def rebuild_clean_torso_boy(frame: Image.Image):
    """
    Completely remove Sean's hanging near-side arm and rebuild a 100% solid, hole-free
    black t-shirt, waistband, and dark cargo-trouser left edge (zero missing pixels!).
    """
    px = frame.load()
    shirt = (41, 30, 34, 255)
    shirt_sh = (31, 22, 26, 255)
    pants = (34, 25, 29, 255)
    pants_sh = (26, 18, 22, 255)
    outline = (22, 15, 19, 255)

    # 1. Clear everything to the left of Sean's clean torso edge (x < 37, y=136..196)
    #    so no half-cut bag fragment or dangling arm outline survives.
    for y in range(136, 198):
        for x in range(8, 37):
            px[x, y] = (0, 0, 0, 0)

    # 2. Inside Sean's torso & upper hip (x=37..64, y=136..194): replace EVERY skin/brown-arm pixel
    #    AND any transparent hole with solid shirt / trousers, keeping his diagonal strap intact!
    for y in range(136, 176):
        if px[62, y][3] < 128:
            continue
        # Crisp 2px dark left outline on shirt
        px[37, y] = outline
        px[38, y] = outline
        for x in range(39, 70):
            r, g, b, a = px[x, y]
            # Preserve ONLY the neutral grey/white or red badge on the crossbody strap (never warm peach skin!)
            is_strap_badge = (
                x >= 46
                and y <= 158
                and a >= 128
                and ((r > 135 and abs(r - b) <= 26) or (r > 135 and g < 72 and b < 82))
            )
            if is_strap_badge:
                continue
            if a < 128 or is_skin_or_arm_shadow(r, g, b):
                px[x, y] = shirt_sh if x <= 42 else shirt

    # 3. Upper trouser left edge (y=176..196): ensure solid, unbroken pants with crisp outline
    for y in range(176, 196):
        if px[60, y][3] < 128:
            continue
        px[39, y] = outline
        px[40, y] = outline
        for x in range(41, 70):
            r, g, b, a = px[x, y]
            if a < 128 or is_skin_or_arm_shadow(r, g, b):
                px[x, y] = pants_sh if x <= 43 else pants

    # 4. Add a neat, solid-connected black sling pouch tucked flush on Sean's left hip (zero gap!)
    for y in range(160, 184):
        left_x = 31 if 163 <= y <= 180 else 33
        px[left_x, y] = outline
        px[left_x + 1, y] = outline
        for x in range(left_x + 2, 39):
            px[x, y] = (34, 24, 28, 255) if y < 176 else (26, 18, 22, 255)
    for x in range(32, 39):
        px[x, 159] = outline
        px[x, 184] = outline

    fill_small_interior_holes(frame)
    remove_floating_specks(frame)


def rebuild_clean_torso_girl(frame: Image.Image):
    """
    Completely remove Iza's hanging near-side arm and rebuild a 100% solid, hole-free
    grey polo shirt, crisp blue shoulder bag tucked flush at hip, and dark trousers edge.
    """
    px = frame.load()
    shirt = (149, 131, 133, 255)
    shirt_sh = (122, 106, 112, 255)
    pants = (40, 28, 33, 255)
    pants_sh = (29, 20, 24, 255)
    outline = (20, 10, 16, 255)
    bag_mid = (52, 84, 162, 255)
    bag_hi = (78, 116, 196, 255)
    bag_sh = (34, 54, 118, 255)

    # 1. Clear everything to the left of Iza's clean torso edge (x < 40, y=140..194)
    #    so no chopped arm or disconnected blue sliver survives.
    for y in range(140, 194):
        for x in range(6, 40):
            px[x, y] = (0, 0, 0, 0)

    # 2. Rebuild solid grey polo left side (x=40..58, y=142..170) preserving blue lanyard & white ID badge
    for y in range(142, 171):
        if px[62, y][3] < 128:
            continue
        px[40, y] = outline
        px[41, y] = outline
        for x in range(42, 58):
            r, g, b, a = px[x, y]
            # Preserve blue lanyard / white badge
            if a >= 128 and (b > r + 14 or (x >= 54 and r > 195 and g > 195 and b > 195)):
                continue
            if a < 128 or is_skin_or_arm_shadow(r, g, b):
                px[x, y] = shirt_sh if x <= 44 else shirt

    # Clean dark waistband seam at y=170..172
    for x in range(41, 60):
        r, g, b, a = px[x, 171]
        if not (r > 195 and g > 195 and b > 195) and not (b > r + 14):
            px[x, 171] = outline

    # 3. Rebuild solid dark trouser left side (x=42..60, y=172..194)
    for y in range(172, 194):
        if px[60, y][3] < 128:
            continue
        px[41, y] = outline
        px[42, y] = outline
        for x in range(43, 60):
            r, g, b, a = px[x, y]
            if a < 128 or is_skin_or_arm_shadow(r, g, b):
                px[x, y] = pants_sh if x <= 45 else pants

    # 4. Draw a neat, solid-connected pixel blue shoulder bag tucked flush against her left hip (zero gap!)
    for y in range(160, 182):
        left_x = 32 if 163 <= y <= 178 else 34
        px[left_x, y] = outline
        px[left_x + 1, y] = outline
        for x in range(left_x + 2, 41):
            if y <= 165:
                px[x, y] = bag_hi
            elif y >= 176:
                px[x, y] = bag_sh
            else:
                px[x, y] = bag_mid
    for x in range(33, 41):
        px[x, 159] = outline
        px[x, 182] = outline

    fill_small_interior_holes(frame)
    remove_floating_specks(frame)


def apply_subtle_throw_smile(frame: Image.Image, mx: int, my: int, excited: bool = False):
    """
    Subtly curve ONLY the character's existing neutral mouth into a natural smile,
    sampling the exact adjacent skin pixel so zero mismatched flat patches or cheek artifacts appear!
    """
    px = frame.load()
    # Sample genuine surrounding skin directly above the mouth
    skin_sample = px[mx, my - 3]
    mouth_col = (146, 78, 66, 255)
    mouth_open = (212, 112, 108, 255)

    # Gently clear only the 7x3 neutral mouth pixels using sampled face skin
    for dy in range(-1, 3):
        for dx in range(-3, 5):
            r, g, b, a = px[mx + dx, my + dy]
            # Only replace mouth-line pixels (darker than sampled skin), never overwrite outline/eyes
            if a >= 128 and r > 110 and g < skin_sample[1] - 18:
                px[mx + dx, my + dy] = skin_sample

    if excited:
        # Cute small open smile (6x4) strictly inside the mouth region
        put_block(px, mx - 2, my - 1, mouth_col, 7, 2)
        put_block(px, mx - 1, my + 1, mouth_open, 5, 2)
        put_block(px, mx, my + 3, mouth_col, 3, 1)
    else:
        # Subtle warm curved grin (6x3)
        put_block(px, mx - 2, my + 1, mouth_col, 5, 2)
        put_block(px, mx + 3, my, mouth_col, 2, 2)


def build_boy_throw(sprites_dir: Path):
    walk = Image.open(sprites_dir / "boy_walk.png").convert("RGBA")
    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    skin_hi = (255, 214, 182, 255)
    skin_mid = (255, 202, 166, 255)
    skin_sh = (236, 168, 148, 255)
    outline = (24, 16, 20, 255)
    sleeve = (41, 30, 34, 255)
    sleeve_sh = (28, 20, 24, 255)

    # Frame 0: Wind-up
    f0 = walk.crop((6 * FRAME_W, 0, 7 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_boy(f0)
    apply_subtle_throw_smile(f0, 70, 97, excited=False)
    draw_pixel_arm(
        f0, [(45, 130), (26, 128), (17, 104)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.34, radius=5.0, hand_radius=5.8,
    )
    draw_tennis_ball(f0, 15, 95)
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Sidearm/Underhand Whip Swing (face 100% clear)
    f1 = walk.crop((7 * FRAME_W, 0, 8 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_boy(f1)
    apply_subtle_throw_smile(f1, 70, 97, excited=False)
    draw_motion_swoosh(f1, [(22, 142), (32, 152), (46, 156)], (236, 255, 182, 220))
    draw_pixel_arm(
        f1, [(46, 132), (52, 150), (76, 146)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.30, radius=5.0, hand_radius=5.8,
    )
    draw_tennis_ball(f1, 86, 144)
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Release!
    f2 = walk.crop((0 * FRAME_W, 0, 1 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_boy(f2)
    apply_subtle_throw_smile(f2, 70, 97, excited=True)
    draw_pixel_arm(
        f2, [(47, 132), (76, 126), (104, 114)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.28, radius=5.0, hand_radius=5.6,
        open_hand=True,
    )
    draw_motion_swoosh(f2, [(113, 106), (119, 110), (115, 118)], (220, 255, 125, 240))
    strip.paste(f2, (2 * FRAME_W, 0), f2)

    # Frame 3: Follow-through
    f3 = walk.crop((1 * FRAME_W, 0, 2 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_boy(f3)
    apply_subtle_throw_smile(f3, 70, 97, excited=False)
    draw_pixel_arm(
        f3, [(47, 134), (70, 146), (86, 154)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.30, radius=5.0, hand_radius=5.6,
    )
    strip.paste(f3, (3 * FRAME_W, 0), f3)

    out = sprites_dir / "boy_throw.png"
    strip.save(out)
    print(f"Saved {out} ({strip.size})")


def build_girl_throw(sprites_dir: Path):
    walk = Image.open(sprites_dir / "girl_walk.png").convert("RGBA")
    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    skin_hi = (255, 212, 182, 255)
    skin_mid = (255, 204, 170, 255)
    skin_sh = (238, 172, 150, 255)
    outline = (20, 10, 16, 255)
    sleeve = (149, 131, 133, 255)
    sleeve_sh = (120, 104, 110, 255)

    # Frame 0: Wind-up
    f0 = walk.crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_girl(f0)
    apply_subtle_throw_smile(f0, 73, 107, excited=False)
    draw_pixel_arm(
        f0, [(46, 144), (24, 140), (16, 118)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.32, radius=4.6, hand_radius=5.4,
    )
    draw_tennis_ball(f0, 14, 109)
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Sidearm/Underhand Whip Swing
    f1 = walk.crop((2 * FRAME_W, 0, 3 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_girl(f1)
    apply_subtle_throw_smile(f1, 73, 107, excited=False)
    draw_motion_swoosh(f1, [(22, 152), (32, 162), (46, 166)], (236, 255, 182, 220))
    draw_pixel_arm(
        f1, [(47, 144), (54, 160), (78, 156)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.28, radius=4.6, hand_radius=5.4,
    )
    draw_tennis_ball(f1, 88, 154)
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Release!
    f2 = walk.crop((0 * FRAME_W, 0, 1 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_girl(f2)
    apply_subtle_throw_smile(f2, 73, 107, excited=True)
    draw_pixel_arm(
        f2, [(47, 144), (76, 138), (104, 128)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.28, radius=4.6, hand_radius=5.2,
        open_hand=True,
    )
    draw_motion_swoosh(f2, [(113, 120), (119, 124), (115, 132)], (220, 255, 125, 240))
    strip.paste(f2, (2 * FRAME_W, 0), f2)

    # Frame 3: Follow-through
    f3 = walk.crop((1 * FRAME_W, 0, 2 * FRAME_W, FRAME_H)).copy()
    rebuild_clean_torso_girl(f3)
    apply_subtle_throw_smile(f3, 73, 107, excited=False)
    draw_pixel_arm(
        f3, [(47, 146), (70, 158), (86, 166)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.30, radius=4.6, hand_radius=5.2,
    )
    strip.paste(f3, (3 * FRAME_W, 0), f3)

    out = sprites_dir / "girl_throw.png"
    strip.save(out)
    print(f"Saved {out} ({strip.size})")


def build_boy_fetch_cheer(sprites_dir: Path):
    """4-frame joyful 'Good girl!!' celebration strip for Sean using 100% native artist-drawn HD faces!"""
    idle = Image.open(sprites_dir / "boy_idle.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    med = Image.open(sprites_dir / "boy_medicine.png").convert("RGBA")
    med2 = med.crop((2 * FRAME_W, 0, 3 * FRAME_W, FRAME_H))
    med3 = med.crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H))
    happy = Image.open(sprites_dir / "boy_happy.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))

    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    # Frame 0: 100% genuine HD warm smiling head from boy_medicine[2] cleanly aligned (+3px) on boy_idle body!
    f0 = idle.copy()
    head = med2.crop((0, 0, FRAME_W, 114))
    # Clear idle head top & paste genuine smiling head cleanly aligned on neck
    for y in range(0, 114):
        for x in range(0, FRAME_W):
            f0.putpixel((x, y), (0, 0, 0, 0))
    f0.paste(head, (3, 0), head)
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Official HD beaming ^ ^ smile hop + sparkles
    f1 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f1.paste(happy, (0, -3), happy)
    draw_pixel_sparkle(f1, 18, 74, (255, 182, 210, 255))
    draw_pixel_sparkle(f1, 108, 56, (255, 224, 102, 255))
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Official HD beaming ^ ^ THUMBS-UP from boy_medicine[3] (100% native art!)
    strip.paste(med3, (2 * FRAME_W, 0), med3)

    # Frame 3: Official HD beaming ^ ^ THUMBS-UP joyful bounce + cute pink pixel heart!
    f3 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f3.paste(med3, (0, -3), med3)
    draw_pixel_heart(f3, 102, 42, scale=2)
    draw_pixel_sparkle(f3, 16, 54, (255, 224, 102, 255))
    strip.paste(f3, (3 * FRAME_W, 0), f3)

    out = sprites_dir / "boy_fetch_cheer.png"
    strip.save(out)
    print(f"Saved {out} ({strip.size})")


def build_girl_fetch_cheer(sprites_dir: Path):
    """4-frame joyful 'Good girl!!' celebration strip for Iza using 100% native artist-drawn HD frames!"""
    rel = Image.open(sprites_dir / "girl_relief.png").convert("RGBA")
    rel0 = rel.crop((0, 0, FRAME_W, FRAME_H))
    rel3 = rel.crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H))
    happy = Image.open(sprites_dir / "girl_happy.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))

    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    # Frame 0: Official HD delighted warm smile with hand on heart from girl_relief[0] (100% native art!)
    f0 = rel0.copy()
    draw_pixel_sparkle(f0, 106, 72, (255, 224, 102, 255))
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Official HD beaming ^ ^ happy hop + sparkles
    f1 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f1.paste(happy, (0, -3), happy)
    draw_pixel_sparkle(f1, 16, 84, (255, 182, 210, 255))
    draw_pixel_sparkle(f1, 108, 68, (255, 224, 102, 255))
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Official HD beaming ^ ^ double-hand happy cheer from girl_relief[3] (100% native art!)
    strip.paste(rel3, (2 * FRAME_W, 0), rel3)

    # Frame 3: Official HD beaming ^ ^ double-hand cheer joyful bounce + cute pink pixel heart!
    f3 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f3.paste(rel3, (0, -3), rel3)
    draw_pixel_heart(f3, 100, 52, scale=2)
    draw_pixel_sparkle(f3, 16, 66, (255, 224, 102, 255))
    strip.paste(f3, (3 * FRAME_W, 0), f3)

    out = sprites_dir / "girl_fetch_cheer.png"
    strip.save(out)
    print(f"Saved {out} ({strip.size})")


if __name__ == "__main__":
    sprites_dir = Path(__file__).resolve().parent.parent / "assets" / "sprites"
    build_boy_throw(sprites_dir)
    build_girl_throw(sprites_dir)
    build_boy_fetch_cheer(sprites_dir)
    build_girl_fetch_cheer(sprites_dir)
