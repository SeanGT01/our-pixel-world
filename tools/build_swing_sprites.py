"""
Build 4-frame front-and-back swinging sprite sheets for Sean (boy_swing.png)
and Iza (girl_swing.png) directly from their native pixel-art sit strips.

Output: 512x264 (4 frames x 128x264) crisp nearest-neighbor pixel art:
  Frame 0: Backswing peak (leaning slightly forward, legs tucked back under seat)
  Frame 1: Mid-swing center (upright seated, dangling legs, bent arms gripping ropes)
  Frame 2: Forward swing (leaning back, happy ^ ^ eyes, sneakers kicking forward)
  Frame 3: High forward peak ("Wheee!", joyful tilted laugh, sneakers kicked high!)
"""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SPRITES_DIR = ROOT / "assets" / "sprites"

FW, FH = 128, 264


def get_skin_palette():
    return {
        "skin": (255, 204, 172, 255),
        "skin_hi": (255, 224, 198, 255),
        "skin_sh": (222, 148, 120, 255),
        "outline": (40, 20, 24, 255),
    }


def draw_pixel_block(px, x, y, w, h, color):
    for yy in range(y, y + h):
        if 0 <= yy < FH:
            for xx in range(x, x + w):
                if 0 <= xx < FW:
                    px[xx, yy] = color


def draw_bent_rope_arm(canvas, side, sh_x, sh_y, elb_x, elb_y, hand_x, hand_y, pal):
    """
    Draw a cute natural bent-elbow pixel-art arm (shoulder -> lower elbow -> raised fist)
    in pure matching warm skin (no extra sleeve blobs!) so the character's real native
    short sleeve on torso_part transitions seamlessly into bare skin upper arm & forearm.
    side: -1 (left) or +1 (right)
    """
    draw = ImageDraw.Draw(canvas)
    outline = pal["outline"]
    skin = pal["skin"]
    skin_hi = pal["skin_hi"]
    skin_sh = pal["skin_sh"]

    def snap(v):
        return int(round(v / 2.0)) * 2

    sx, sy = snap(sh_x), snap(sh_y)
    ex, ey = snap(elb_x), snap(elb_y)
    hx, hy = snap(hand_x), snap(hand_y)

    def draw_capsule(x0, y0, x1, y1, r, col):
        steps = max(abs(x1 - x0), abs(y1 - y0), 2)
        for i in range(0, steps + 1, 2):
            t = i / steps
            cx = snap(x0 + (x1 - x0) * t)
            cy = snap(y0 + (y1 - y0) * t)
            # Rounded pixel octagon instead of harsh square box
            draw.rectangle([cx - r + 2, cy - r, cx + r - 3, cy + r - 1], fill=col)
            draw.rectangle([cx - r, cy - r + 2, cx + r - 1, cy + r - 3], fill=col)

    # 1. Outer crisp pixel outline for upper arm, elbow, forearm & fist
    draw_capsule(sx, sy, ex, ey, 7, outline)
    draw_capsule(ex, ey, hx, hy, 7, outline)
    draw.rectangle([hx - 6, hy - 8, hx + 5, hy + 7], fill=outline)
    draw.rectangle([hx - 8, hy - 6, hx + 7, hy + 5], fill=outline)

    # 2. Pure matching bare skin from upper arm -> elbow -> forearm (zero sleeve remnants!)
    draw_capsule(sx, sy, ex, ey, 5, skin_sh)
    draw_capsule(sx - side * 1, sy - 1, ex - side * 1, ey - 1, 4, skin)

    draw_capsule(ex, ey, hx, hy, 5, skin_sh)
    draw_capsule(ex - side * 1, ey - 2, hx - side * 1, hy - 2, 4, skin)

    # Smooth skin highlight along inner upper forearm curve
    mid_eh_x = snap((ex + hx) * 0.5 - side * 1)
    mid_eh_y = snap((ey + hy) * 0.5 - 2)
    draw.rectangle([mid_eh_x - 2, mid_eh_y - 2, mid_eh_x + 1, mid_eh_y + 1], fill=skin_hi)

    # 3. Cute rounded pixel fist gripping the rope
    draw.rectangle([hx - 6, hy - 6, hx + 5, hy + 5], fill=skin)
    draw.rectangle([hx - 4, hy + 2, hx + 5, hy + 5], fill=skin_sh)
    draw.rectangle([hx - 4, hy - 6, hx + 3, hy - 3], fill=skin_hi)
    # Subtle knuckle crease on outer edge gripping the rope
    fx = hx + side * 2
    draw.rectangle([fx - 2, hy - 2, fx + 1, hy + 1], fill=skin_sh)


def extract_clean_torso(frame0, is_boy):
    """
    Extract the spotless torso from Frame 0 (which has no folded arms over the waist)
    and completely remove the outer hanging arms cleanly with zero leftover outlines.
    """
    torso = frame0.copy()
    px = torso.load()

    if is_boy:
        # Keep shirt + crossbody bag + shoulders; erase hanging arms outside torso for y >= 158
        for y in range(158, 206):
            for x in range(FW):
                if x < 37 or x > 90:
                    px[x, y] = (0, 0, 0, 0)
        # Re-seal crisp 2px side shirt outline so there's never an open edge
        for y in range(160, 198):
            if px[39, y][3] > 20 and px[37, y][3] < 20:
                px[37, y] = (34, 22, 26, 255)
                px[38, y] = (34, 22, 26, 255)
            if px[88, y][3] > 20 and px[90, y][3] < 20:
                px[89, y] = (34, 22, 26, 255)
                px[90, y] = (34, 22, 26, 255)
    else:
        # Keep grey polo + lanyard + blue bag on right; erase outer hanging arms for y >= 158
        for y in range(158, 204):
            for x in range(FW):
                r, g, b, a = px[x, y]
                if a < 20:
                    continue
                is_blue_bag = (b > 95 and b > r + 25 and x >= 82 and y >= 170)
                if (x < 39 or x > 88) and not is_blue_bag:
                    px[x, y] = (0, 0, 0, 0)
        for y in range(160, 196):
            if px[41, y][3] > 20 and px[39, y][3] < 20:
                px[39, y] = (40, 22, 26, 255)
                px[40, y] = (40, 22, 26, 255)
            if px[86, y][3] > 20 and px[88, y][3] < 20:
                px[87, y] = (40, 22, 26, 255)
                px[88, y] = (40, 22, 26, 255)

    return torso


def extract_clean_seated_hips(frame_sit, is_boy):
    """
    Remove any tiny skin or warm hand-outline pixels right at the top of the lap (y=190..208)
    so the seated thighs/knees look 100% spotless.
    """
    im = frame_sit.copy()
    px = im.load()
    pant_col = (34, 24, 28, 255) if is_boy else (42, 32, 36, 255)
    for y in range(190, 210):
        for x in range(34, 94):
            r, g, b, a = px[x, y]
            if a < 20:
                continue
            is_warm_hand = (r > 105 and (r - b) > 22)
            if is_warm_hand:
                px[x, y] = pant_col
    return im


def paint_windswept_hair(head_img, is_boy, breeze_level):
    """
    Smoothly deform ONLY hair pixels using continuous inverse-mapping so there
    are ZERO gaps, ZERO spiky artifacts, ZERO ear/face distortion, and 100%
    native pixel-art shading/outlines!

    breeze_level:
      -1 = backswing (hair gently tucks slightly inward/downward, subtle crown settle)
       0 = center (untouched native hair)
       1 = forward swoop (Iza's bob billows softly outward & up; Sean's curls lift gently)
       2 = high forward peak (lush floating wavy bob flare & lively windswept crown curls!)
    """
    if breeze_level == 0:
        return head_img

    import math

    w, h = head_img.size
    src_px = head_img.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dst_px = out.load()

    def is_skin_pixel(col):
        r, g, b, a = col
        if a < 20:
            return False
        # Matches warm face/ear/cheek skin + sclera whites (distinct from dark brown/black hair)
        is_peach = (r > 165 and g > 102 and (r - b) > 16)
        is_bright_eye = (r > 200 and g > 195 and b > 195)
        return is_peach or is_bright_eye

    # Pre-build a protected face+ears mask (any skin pixel + 2px immediate ear outline)
    protected = [[False] * h for _ in range(w)]
    for y in range(72, min(h, 138)):
        for x in range(28, min(w, 102)):
            if is_skin_pixel(src_px[x, y]):
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            protected[nx][ny] = True

    cx = 64.0
    for y in range(h):
        for x in range(w):
            dx_from_c = x - cx
            side = -1.0 if dx_from_c < 0 else (1.0 if dx_from_c > 0 else 0.0)
            abs_dx = abs(dx_from_c)

            off_x = 0.0
            off_y = 0.0

            if is_boy:
                if y < 74:
                    wt = max(0.0, min(1.0, (74.0 - y) / 38.0)) ** 1.35
                    wave = math.sin(x * 0.14 + breeze_level * 1.1)
                    if breeze_level == -1:
                        off_y = 1.6 * wt
                        off_x = -side * 0.8 * wt
                    else:
                        amp = 1.0 if breeze_level == 1 else 1.75
                        off_y = -(2.4 * amp * wt + 1.0 * amp * wt * wave)
                        off_x = side * (1.8 * amp * wt) + 1.2 * amp * wt * wave
                elif abs_dx > 36 and y < 98:
                    wx = max(0.0, min(1.0, (abs_dx - 36.0) / 16.0))
                    wy = max(0.0, min(1.0, (98.0 - y) / 24.0))
                    w_side = wx * wy
                    if breeze_level > 0:
                        amp = 1.0 if breeze_level == 1 else 1.65
                        off_x = side * 2.5 * amp * w_side
                        off_y = -1.6 * amp * w_side
            else:
                # Iza: protect face AND both ears (her ear reaches x=97 on right side at y=98..116!)
                # Start side-bob billowing safely outside the ear line (left x<38, right x>98 at ear height,
                # and smoothly widening below ear level y>=116 so her full lower bob flows cleanly!)
                in_ear_band = (92 <= y <= 118)
                min_edge = (34.0 if side > 0 else 28.0) if in_ear_band else 26.0
                if y >= 74 and abs_dx > min_edge:
                    wx = max(0.0, min(1.0, (abs_dx - min_edge) / 16.0)) ** 1.15
                    wy = max(0.0, min(1.0, (y - 74.0) / 50.0)) ** 1.25
                    w_bob = wx * wy
                    wave = math.sin(y * 0.13) * 0.35 + 0.65

                    if breeze_level == -1:
                        off_x = -side * 2.8 * w_bob
                        off_y = 1.8 * w_bob
                    elif breeze_level == 1:
                        off_x = side * (6.2 * w_bob * wave + 1.8 * wx * wy)
                        off_y = -(3.4 * w_bob)
                    elif breeze_level == 2:
                        off_x = side * (10.2 * w_bob * wave + 2.2 * wx * wy)
                        off_y = -(6.6 * w_bob)
                elif y < 74:
                    wt = max(0.0, min(1.0, (74.0 - y) / 26.0)) ** 1.5
                    if breeze_level == -1:
                        off_y = 1.2 * wt
                    elif breeze_level == 1:
                        off_y = -1.5 * wt
                        off_x = side * 1.2 * wt
                    elif breeze_level == 2:
                        off_y = -2.6 * wt
                        off_x = side * 2.2 * wt

            sx = int(round((x - off_x) / 2.0)) * 2 + (x % 2)
            sy = int(round((y - off_y) / 2.0)) * 2 + (y % 2)
            if 0 <= sx < w and 0 <= sy < h:
                # Never stretch a face/ear skin pixel outward into the hair region!
                if (abs(off_x) > 0.5 or abs(off_y) > 0.5) and protected[sx][sy]:
                    dst_px[x, y] = src_px[x, y]
                else:
                    dst_px[x, y] = src_px[sx, sy]

    # Re-stamp ALL protected face & ear pixels (and central face oval) untouched on top
    for y in range(h):
        for x in range(w):
            if protected[x][y] and src_px[x, y][3] > 20:
                dst_px[x, y] = src_px[x, y]
    if is_boy:
        face_crop = head_img.crop((32, 74, 96, 134))
        out.alpha_composite(face_crop, (32, 74))
    else:
        face_crop = head_img.crop((34, 76, 98, 136))
        out.alpha_composite(face_crop, (34, 76))

    return out


def build_character_swing_sheet(src_name, dst_name, is_boy):
    src = Image.open(SPRITES_DIR / src_name).convert("RGBA")
    frames = [src.crop((i * FW, 0, (i + 1) * FW, FH)) for i in range(4)]
    pal = get_skin_palette()

    sleeve_col = (34, 24, 28, 255) if is_boy else (132, 120, 128, 255)
    sleeve_hi = (54, 42, 46, 255) if is_boy else (164, 152, 160, 255)

    clean_torso_full = extract_clean_torso(frames[0], is_boy)
    clean_sit_legs = extract_clean_seated_hips(frames[1], is_boy)

    # Split Y boundaries
    split_head_y = 136 if is_boy else 140
    split_hips_y = 198 if is_boy else 196
    split_knees_y = 228 if is_boy else 228

    torso_part = clean_torso_full.crop((0, split_head_y - 4, FW, split_hips_y + 2))
    thighs_part = clean_sit_legs.crop((0, split_hips_y, FW, split_knees_y))
    shins_part = clean_sit_legs.crop((0, split_knees_y, FW, FH))

    # Frame specs: (head_src_idx, head_dy, torso_dy, elb_dy, hand_y, hand_span, leg_mode, breeze_level)
    specs = [
        (1,  4,  2,  2, 156, 40, "back", -1),  # Frame 0: Backswing peak (tucked legs, gentle back-breeze)
        (1,  0,  0,  0, 154, 42, "mid",   0),  # Frame 1: Mid-swing center (upright, natural hair)
        (2, -2, -2, -2, 148, 44, "fwd",   1),  # Frame 2: Forward swing (happy ^ ^, hair catching breeze!)
        (3, -4, -3, -4, 144, 46, "high",  2),  # Frame 3: High forward peak ("Wheee!", lush wind-blown hair!)
    ]

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))

    for fi, (head_idx, head_dy, torso_dy, elb_dy, hand_y, hand_span, leg_mode, breeze_level) in enumerate(specs):
        canvas = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        head_part = paint_windswept_hair(frames[head_idx].crop((0, 0, FW, split_head_y)), is_boy, breeze_level)

        # 1. Draw lower legs + sneakers according to front/back swing phase!
        if leg_mode == "back":
            # Tucked back under seat: smaller, higher, softly shaded for depth
            new_w = int(round(FW * 0.84))
            new_h = int(round(shins_part.height * 0.64))
            tucked = shins_part.resize((new_w, new_h), Image.Resampling.NEAREST)
            tpx = tucked.load()
            for yy in range(tucked.height):
                for xx in range(tucked.width):
                    r, g, b, a = tpx[xx, yy]
                    if a > 20:
                        tpx[xx, yy] = (int(r * 0.78), int(g * 0.76), int(b * 0.84), a)
            tx = (FW - new_w) // 2
            canvas.alpha_composite(thighs_part, (0, split_hips_y + torso_dy))
            canvas.alpha_composite(tucked, (tx, split_knees_y - 6 + torso_dy))

        elif leg_mode == "mid":
            # Relaxed dangling legs
            canvas.alpha_composite(thighs_part, (0, split_hips_y + torso_dy))
            canvas.alpha_composite(shins_part, (0, split_knees_y + torso_dy))

        elif leg_mode == "fwd":
            # Kicking forward toward viewer: sneakers lift UP and appear slightly bigger!
            canvas.alpha_composite(thighs_part, (0, split_hips_y + torso_dy))
            new_w = int(round(FW * 1.10))
            new_h = int(round(shins_part.height * 0.90))
            kicked = shins_part.resize((new_w, new_h), Image.Resampling.NEAREST)
            kx = (FW - new_w) // 2
            canvas.alpha_composite(kicked, (kx, split_knees_y - 10 + torso_dy))

        elif leg_mode == "high":
            # High forward "Wheee!" kick: thighs lift slightly, sneakers pop big & high toward viewer!
            th_h = int(round(thighs_part.height * 0.84))
            lifted_thighs = thighs_part.resize((FW, th_h), Image.Resampling.NEAREST)
            canvas.alpha_composite(lifted_thighs, (0, split_hips_y - 2 + torso_dy))

            new_w = int(round(FW * 1.18))
            new_h = int(round(shins_part.height * 0.86))
            kicked = shins_part.resize((new_w, new_h), Image.Resampling.NEAREST)
            kx = (FW - new_w) // 2
            ky = split_knees_y - 18 + torso_dy
            canvas.alpha_composite(kicked, (kx, ky))

            # Subtle crisp bright toe highlight on lifted sneakers
            cpx = canvas.load()
            sole_y = min(FH - 4, ky + new_h - 4)
            for sx_off in (-18, 12):
                bx = 64 + sx_off
                draw_pixel_block(cpx, bx, sole_y - 2, 10, 2, (238, 232, 240, 255))

        # 2. Draw natural bent-elbow arms in pure matching warm skin (no sleeve remnants!)
        sh_y = (154 if is_boy else 156) + torso_dy
        elb_y = (174 if is_boy else 174) + torso_dy + elb_dy
        draw_bent_rope_arm(canvas, -1, 40, sh_y, 28, elb_y, 64 - hand_span, hand_y, pal)
        draw_bent_rope_arm(canvas,  1, 88, sh_y, 100, elb_y, 64 + hand_span, hand_y, pal)

        # 3. Clean torso + crisp native head layered on top
        canvas.alpha_composite(torso_part, (0, split_head_y - 4 + torso_dy))
        canvas.alpha_composite(head_part, (0, max(0, head_dy)))

        sheet.paste(canvas, (fi * FW, 0))

    out_path = SPRITES_DIR / dst_name
    sheet.save(out_path)
    print(f"Saved {out_path} ({sheet.size})")


if __name__ == "__main__":
    build_character_swing_sheet("boy_sit.png", "boy_swing.png", is_boy=True)
    build_character_swing_sheet("girl_sit.png", "girl_swing.png", is_boy=False)
