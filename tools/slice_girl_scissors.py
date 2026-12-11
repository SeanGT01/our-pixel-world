"""Cleanly chroma-key, defringe, head-center align, and slice Iza's Nano Banana
Magic Scissors idle (1x4) and walk (1x4) sprite sheets into 576x264 (4 x 144x264),
matching girl_idle.png & girl_walk.png's exact 228px height and y=264 feet baseline!
Also fixes Walk Frame 3 (index 2) so the scissors are cleanly gripped in her forward hand.
"""
from collections import deque
from PIL import Image

IDLE_SRC = r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_idle_scissors_1796991063458.jpg"
WALK_SRC = r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_walk_scissors_sheet_1796991715655.jpg"
IDLE_DST = "assets/sprites/girl_scissors_idle.png"
WALK_DST = "assets/sprites/girl_scissors_walk.png"


def is_magenta(r, g, b):
    return r > 170 and b > 140 and g < 135 and (r - g) > 55 and (b - g) > 35


def clear_magenta_everywhere(im):
    """Flood-fill outer magenta PLUS interior enclosed magenta holes (like inside scissor handle rings!)."""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()

    # 1. Clear all clearly magenta pixels (safe because Iza's palette has zero neon #FF00FF magenta;
    #    pink scissor handles are warm rose with high green G > 100 and lower blue B < 175)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r > 180 and b > 155 and g < 115 and (r - g) > 75 and (b - g) > 55:
                px[x, y] = (0, 0, 0, 0)

    # 2. Flood-fill from borders with slightly wider magenta threshold for JPEG transition edges
    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if a == 0 or is_magenta(r, g, b):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, a = px[x, y]
                if a == 0 or is_magenta(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, a = px[nx, ny]
                    if a == 0 or is_magenta(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # 3. 3-pass border defringe (clears magenta halo while preserving warm rose-pink scissor handles!)
    for _ in range(3):
        to_clear = []
        to_despill = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                touches_bg = False
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        touches_bg = True
                        break
                if not touches_bg:
                    continue
                # Neon purple/magenta fringe has high blue relative to green (b - g > 30)
                if (r - g) > 35 and (b - g) > 28:
                    if (r + b) > 270 and g < 130:
                        to_clear.append((x, y))
                    else:
                        # Despill to dark outline brown
                        to_despill.append((x, y, (min(r, 52), min(g, 34), min(b, 36), 255)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_despill:
            px[x, y] = col

    return im


def fix_walk_frame2(resized):
    """On Walk Frame 3 (index 2), move the behind-hip scissors cleanly into her forward-swinging hand!"""
    im = resized.copy()
    w, h = im.size
    px = im.load()

    # Locate the scissor pixels sticking out on the far left of her hip (y between 52% and 78%, x < 34% of width)
    sc_xs, sc_ys = [], []
    for y in range(int(h * 0.54), int(h * 0.78)):
        for x in range(0, int(w * 0.36)):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            # Gold blade, pink handle, or dark outline belonging to the left-side scissors (clearly left of dark pants!)
            is_blue_bag = (b > r + 15 and b > g + 5)
            is_dark_pants = (r < 68 and g < 55 and b < 58)
            if not is_blue_bag and not is_dark_pants and x < int(w * 0.34):
                sc_xs.append(x)
                sc_ys.append(y)

    if not sc_xs:
        return im

    # Find her forward hand skin pixels (y between 52% and 68%, x between 40% and 68%)
    hand_xs, hand_ys = [], []
    for y in range(int(h * 0.52), int(h * 0.68)):
        for x in range(int(w * 0.38), int(w * 0.70)):
            r, g, b, a = px[x, y]
            if a > 200 and r > 195 and g > 140 and b > 105 and (r - b) > 35:
                hand_xs.append(x)
                hand_ys.append(y)

    if not hand_xs:
        return im

    hand_cx = int(sum(hand_xs) / len(hand_xs))
    hand_cy = int(max(hand_ys)) - 3

    # Extract clean scissor cutout from left hip (with generous padding, excluding blue bag & dark pants)
    x0 = max(0, min(sc_xs) - 3)
    y0 = max(0, min(sc_ys) - 3)
    x1 = min(w, max(sc_xs) + 3)
    y1 = min(h, max(sc_ys) + 3)
    sc_cut = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    sc_px = sc_cut.load()

    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b, a = px[x, y]
            if a < 128:
                continue
            # Keep the blue tote bag & its yellow strap intact (located near upper-right of scissor bbox)
            is_blue_bag = (b > r + 10 and b > 65)
            is_bag_zone = (y < int(h * 0.65) and x > int(w * 0.14))
            if is_blue_bag or (is_bag_zone and (r > 180 and g > 160 and b < 110)):
                continue
            # Don't accidentally cut the dark pants leg on the right edge
            if x > int(w * 0.25) and r < 68 and g < 55 and b < 58:
                continue
            # Also skip dark outline directly bordering the blue bag
            if is_bag_zone and r < 65 and g < 55 and b < 75:
                continue
            sc_px[x - x0, y - y0] = (r, g, b, a)
            px[x, y] = (0, 0, 0, 0)

    # Paste the scissor cutout rotated slightly forward-downward right into her hand!
    # Anchor upper-right pink handle of sc_cut into (hand_cx, hand_cy)
    paste_x = hand_cx - int(sc_cut.width * 0.72)
    paste_y = hand_cy - int(sc_cut.height * 0.22)
    im.paste(sc_cut, (paste_x, paste_y), sc_cut)

    # Draw her crisp pixel fingers right over the grip handle so she is visibly holding it!
    for dy in range(-4, 4):
        for dx in range(-4, 5):
            nx, ny = hand_cx + dx, hand_cy + dy
            if 0 <= nx < w and 0 <= ny < h:
                if abs(dx) == 4 or abs(dy) == 3 or dy == -4:
                    px[nx, ny] = (62, 34, 28, 255)
                elif dy >= 1:
                    px[nx, ny] = (218, 158, 132, 255)
                else:
                    px[nx, ny] = (248, 198, 170, 255)

    return im


def slice_sheet(src_path, dst_path, is_walk=False):
    im = clear_magenta_everywhere(Image.open(src_path))
    w, h = im.size
    col_w = w // 4
    out_fw, out_fh = 144, 264
    target_h = 228  # exact height of girl_idle.png & girl_walk.png!

    crops = []
    for f in range(4):
        cell = im.crop((f * col_w, 0, (f + 1) * col_w, h))
        bbox = cell.getbbox()
        crops.append(cell.crop(bbox))

    # Measure consistent scale across all 4 frames
    max_ch = max(c.height for c in crops)
    scale = target_h / max_ch

    sheet = Image.new("RGBA", (out_fw * 4, out_fh), (0, 0, 0, 0))
    for f, crop in enumerate(crops):
        nw = max(1, round(crop.width * scale))
        nh = max(1, round(crop.height * scale))
        resized = crop.resize((nw, nh), Image.NEAREST)

        if is_walk and f == 2:
            resized = fix_walk_frame2(resized)

        # Center horizontally by HEAD center (top 40%) so body stays 100% locked to girl_idle/girl_walk!
        head_band = resized.crop((0, 0, nw, max(1, int(nh * 0.40))))
        hb = head_band.getbbox()
        head_cx = (hb[0] + hb[2]) / 2.0 if hb else nw / 2.0

        paste_x = round(out_fw / 2.0 - head_cx)
        paste_y = out_fh - nh
        sheet.paste(resized, (f * out_fw + paste_x, paste_y), resized)

    sheet.save(dst_path)
    print(f"Saved {dst_path}: {sheet.size}, scale={scale:.4f}")


if __name__ == "__main__":
    slice_sheet(IDLE_SRC, IDLE_DST, is_walk=False)
    slice_sheet(WALK_SRC, WALK_DST, is_walk=False)
