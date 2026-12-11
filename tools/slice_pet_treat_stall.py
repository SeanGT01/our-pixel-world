"""
Slice Nano Banana's 1x4 Pet Treats Stall sprite sheet into:
  1. assets/sprites/pet_treat_stall.png (1024x256 = 4 x 256x256 frames)
     - Frame 0: Idle 1 (warm smile holding bone)
     - Frame 1: Idle 2 (cute head tilt + ponytail sway + wiggling bone)
     - Frame 2: Feed Reaction 1 (reaching forward offering treat!)
     - Frame 3: Feed Reaction 2 (joyful ^ ^ cheering with both hands up!)
  2. assets/sprites/pet_treat_stall_blink.png (512x256 = 2 x 256x256 frames)
     - Natural blinking eyelids for BOTH Idle Frame 0 and Idle Frame 1!
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC_PATH = Path(
    r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\pet_treats_stall_sheet_1796967809968.jpg"
)
OUT_MAIN = ROOT / "assets" / "sprites" / "pet_treat_stall.png"
OUT_BLINK = ROOT / "assets" / "sprites" / "pet_treat_stall_blink.png"

FW, FH = 256, 256


def is_magenta_bg(r, g, b):
    # Pure magenta has high R & high B and low G; coral/pink heart treats have low B (<145)
    return r > 170 and b > 170 and g < 115 and (r - g) > 80 and (b - g) > 80


def chroma_key_floodfill(im):
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = [[False] * h for _ in range(w)]
    q = deque()

    # Seed borders
    for x in range(w):
        for y in (0, h - 1):
            if is_magenta_bg(*px[x, y][:3]):
                visited[x][y] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[x][y] and is_magenta_bg(*px[x, y][:3]):
                visited[x][y] = True
                q.append((x, y))

    # Seed interior pure-magenta window pockets behind the vendor girl & between posts
    for y in range(h):
        for x in range(w):
            if not visited[x][y]:
                r, g, b, _ = px[x, y]
                if r > 205 and b > 205 and g < 65:
                    visited[x][y] = True
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[nx][ny]:
                if is_magenta_bg(*px[nx, ny][:3]):
                    visited[nx][ny] = True
                    q.append((nx, ny))

    # 3-pass strong magenta/pink JPEG halo removal & outline despill on edge pixels
    for _ in range(3):
        to_clear = []
        to_despill = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                # Check 8-connected neighbors for transparency
                near_trans = False
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        if (dx != 0 or dy != 0) and px[x + dx, y + dy][3] == 0:
                            near_trans = True
                            break
                    if near_trans:
                        break
                if not near_trans:
                    continue

                # Magenta/pink JPEG halo has BOTH high R and high B relative to G (unlike red hearts where B << R!)
                is_purple_pink = (b > g + 16) and (r > g + 16) and (b >= r - 55)
                if not is_purple_pink:
                    continue

                chroma = min(r, b) - g
                if chroma > 42 and (r > 105 or b > 105):
                    # Bright/medium pink-magenta halo pixel -> remove cleanly
                    to_clear.append((x, y))
                else:
                    # Dark outline tinted purplish-pink -> neutralize cleanly to warm dark outline brown
                    nr = max(28, min(78, int(g * 1.15 + 16)))
                    ng = max(16, min(52, int(g * 0.95 + 6)))
                    nb = max(16, min(48, int(g * 0.90 + 4)))
                    to_despill.append((x, y, (nr, ng, nb, 255)))

        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_despill:
            px[x, y] = col

    # Final global magenta-despill pass across EVERY pixel (catches tiny enclosed pockets
    # like vendor neck, fingers/counter gap, and awning/banner creases with zero collateral damage!)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            # Check unmistakable magenta/purple spill (high R & high B vs G; coral-red hearts have low B!)
            if b > g + 24 and r > g + 24 and b >= r - 48:
                chroma = min(r, b) - g
                near_trans = False
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                            near_trans = True
                            break
                    if near_trans:
                        break
                if chroma > 58 and near_trans:
                    px[x, y] = (0, 0, 0, 0)
                elif chroma > 55 and g < 95:
                    # Enclosed bright/medium magenta pocket between outlines (e.g. neck / fingers) -> warm dark outline
                    px[x, y] = (50, 24, 22, 255)
                else:
                    # Any purple-pink tint on skin/hair/wood outline -> remove blue-magenta spike cleanly
                    nb = max(16, min(b, g - 2 if g >= 20 else g))
                    nr = max(28, min(r, int(g * 1.25 + 28)))
                    px[x, y] = (nr, g, nb, 255)

    return rgba


def clean_vendor_magenta_specks(frame_im):
    """Tighter post-resize pass strictly on the vendor's neck/arms/hands for zero subtle pink tint."""
    im = frame_im.copy()
    px = im.load()
    for y in range(134, 190):
        for x in range(96, 152):
            r, g, b, a = px[x, y]
            if a < 20:
                continue
            # Catch even subtle pinkish-lavender JPEG bleed on skin/fingertip edges (b noticeably above g!)
            if b > g + 10 and r > g + 14 and b >= r - 75:
                nb = max(16, min(b, g - 4 if g >= 24 else g))
                px[x, y] = (r, g, nb, 255)
    return im


def find_four_spans(rgba):
    w, h = rgba.size
    px = rgba.load()
    col_has = []
    for x in range(w):
        cnt = 0
        for y in range(h):
            if px[x, y][3] > 20:
                cnt += 1
        col_has.append(cnt >= 16)

    spans = []
    in_span = False
    start = 0
    for x, has in enumerate(col_has):
        if has and not in_span:
            in_span = True
            start = x
        elif not has and in_span:
            in_span = False
            if x - start > 100:
                spans.append((start, x))
    if in_span and w - start > 100:
        spans.append((start, w))
    return spans


def customize_stall_signage(frame_im):
    """
    Apply user's custom stall signage edits cleanly across every frame:
      1. Remove the two paw prints on left & right ends of the roof bone sign.
      2. Remove the large paw print on the front wooden counter panel.
      3. Replace the paw print on the hanging left banner with crisp pixel-art '₱20'.
    """
    im = frame_im.copy()
    px = im.load()

    # 1. Completely erase left & right paw prints (including all soft anti-aliased halo rings!)
    #    on the roof bone sign, keeping ONLY the dark outer bone border & inner warm cream shading.
    bone_cream = px[58, 39]
    bone_shade = px[58, 63]
    for (x0, x1) in ((44, 72), (184, 212)):
        for y in range(40, 64):
            t = max(0.0, min(1.0, (y - 40) / 23.0))
            fill_col = (
                int(round(bone_cream[0] + (bone_shade[0] - bone_cream[0]) * t * 0.35)),
                int(round(bone_cream[1] + (bone_shade[1] - bone_cream[1]) * t * 0.35)),
                int(round(bone_cream[2] + (bone_shade[2] - bone_cream[2]) * t * 0.35)),
                255,
            )
            for x in range(x0, x1 + 1):
                r, g, b, a = px[x, y]
                if a < 200:
                    continue
                # Preserve the curved outer bone outline on the far left/right rims only
                on_outer_rim = (x <= 46 and (y <= 43 or y >= 47)) or (x >= 210 and (y <= 43 or y >= 47))
                is_dark_rim = (r < 120 and g < 72 and b < 58)
                if on_outer_rim and is_dark_rim:
                    continue
                # Also preserve the dark vertical rim right at x=44..45 or x=211..212
                if (x <= 45 or x >= 211) and r < 180:
                    continue
                px[x, y] = fill_col

    # 2. Erase the large center paw on the front wooden counter panel (x=110..145, y=211..242)
    #    Smoothly replicate the authentic wood shading from the clean top/bottom edges of the panel
    top_row = [px[x, 210] for x in range(110, 146)]
    bot_row = [px[x, 243] for x in range(110, 146)]
    for y in range(211, 243):
        t = (y - 210) / 33.0
        for i, x in enumerate(range(110, 146)):
            tr, tg, tb, _ = top_row[i]
            br, bg, bb, _ = bot_row[i]
            # Subtle vertical wood grain variation so the panel looks naturally hand-painted
            grain = -4 if (x in (118, 128, 137) and (y % 4 != 0)) else (3 if x in (114, 123, 133) else 0)
            r = max(0, min(255, int(round(tr + (br - tr) * t)) + grain))
            g = max(0, min(255, int(round(tg + (bg - tg) * t)) + grain))
            b = max(0, min(255, int(round(tb + (bb - tb) * t)) + grain))
            px[x, y] = (r, g, b, 255)

    # 3. Clear the paw print on the hanging left banner (x=34..54, y=117..139) & paint crisp '₱20'
    banner_top = [px[x, 114] for x in range(34, 55)]
    banner_bot = [px[x, 140] for x in range(34, 55)]
    for y in range(116, 140):
        t = (y - 114) / 26.0
        for i, x in enumerate(range(34, 55)):
            tr, tg, tb, _ = banner_top[i]
            br, bg, bb, _ = banner_bot[i]
            px[x, y] = (
                int(round(tr + (br - tr) * t)),
                int(round(tg + (bg - tg) * t)),
                int(round(tb + (bb - tb) * t)),
                255,
            )

    # Crisp dark-brown pixel glyphs matching 'PET TREATS' lettering (#6e2f22 + soft drop shadow)
    glyph_p = [
        ".####.",
        ".##.##",
        "######",
        ".##.##",
        "######",
        ".##...",
        ".##...",
        ".##...",
        ".##...",
    ]
    glyph_2 = [
        ".###.",
        "##.##",
        "...##",
        "..##.",
        ".##..",
        "##...",
        "##...",
        "#####",
        "#####",
    ]
    glyph_0 = [
        ".###.",
        "##.##",
        "##.##",
        "##.##",
        "##.##",
        "##.##",
        "##.##",
        "##.##",
        ".###.",
    ]

    ink = (104, 42, 32, 255)
    ink_hi = (142, 66, 48, 255)
    # Total width: 6 + 1 + 5 + 1 + 5 = 18px -> centered at x = 36..53 inside banner x = 34..54!
    start_y = 123
    placements = [(36, glyph_p), (43, glyph_2), (49, glyph_0)]
    for gx, rows in placements:
        for ry, row in enumerate(rows):
            for rx, ch in enumerate(row):
                if ch == "#":
                    # Subtle top pixel highlight on row 0, bold rich dark brown everywhere else
                    px[gx + rx, start_y + ry] = ink_hi if ry == 0 else ink

    return im


def rest_idle_right_arm(frame_im):
    """
    For Idle Frames 0 & 1: cleanly remove the raised bone biscuit & raised forearm
    (leaving transparent stall window) and mirror her native resting left arm onto
    her right side so BOTH hands rest naturally down behind/on the counter when idle!
    """
    im = frame_im.copy()
    px = im.load()

    # 1. Save a clean copy of the foreground heart-treats crate (x=76..111, y=165..190)
    #    so it stays crisply IN FRONT of her lowered arm!
    crate_box = (76, 165, 111, 190)
    crate_fg = frame_im.crop(crate_box)

    # 2. Erase the raised bone + raised forearm in the open stall window (x=72..109, y=124..167)
    #    Keep her hair locks near x>=98, y<=148 and left wooden post / glass jar untouched!
    for y in range(124, 168):
        for x in range(72, 110):
            # Preserve dark brown hair/head outline on the top-right corner of this box
            if y <= 148 and x >= 98:
                continue
            # Preserve wooden left stall post & glass jar on far left
            if x <= 74:
                continue
            if x <= 83 and y >= 150:
                continue
            # Preserve right top corner of her cream sleeve attached to shoulder (x>=106, y>=150)
            if x >= 106 and y >= 150:
                continue
            px[x, y] = (0, 0, 0, 0)

    # Also clear the tiny forearm/elbow elbow-crease pixels just inside x=104..109, y=156..168
    for y in range(156, 169):
        for x in range(100, 108):
            px[x, y] = (0, 0, 0, 0)

    # 3. Extract her native resting left arm (viewer's right: x=132..149, y=150..187),
    #    mirror it horizontally, and place cleanly at her right shoulder (viewer's left)!
    left_arm = frame_im.crop((133, 149, 149, 187))
    # Remove any stray chalkboard/shelf pixels on the far right bottom corner of left_arm
    lpx = left_arm.load()
    for yy in range(left_arm.height):
        for xx in range(left_arm.width):
            if xx >= 13 and yy >= 24:
                r, g, b, a = lpx[xx, yy]
                # Keep only skin/outline of her fingers; clear dark slate chalkboard pixels
                is_skin = (r > 185 and g > 125 and (r - b) > 25)
                if not is_skin and a > 20 and r < 110 and g < 95 and b < 95:
                    lpx[xx, yy] = (0, 0, 0, 0)

    mirrored_arm = left_arm.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    # Composite mirrored resting arm cleanly onto her right shoulder (x=96..112, y=149..187)
    im.alpha_composite(mirrored_arm, (96, 149))

    # 4. Re-stamp the red heart-treats crate cleanly in front (only non-transparent crate pixels!)
    im.alpha_composite(crate_fg, (crate_box[0], crate_box[1]))

    # Re-stamp her apron edge & torso center (x=109..135, y=148..187) so apron strap overlaps sleeve cleanly
    torso_core = frame_im.crop((109, 148, 135, 187))
    im.alpha_composite(torso_core, (109, 148))

    # 5. Clean any tiny disconnected floating specks left inside the open stall window (x=76..105, y=126..164)
    px2 = im.load()
    seen = set()
    for y in range(126, 165):
        for x in range(76, 106):
            if px2[x, y][3] > 20 and (x, y) not in seen:
                comp = []
                q = deque([(x, y)])
                seen.add((x, y))
                touches_border = False
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    if cx <= 76 or cx >= 105 or cy <= 126 or cy >= 164:
                        touches_border = True
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 76 <= nx <= 105 and 126 <= ny <= 164 and (nx, ny) not in seen and px2[nx, ny][3] > 20:
                            seen.add((nx, ny))
                            q.append((nx, ny))
                if not touches_border and len(comp) <= 24:
                    for cx, cy in comp:
                        px2[cx, cy] = (0, 0, 0, 0)

    return im


def make_blink_frame(frame_im, frame_idx):
    """
    Create a spotless natural-blink version of Idle Frame 0 or Idle Frame 1
    using the exact mapped eye coordinates so her bangs and hair stay 100% untouched!
    """
    im = frame_im.copy()
    px = im.load()

    # Exact eye rectangles (x0, y0, x1, y1, lid_y) mapped from pet_treat_stall.png
    if frame_idx == 0:
        eyes = [
            (110, 127, 115, 135, 132),  # Left eye
            (125, 127, 131, 135, 132),  # Right eye
        ]
    else:
        eyes = [
            (109, 125, 115, 133, 130),  # Left eye (head tilted slightly left)
            (125, 127, 131, 135, 132),  # Right eye
        ]

    # Sample warm cheek/bridge skin right between her eyes (x=118..122, y=130..134)
    samples = [px[x, y] for y in range(130, 135) for x in range(118, 123) if px[x, y][3] > 200]
    skin_col = (
        sum(c[0] for c in samples) // len(samples),
        sum(c[1] for c in samples) // len(samples),
        sum(c[2] for c in samples) // len(samples),
        255,
    )
    lid_col = (54, 24, 22, 255)
    lid_soft = (148, 92, 76, 255)

    for (x0, y0, x1, y1, lid_y) in eyes:
        # Cleanly fill only the open eye pixels with matching warm face skin
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px[x, y] = skin_col

        # Paint a cute natural gentle curved closed eyelid!
        for x in range(x0, x1 + 1):
            is_corner = (x == x0 or x == x1)
            yy = lid_y - (1 if is_corner else 0)
            px[x, yy] = lid_col
            if not is_corner and yy + 1 <= y1:
                px[x, yy + 1] = lid_soft

    return im


def main():
    raw = Image.open(SRC_PATH)
    print(f"Loaded {SRC_PATH.name}: {raw.size}")
    keyed = chroma_key_floodfill(raw)
    spans = find_four_spans(keyed)
    print(f"Detected {len(spans)} spans: {spans}")
    assert len(spans) == 4, f"Expected 4 frames, got {len(spans)}"

    crops, bboxes = [], []
    for x0, x1 in spans:
        sub = keyed.crop((x0, 0, x1, keyed.height))
        bb = sub.getbbox()
        crops.append(sub)
        bboxes.append(bb)
        print(f"  span [{x0}..{x1}] -> bbox={bb} (w={bb[2]-bb[0]}, h={bb[3]-bb[1]})")

    # Fit stall cleanly into 256x256 with bottom flush at y=256 and max width 248
    ref_w = max(bb[2] - bb[0] for bb in bboxes)
    ref_h = max(bb[3] - bb[1] for bb in bboxes)
    scale = min(248.0 / ref_w, 248.0 / ref_h)
    print(f"Uniform scale = {scale:.4f} (ref={ref_w}x{ref_h})")

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    frames_out = []

    for fi, (sub, bb) in enumerate(zip(crops, bboxes)):
        tight = sub.crop(bb)
        nw = max(1, int(round(tight.width * scale)))
        nh = max(1, int(round(tight.height * scale)))
        resized = tight.resize((nw, nh), Image.Resampling.NEAREST)

        frame = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
        px_x = (FW - nw) // 2
        px_y = FH - nh  # Flush to ground baseline!
        frame.alpha_composite(resized, (px_x, px_y))
        frame = customize_stall_signage(frame)
        if fi in (0, 1):
            frame = rest_idle_right_arm(frame)
        frame = clean_vendor_magenta_specks(frame)
        sheet.paste(frame, (fi * FW, 0))
        frames_out.append(frame)
        print(f"  Placed frame {fi}: ({nw}x{nh}) at x={px_x}, y={px_y}..{FH}")

    OUT_MAIN.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_MAIN)
    print(f"Saved {OUT_MAIN} ({sheet.size})")

    # Build 2-frame blink sheet for Idle Frame 0 & Idle Frame 1!
    blink_sheet = Image.new("RGBA", (FW * 2, FH), (0, 0, 0, 0))
    b0 = make_blink_frame(frames_out[0], 0)
    b1 = make_blink_frame(frames_out[1], 1)
    blink_sheet.paste(b0, (0, 0))
    blink_sheet.paste(b1, (FW, 0))
    blink_sheet.save(OUT_BLINK)
    print(f"Saved {OUT_BLINK} ({blink_sheet.size})")


if __name__ == "__main__":
    main()
