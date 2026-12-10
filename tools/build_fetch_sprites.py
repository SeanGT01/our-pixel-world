"""
build_fetch_sprites.py - Build crisp HD 4-frame pixel-art sprite strips for
                         Sean & Iza throwing the tennis ball and celebrating
                         when Chope or Panda brings it back:
                           - assets/sprites/boy_throw.png        (4x 128x264)
                           - assets/sprites/girl_throw.png       (4x 128x264)
                           - assets/sprites/boy_fetch_cheer.png  (4x 128x264)
                           - assets/sprites/girl_fetch_cheer.png (4x 128x264)

Run from project root:
    python tools/build_fetch_sprites.py
"""

import math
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
        steps = max(5, int(l / 1.4))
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
                if math.hypot(nx * PX - sx0, ny * PX - sy0) <= radius + 2.5 and sleeve_color is not None:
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


def is_skin_pixel(r: int, g: int, b: int) -> bool:
    return r >= 165 and g >= 100 and b >= 75 and (r - b) >= 18


def clean_near_arm_boy(frame: Image.Image):
    """
    Completely remove Sean's hanging near-side arm (skin + dark-brown arm shadow + its outline)
    and seamlessly fill the torso shirt/trousers so there are zero holes or stray hands.
    """
    px = frame.load()
    shirt = (41, 30, 34, 255)
    shirt_sh = (31, 22, 26, 255)
    pants = (36, 26, 30, 255)
    outline = (24, 16, 20, 255)

    # First: locate any skin/warm-brown pixels belonging to the hanging near arm (x=14..64, y=138..194)
    # Note: Sean's strap has tiny red/white pixels on diagonal x=50..74, y=126..162; avoid touching strap pixels
    for y in range(138, 196):
        for x in range(14, 62):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            # Preserve white/red badge on sling strap (x >= 48 and y <= 158)
            if x >= 48 and y <= 160 and (r > 180 and b > 170):
                continue
            is_warm_arm = is_skin_pixel(r, g, b) or (r > 105 and r > b + 20 and g < 135)
            if is_warm_arm:
                if x >= 39 and y <= 176:
                    px[x, y] = shirt
                elif x >= 39 and y > 176:
                    px[x, y] = pants
                else:
                    px[x, y] = (0, 0, 0, 0)

    # Fill clean continuous left torso edge & erase old forearm outline completely
    for y in range(140, 176):
        if px[56, y][3] > 128:
            px[37, y] = outline
            px[38, y] = outline
            for x in range(39, 55):
                r, g, b, a = px[x, y]
                # Preserve the diagonal crossbody strap (grey/white/red pixels)
                if r > 120 and b > 105:
                    continue
                if a < 128 or is_skin_pixel(r, g, b) or (r > 70 and r > b + 12):
                    px[x, y] = shirt_sh if x <= 41 else shirt

    # Clean stray arm outline pixels left floating outside the shirt (x=14..36, y=138..162)
    for y in range(138, 162):
        for x in range(14, 37):
            px[x, y] = (0, 0, 0, 0)

    # Clean any stray hand/forearm brown outline below y=174 on x=32..58
    for y in range(174, 194):
        for x in range(32, 58):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            if is_skin_pixel(r, g, b) or (r > 65 and r > b + 12):
                px[x, y] = pants if x >= 40 else (0, 0, 0, 0)


def clean_near_arm_girl(frame: Image.Image):
    """
    Completely remove Iza's hanging near-side arm and restore a clean grey polo + dark trousers edge
    so there is never a third arm or cutout hole.
    """
    px = frame.load()
    shirt = (149, 131, 133, 255)
    shirt_sh = (122, 106, 112, 255)
    pants = (42, 30, 34, 255)
    outline = (20, 10, 16, 255)

    for y in range(142, 192):
        for x in range(10, 68):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            # Keep blue shoulder bag (left side) and blue lanyard/white ID badge (center x=58..78)
            if b > r + 14:
                continue
            if x >= 58 and r > 195 and g > 195 and b > 195:
                continue
            is_warm_arm = is_skin_pixel(r, g, b) or (r > 125 and r > b + 22 and g < 150)
            if is_warm_arm:
                if x >= 40 and y <= 170:
                    px[x, y] = shirt
                elif x >= 40 and y > 170:
                    px[x, y] = pants
                else:
                    px[x, y] = (0, 0, 0, 0)

    # Fill clean continuous left shirt edge (x=38..46, y=144..170)
    for y in range(144, 171):
        if px[52, y][3] > 128:
            px[38, y] = outline
            px[39, y] = outline
            for x in range(40, 47):
                r, g, b, a = px[x, y]
                if a < 128 or is_skin_pixel(r, g, b):
                    px[x, y] = shirt_sh if x <= 41 else shirt

    # Clean stray arm outline pixels left floating to the left of the shirt/bag (x=10..37, y=142..162)
    for y in range(142, 160):
        for x in range(10, 38):
            r, g, b, a = px[x, y]
            if a > 0 and not (b > r + 14):
                px[x, y] = (0, 0, 0, 0)

    # Clean any stray hand/arm silhouette left sticking out left of trousers (x=32..42, y=166..186)
    for y in range(166, 186):
        for x in range(32, 42):
            r, g, b, a = px[x, y]
            if a > 0 and not (b > r + 14):
                px[x, y] = (0, 0, 0, 0)
        if px[45, y][3] > 128 and px[42, y][3] == 0:
            px[42, y] = outline
            px[43, y] = outline

    # Clean any stray arm outline below y=171 in front of trousers
    for y in range(171, 190):
        for x in range(42, 62):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            if is_skin_pixel(r, g, b) or (r > 100 and r > b + 18):
                px[x, y] = pants


def draw_smile_on_face(frame: Image.Image, cx: int, cy: int, open_grin: bool = False):
    """Draw a crisp cute pixel smile & soft rosy cheeks right on the character's mouth."""
    px = frame.load()
    line_col = (146, 76, 64, 255)
    mouth_fill = (218, 114, 108, 255)
    blush = (246, 164, 150, 255)
    skin = (255, 206, 174, 255)

    # Gently clear existing neutral line mouth
    put_block(px, cx - 4, cy - 1, skin, 10, 5)
    # Soft rosy cheeks
    put_block(px, cx - 13, cy - 3, blush, 6, 3)
    put_block(px, cx + 10, cy - 3, blush, 6, 3)

    if open_grin:
        put_block(px, cx - 3, cy - 1, line_col, 9, 2)
        put_block(px, cx - 2, cy + 1, mouth_fill, 7, 3)
        put_block(px, cx, cy + 4, line_col, 3, 2)
    else:
        put_block(px, cx - 3, cy + 1, line_col, 6, 2)
        put_block(px, cx + 3, cy, line_col, 3, 2)


def build_boy_throw(sprites_dir: Path):
    walk = Image.open(sprites_dir / "boy_walk.png").convert("RGBA")
    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    skin_hi = (255, 214, 182, 255)
    skin_mid = (255, 202, 166, 255)
    skin_sh = (236, 168, 148, 255)
    outline = (26, 18, 22, 255)
    sleeve = (41, 30, 34, 255)
    sleeve_sh = (28, 20, 24, 255)

    # Use clean stride/stance bases (frames 6, 7, 0, 1) where near arm is neatly on the left side
    # Frame 0: Wind-up — arm pulled back & up behind shoulder holding bright pixel tennis ball
    f0 = walk.crop((6 * FRAME_W, 0, 7 * FRAME_W, FRAME_H)).copy()
    clean_near_arm_boy(f0)
    draw_smile_on_face(f0, 68, 97, open_grin=False)
    draw_pixel_arm(
        f0, [(45, 130), (26, 128), (17, 104)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.34, radius=5.0, hand_radius=5.8,
    )
    draw_tennis_ball(f0, 15, 95)
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Sidearm/Underhand Whip Swing — arm swinging swiftly forward across waist (face 100% clear!)
    f1 = walk.crop((7 * FRAME_W, 0, 8 * FRAME_W, FRAME_H)).copy()
    clean_near_arm_boy(f1)
    draw_smile_on_face(f1, 68, 97, open_grin=False)
    draw_motion_swoosh(f1, [(22, 142), (32, 152), (46, 156)], (236, 255, 182, 220))
    draw_pixel_arm(
        f1, [(46, 132), (52, 150), (76, 146)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.30, radius=5.0, hand_radius=5.8,
    )
    draw_tennis_ball(f1, 86, 144)
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Release! — athletic stride, arm outstretched forward-up cleanly below/right of face, open hand + burst
    f2 = walk.crop((0 * FRAME_W, 0, 1 * FRAME_W, FRAME_H)).copy()
    clean_near_arm_boy(f2)
    draw_smile_on_face(f2, 68, 97, open_grin=True)
    draw_pixel_arm(
        f2, [(47, 132), (76, 126), (104, 114)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.28, radius=5.0, hand_radius=5.6,
        open_hand=True,
    )
    draw_motion_swoosh(f2, [(113, 106), (119, 110), (115, 118)], (220, 255, 125, 240))
    strip.paste(f2, (2 * FRAME_W, 0), f2)

    # Frame 3: Follow-through — arm relaxed forward-down, proud smile watching the ball fly
    f3 = walk.crop((1 * FRAME_W, 0, 2 * FRAME_W, FRAME_H)).copy()
    clean_near_arm_boy(f3)
    draw_smile_on_face(f3, 68, 97, open_grin=False)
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

    # Use frames 3, 2, 0, 1 where near arm is neatly on the left side (never overlapping front leg!)
    # Frame 0: Wind-up
    f0 = walk.crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H)).copy()
    clean_near_arm_girl(f0)
    draw_smile_on_face(f0, 72, 108, open_grin=False)
    draw_pixel_arm(
        f0, [(46, 144), (24, 140), (16, 118)],
        skin_hi, skin_mid, skin_sh, outline,
        sleeve_color=sleeve, sleeve_sh=sleeve_sh, sleeve_frac=0.32, radius=4.6, hand_radius=5.4,
    )
    draw_tennis_ball(f0, 14, 109)
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Sidearm/Underhand Whip Swing (face 100% clear!)
    f1 = walk.crop((2 * FRAME_W, 0, 3 * FRAME_W, FRAME_H)).copy()
    clean_near_arm_girl(f1)
    draw_smile_on_face(f1, 72, 108, open_grin=False)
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
    clean_near_arm_girl(f2)
    draw_smile_on_face(f2, 72, 108, open_grin=True)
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
    clean_near_arm_girl(f3)
    draw_smile_on_face(f3, 72, 108, open_grin=False)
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
    """4-frame joyful 'Good girl!!' celebration strip for Sean built from genuine HD sprites."""
    idle = Image.open(sprites_dir / "boy_idle.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    eat0 = Image.open(sprites_dir / "boy_eat.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    happy = Image.open(sprites_dir / "boy_happy.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    med3 = Image.open(sprites_dir / "boy_medicine.png").convert("RGBA").crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H))

    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    # Frame 0: Excited open-mouth grin directly on boy_idle (glasses stay 100% razor-sharp!)
    f0 = idle.copy()
    draw_smile_on_face(f0, 64, 96, open_grin=True)
    draw_pixel_sparkle(f0, 104, 62, (255, 224, 102, 255))
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Beaming ^ ^ smile hop + sparkles
    f1 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f1.paste(happy, (0, -3), happy)
    draw_pixel_sparkle(f1, 18, 74, (255, 182, 210, 255))
    draw_pixel_sparkle(f1, 108, 56, (255, 224, 102, 255))
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Official HD beaming ^ ^ THUMBS-UP from boy_medicine frame 3!
    f2 = med3.copy()
    strip.paste(f2, (2 * FRAME_W, 0), f2)

    # Frame 3: Beaming ^ ^ THUMBS-UP joyful bounce + cute pink pixel heart!
    f3 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f3.paste(med3, (0, -3), med3)
    draw_pixel_heart(f3, 102, 42, scale=2)
    draw_pixel_sparkle(f3, 16, 54, (255, 224, 102, 255))
    strip.paste(f3, (3 * FRAME_W, 0), f3)

    out = sprites_dir / "boy_fetch_cheer.png"
    strip.save(out)
    print(f"Saved {out} ({strip.size})")


def build_girl_fetch_cheer(sprites_dir: Path):
    """4-frame joyful 'Good girl!!' celebration strip for Iza built from genuine HD sprites."""
    idle = Image.open(sprites_dir / "girl_idle.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    eat0 = Image.open(sprites_dir / "girl_eat.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    happy = Image.open(sprites_dir / "girl_happy.png").convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
    rel3 = Image.open(sprites_dir / "girl_relief.png").convert("RGBA").crop((3 * FRAME_W, 0, 4 * FRAME_W, FRAME_H))

    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    # Frame 0: Delighted open smile directly on girl_idle (eyes stay 100% razor-sharp!)
    f0 = idle.copy()
    draw_smile_on_face(f0, 64, 106, open_grin=True)
    draw_pixel_sparkle(f0, 106, 72, (255, 224, 102, 255))
    strip.paste(f0, (0, 0), f0)

    # Frame 1: Beaming ^ ^ happy hop + sparkles
    f1 = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    f1.paste(happy, (0, -3), happy)
    draw_pixel_sparkle(f1, 16, 84, (255, 182, 210, 255))
    draw_pixel_sparkle(f1, 108, 68, (255, 224, 102, 255))
    strip.paste(f1, (FRAME_W, 0), f1)

    # Frame 2: Official HD beaming ^ ^ double-hand happy cheer from girl_relief frame 3!
    f2 = rel3.copy()
    strip.paste(f2, (2 * FRAME_W, 0), f2)

    # Frame 3: Beaming ^ ^ double-hand cheer joyful bounce + cute pink pixel heart!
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
