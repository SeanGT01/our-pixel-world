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


def draw_bent_rope_arm(canvas, side, sh_x, sh_y, elb_x, elb_y, hand_x, hand_y, sleeve_col, sleeve_hi, pal):
    """
    Draw a cute natural bent-elbow pixel-art arm (shoulder -> lower elbow -> raised fist)
    gripping the swing rope cleanly, snapped to a 2px pixel grid with smooth rounded corners.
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

    # 1. Outer crisp pixel outline
    draw_capsule(sx, sy, ex, ey, 8, outline)
    draw_capsule(ex, ey, hx, hy, 7, outline)
    # Rounded fist outline
    draw.rectangle([hx - 6, hy - 8, hx + 5, hy + 7], fill=outline)
    draw.rectangle([hx - 8, hy - 6, hx + 7, hy + 5], fill=outline)

    # 2. Upper arm sleeve
    mid_se_x = snap((sx + ex) * 0.52)
    mid_se_y = snap((sy + ey) * 0.52)
    draw_capsule(sx, sy, ex, ey, 5, skin_sh)
    draw_capsule(sx, sy, mid_se_x, mid_se_y, 6, sleeve_col)
    draw_capsule(sx, sy - 2, mid_se_x, mid_se_y - 2, 4, sleeve_hi)

    # 3. Forearm rising from elbow up to the rope grip
    draw_capsule(ex, ey, hx, hy, 5, skin_sh)
    draw_capsule(ex - side * 1, ey - 2, hx - side * 1, hy - 2, 4, skin)

    # 4. Cute rounded pixel fist gripping the rope
    draw.rectangle([hx - 6, hy - 6, hx + 5, hy + 5], fill=skin)
    draw.rectangle([hx - 4, hy + 2, hx + 5, hy + 5], fill=skin_sh)
    draw.rectangle([hx - 4, hy - 6, hx + 3, hy - 3], fill=skin_hi)
    # Knuckle/finger line on outer edge gripping the rope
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

    # Frame specs: (head_src_idx, head_dy, torso_dy, elb_dy, hand_y, hand_span, leg_mode)
    specs = [
        (1,  4,  2,  2, 156, 40, "back"),  # Frame 0: Backswing peak (leaning forward, legs tucked back)
        (1,  0,  0,  0, 154, 42, "mid"),   # Frame 1: Mid-swing center (upright, dangling feet)
        (2, -2, -2, -2, 148, 44, "fwd"),   # Frame 2: Forward swing (happy ^ ^, kicking feet forward!)
        (3, -4, -3, -4, 144, 46, "high"),  # Frame 3: High forward peak ("Wheee!", joyful tilt + high kick!)
    ]

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))

    for fi, (head_idx, head_dy, torso_dy, elb_dy, hand_y, hand_span, leg_mode) in enumerate(specs):
        canvas = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        head_part = frames[head_idx].crop((0, 0, FW, split_head_y))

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

        # 2. Draw natural bent-elbow arms reaching out & UP to grip the swing ropes!
        sh_y = (152 if is_boy else 154) + torso_dy
        elb_y = (174 if is_boy else 174) + torso_dy + elb_dy
        draw_bent_rope_arm(canvas, -1, 40, sh_y, 28, elb_y, 64 - hand_span, hand_y, sleeve_col, sleeve_hi, pal)
        draw_bent_rope_arm(canvas,  1, 88, sh_y, 100, elb_y, 64 + hand_span, hand_y, sleeve_col, sleeve_hi, pal)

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
