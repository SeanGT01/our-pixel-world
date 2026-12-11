"""Generate crisp 1x4 back-view watching-fireworks + tail-wagging pixel-art sprites
for Cloud (cat), Chope (brown dog), and Panda (black-white-tan dog), matching the
exact palettes, proportions, and 2x pixel-art outlines of cat_sit.png, chope_sit.png,
and panda_sit.png.
"""
from PIL import Image


def add_outline(grid, w, h, outline_col):
    """Add crisp 1px 4-connected dark pixel outline around opaque pixels."""
    out = [row[:] for row in grid]
    for y in range(h):
        for x in range(w):
            if grid[y][x] is not None:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and grid[ny][nx] is not None:
                    out[y][x] = outline_col
                    break
    return out


def composite_layer(base, top, w, h):
    for y in range(h):
        for x in range(w):
            if top[y][x] is not None:
                base[y][x] = top[y][x]


def fill_ellipse(grid, w, h, cx, cy, rx, ry, col):
    for y in range(max(0, int(cy - ry - 1)), min(h, int(cy + ry + 2))):
        for x in range(max(0, int(cx - rx - 1)), min(w, int(cx + rx + 2))):
            dx = (x - cx) / rx
            dy = (y - cy) / ry
            if dx * dx + dy * dy <= 1.0:
                grid[y][x] = col


def draw_curved_tail(grid, w, h, points, radii, color_fn):
    """Draw a fluffy pixel tail along quadratic Bezier control points."""
    steps = 22
    p0, p1, p2 = points
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]
        y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
        # Slightly fuller in the middle-upper plume, tapered softly at tip
        mid_boost = 1.0 + 0.25 * (4 * t * (1 - t))
        r = (radii[0] * (1 - t) + radii[1] * t) * mid_boost
        col = color_fn(t)
        fill_ellipse(grid, w, h, x, y, r, r, col)


def grid_to_img(grid, w, h, scale=2):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for y in range(h):
        for x in range(w):
            c = grid[y][x]
            if c is not None:
                px[x, y] = c
    return im.resize((w * scale, h * scale), Image.NEAREST)


def make_cloud_back():
    """Cloud: fluffy cream-white & dark-brown-point Ragdoll cat (4 frames of 80x72)."""
    gw, gh = 40, 36  # x2 -> 80x72
    OUT = (46, 30, 28, 255)
    CREAM_HI = (244, 228, 216, 255)
    CREAM = (230, 208, 194, 255)
    CREAM_MID = (204, 178, 164, 255)
    CREAM_SH = (172, 144, 132, 255)
    DARK_HI = (118, 96, 88, 255)
    DARK = (86, 66, 62, 255)
    DARK_SH = (62, 46, 44, 255)

    # 4 graceful cat tail sway poses (staying gracefully behind lower back/sides!)
    tail_poses = [
        ((20, 32), (12, 31), (8, 24)),   # Frame 0: curved left
        ((20, 32), (16, 29), (15, 23)),  # Frame 1: lifted center-left
        ((20, 32), (28, 31), (32, 24)),  # Frame 2: curved right
        ((20, 32), (24, 29), (25, 23)),  # Frame 3: lifted center-right
    ]
    ear_lifts = [0, -1, 0, 0]

    sheet = Image.new("RGBA", (gw * 2 * 4, gh * 2), (0, 0, 0, 0))
    for f in range(4):
        body = [[None] * gw for _ in range(gh)]
        dy_ear = ear_lifts[f]

        # 1. Seated fluffy body & haunches (flush on y=34 -> bottom=70..72)
        fill_ellipse(body, gw, gh, 20, 27.5, 8.8, 6.8, CREAM)
        fill_ellipse(body, gw, gh, 14.0, 30.2, 3.4, 3.4, CREAM_MID)
        fill_ellipse(body, gw, gh, 26.0, 30.2, 3.4, 3.4, CREAM_MID)
        fill_ellipse(body, gw, gh, 20, 25.8, 7.0, 4.4, CREAM_HI)
        for x in range(14, 27):
            body[33][x] = CREAM_SH
            body[34][x] = CREAM_MID
        for tx, ty in ((11, 27), (10, 29), (29, 27), (30, 29), (12, 24), (28, 24)):
            body[ty][tx] = CREAM

        # 2. Fluffy back of head (tilted slightly up gazing at sky!)
        fill_ellipse(body, gw, gh, 20, 16.8, 7.8, 6.2, CREAM)
        fill_ellipse(body, gw, gh, 20, 14.8, 6.2, 4.2, CREAM_HI)
        # Cute cheek fluff tufts
        for tx, ty in ((11, 17), (11, 18), (29, 17), (29, 18), (12, 15), (28, 15)):
            body[ty][tx] = CREAM_HI
        # Soft neck crease shading
        fill_ellipse(body, gw, gh, 20, 21.8, 5.8, 1.4, CREAM_MID)

        # 3. Sleek pointed dark-brown Ragdoll ears (triangular back-view cat ears!)
        for side in (-1, 1):
            base_x = 20 + side * 5
            tri = [
                (0, [side * 1]),
                (1, [0, side * 1]),
                (2, [-side * 1, 0, side * 1, side * 2]),
                (3, [-side * 1, 0, side * 1, side * 2]),
                (4, [-side * 1, 0, side * 1, side * 2, side * 3]),
            ]
            for row, offs in tri:
                ey = 7 + dy_ear + row
                for dx in offs:
                    px = base_x + dx
                    if 0 <= px < gw and 0 <= ey < gh:
                        body[ey][px] = DARK_SH if row == 0 else (DARK_HI if dx == -side * 1 else DARK)

        body = add_outline(body, gw, gh, OUT)

        # 4. Separate outlined fluffy dark-brown plumed tail composited cleanly on top!
        tail = [[None] * gw for _ in range(gh)]
        draw_curved_tail(
            tail, gw, gh, tail_poses[f], (1.7, 2.3),
            lambda t: DARK_SH if t < 0.25 else (DARK if t < 0.72 else DARK_HI),
        )
        tail = add_outline(tail, gw, gh, OUT)
        composite_layer(body, tail, gw, gh)

        frame = grid_to_img(body, gw, gh, scale=2)
        sheet.paste(frame, (f * gw * 2, 0))

    sheet.save("assets/sprites/cat_back_watch.png")
    print("Saved assets/sprites/cat_back_watch.png", sheet.size)


def make_dog_back(out_path, pal):
    """Chope / Panda: cute fluffy back-view sitting puppy looking up at fireworks (4 frames of 112x100)."""
    gw, gh = 56, 50  # x2 -> 112x100
    OUT = pal["out"]
    FUR = pal["fur"]
    FUR_HI = pal["fur_hi"]
    FUR_SH = pal["fur_sh"]
    STRIPE = pal["stripe"]
    RUFF = pal["ruff"]
    EAR = pal["ear"]
    EAR_SH = pal["ear_sh"]
    TAIL_BASE = pal["tail_base"]
    TAIL_TIP = pal["tail_tip"]
    PAW_ACCENT = pal.get("paw_accent", FUR_SH)

    # 4 lively happy puppy tail-wagging poses (wagging briskly behind the lower back/rump!)
    tail_poses = [
        ((28, 43), (18, 42), (13, 33)),  # Frame 0: wag LEFT
        ((28, 43), (24, 39), (23, 31)),  # Frame 1: upright left-center
        ((28, 43), (38, 42), (43, 33)),  # Frame 2: wag RIGHT
        ((28, 43), (32, 39), (33, 31)),  # Frame 3: upright right-center
    ]
    ear_lifts = [0, -1, 0, -1]

    sheet = Image.new("RGBA", (gw * 2 * 4, gh * 2), (0, 0, 0, 0))
    for f in range(4):
        body = [[None] * gw for _ in range(gh)]
        dy_ear = ear_lifts[f]

        # 1. Seated puppy torso & rounded haunches (flush on y=48 -> bottom=98..100)
        fill_ellipse(body, gw, gh, 28, 37.5, 11.8, 10.0, FUR)
        fill_ellipse(body, gw, gh, 28, 35.2, 9.2, 6.8, FUR_HI)
        # Cute rounded back leg haunches
        fill_ellipse(body, gw, gh, 18.8, 42.5, 4.6, 5.0, FUR_SH)
        fill_ellipse(body, gw, gh, 37.2, 42.5, 4.6, 5.0, FUR_SH)
        fill_ellipse(body, gw, gh, 18.8, 41.5, 3.4, 3.6, FUR)
        fill_ellipse(body, gw, gh, 37.2, 41.5, 3.4, 3.6, FUR)
        # Back paw pads peeking out slightly
        fill_ellipse(body, gw, gh, 17.2, 46.5, 3.0, 1.8, PAW_ACCENT)
        fill_ellipse(body, gw, gh, 38.8, 46.5, 3.0, 1.8, PAW_ACCENT)
        for x in range(19, 38):
            body[47][x] = FUR_SH
            body[48][x] = FUR_SH

        # Fluffy neck ruff peeking around shoulders
        if RUFF is not None:
            fill_ellipse(body, gw, gh, 28, 28.5, 10.8, 3.0, RUFF)
            for tx, ty in ((16, 28), (15, 29), (40, 28), (41, 29)):
                body[ty][tx] = RUFF

        # 2. Fluffy back of puppy head (tilted gently up watching fireworks!)
        fill_ellipse(body, gw, gh, 28, 20.5, 10.4, 8.8, FUR)
        fill_ellipse(body, gw, gh, 28, 18.0, 8.4, 5.8, FUR_HI)
        for tx, ty in ((17, 22), (17, 23), (39, 22), (39, 23)):
            body[ty][tx] = FUR_HI

        # Signature cream/white crown stripe running over the top-back of head
        for y in range(12, 23):
            hw = 1 if y < 14 or y > 20 else 2
            for x in range(28 - hw, 28 + hw + 1):
                body[y][x] = STRIPE

        # Subtle neck separation shading under head
        for x in range(21, 36):
            body[28][x] = RUFF if RUFF is not None else FUR_SH

        body = add_outline(body, gw, gh, OUT)

        # 3. Separate outlined floppy puppy ears so they have crisp crease depth against the head!
        ears = [[None] * gw for _ in range(gh)]
        for side in (-1, 1):
            fill_ellipse(ears, gw, gh, 28 + side * 10.4, 16.5 + dy_ear, 4.2, 3.6, EAR)
            fill_ellipse(ears, gw, gh, 28 + side * 12.6, 20.4 + dy_ear, 3.2, 4.1, EAR_SH)
            fill_ellipse(ears, gw, gh, 28 + side * 11.8, 19.4 + dy_ear, 2.3, 2.9, EAR)
        ears = add_outline(ears, gw, gh, OUT)
        composite_layer(body, ears, gw, gh)

        # 4. Separate outlined fluffy wagging tail composited cleanly on top of rump!
        tail = [[None] * gw for _ in range(gh)]
        draw_curved_tail(
            tail, gw, gh, tail_poses[f], (2.1, 3.1),
            lambda t: TAIL_BASE if t < 0.54 else TAIL_TIP,
        )
        tail = add_outline(tail, gw, gh, OUT)
        composite_layer(body, tail, gw, gh)

        frame = grid_to_img(body, gw, gh, scale=2)
        sheet.paste(frame, (f * gw * 2, 0))

    sheet.save(out_path)
    print(f"Saved {out_path}", sheet.size)


if __name__ == "__main__":
    make_cloud_back()

    make_dog_back("assets/sprites/chope_back_watch.png", {
        "out": (74, 37, 28, 255),
        "fur": (236, 174, 117, 255),
        "fur_hi": (246, 196, 144, 255),
        "fur_sh": (206, 138, 84, 255),
        "stripe": (250, 234, 207, 255),
        "ruff": (248, 224, 190, 255),
        "ear": (222, 152, 94, 255),
        "ear_sh": (188, 118, 68, 255),
        "tail_base": (224, 154, 96, 255),
        "tail_tip": (250, 235, 208, 255),
        "paw_accent": (248, 228, 200, 255),
    })

    make_dog_back("assets/sprites/panda_back_watch.png", {
        "out": (18, 10, 20, 255),
        "fur": (74, 74, 78, 255),
        "fur_hi": (98, 98, 104, 255),
        "fur_sh": (50, 50, 56, 255),
        "stripe": (249, 239, 221, 255),
        "ruff": (248, 238, 220, 255),
        "ear": (62, 60, 66, 255),
        "ear_sh": (42, 40, 46, 255),
        "tail_base": (68, 68, 72, 255),
        "tail_tip": (249, 239, 221, 255),
        "paw_accent": (206, 144, 94, 255),
    })
