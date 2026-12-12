"""Cleanly remove white background, defringe, head-center align, and color-match Iza's
3 fixed 1x4 Nano Banana throw sprite sheets (ball, fish, bone) into 576x264 (4 x 144x264),
matching girl_walk.png (h=228, bottom=264) with her blue one-shoulder bag on her original shoulder!
"""
from collections import deque
import statistics
from PIL import Image

JOBS = [
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_throw_tennis_ball_1797071492659.jpg",
        "dst": "assets/sprites/girl_throw.png",
        "ref": "assets/sprites/girl_walk.png",
        "target_h": 228,
        "kind": "ball",
    },
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_throw_fish_fixed_v2_1797071303643.jpg",
        "dst": "assets/sprites/girl_throw_fish.png",
        "ref": "assets/sprites/girl_walk.png",
        "target_h": 228,
        "kind": "fish",
    },
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_throw_bone_fixed_1797071341223.jpg",
        "dst": "assets/sprites/girl_throw_bone.png",
        "ref": "assets/sprites/girl_walk.png",
        "target_h": 228,
        "kind": "bone",
    },
]


def clamp(v):
    return max(0, min(255, int(round(v))))


def is_bg_white(r, g, b):
    # Pure/near-pure white JPEG background (sneakers & ID card are cooler/shaded or enclosed)
    return r >= 232 and g >= 232 and b >= 232 and max(r, g, b) - min(r, g, b) <= 16


def clear_white_bg(im):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if is_bg_white(r, g, b):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, a = px[x, y]
                if is_bg_white(r, g, b):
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
                    if is_bg_white(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Clear enclosed pure-white pockets ONLY inside arm/bag-strap loop & between-legs (never eyes/ID/shoes!)
    # Find connected components of remaining very bright white pixels (r,g,b >= 244)
    seen_w = bytearray(w * h)
    for y in range(int(h * 0.44), int(h * 0.78)):
        for x in range(w):
            idx = y * w + x
            if seen_w[idx]:
                continue
            r, g, b, a = px[x, y]
            if a > 0 and r >= 244 and g >= 244 and b >= 244:
                comp = []
                cq = deque([(x, y)])
                seen_w[idx] = 1
                touches_id_zone = False
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if not seen_w[nidx]:
                                nr, ng, nb, na = px[nx, ny]
                                if na > 0 and nr >= 238 and ng >= 238 and nb >= 238:
                                    seen_w[nidx] = 1
                                    cq.append((nx, ny))
                # Only clear pockets that are strictly in the arm/strap loop (large or cleanly outside tiny ID card)
                # ID card has blue border & blue center dot, and is small (~150-500px in 1376x768) centered on torso
                xs = [p[0] for p in comp]
                ys = [p[1] for p in comp]
                cw = max(xs) - min(xs) + 1
                ch = max(ys) - min(ys) + 1
                # Enclosed bag-strap triangle or between-arm gap is taller/wider or clearly off-center from ID
                # Skip tiny vertical rectangles that look like the ID badge (cw <= 18 and ch <= 30)
                if len(comp) >= 120 and not (cw <= 24 and ch <= 36):
                    for cx, cy in comp:
                        px[cx, cy] = (0, 0, 0, 0)

    # 2-pass gentle light-halo defringe on outer pixels touching transparency
    for _ in range(2):
        to_clear = []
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
                # Strip bright neutral/white JPEG halo pixels on outer border (keep dark outlines & colors)
                if r >= 210 and g >= 210 and b >= 210 and max(r, g, b) - min(r, g, b) <= 20:
                    to_clear.append((x, y))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)

    return im


def clean_specks(sheet, fw=144):
    px = sheet.load()
    w, h = sheet.size
    for f in range(4):
        x0, x1 = f * fw, (f + 1) * fw
        visited = set()
        for y in range(h):
            for x in range(x0, x1):
                if px[x, y][3] > 0 and (x, y) not in visited:
                    comp = []
                    q = deque([(x, y)])
                    visited.add((x, y))
                    while q:
                        cx, cy = q.popleft()
                        comp.append((cx, cy))
                        for dx, dy in ((-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,-1),(-1,1),(1,1)):
                            nx, ny = cx + dx, cy + dy
                            if x0 <= nx < x1 and 0 <= ny < h and (nx, ny) not in visited and px[nx, ny][3] > 0:
                                visited.add((nx, ny))
                                q.append((nx, ny))
                    if len(comp) < 45:
                        for cx, cy in comp:
                            px[cx, cy] = (0, 0, 0, 0)


def color_match_girl(sheet, ref_path):
    """Align Iza's hair/skin/shirt RGB medians directly to girl_walk.png."""
    ref = Image.open(ref_path).convert("RGBA").crop((0, 0, 128, 264))
    rpx = ref.load()
    tpx = sheet.load()
    w, h = sheet.size

    def medians(px, fw):
        bands = {"hair": (20, 115), "skin": (70, 165), "shirt": (132, 185)}
        out = {}
        for name, (y0, y1) in bands.items():
            rs, gs, bs = [], [], []
            for y in range(y0, y1):
                for x in range(fw):
                    r, g, b, a = px[x, y]
                    if a < 200:
                        continue
                    if name == "hair" and 45 < r < 145 and g < 95 and b < 85 and r > g:
                        rs.append(r); gs.append(g); bs.append(b)
                    elif name == "skin" and r > 180 and g > 130 and b > 100 and (r - b) > 25:
                        rs.append(r); gs.append(g); bs.append(b)
                    elif name == "shirt" and abs(r - g) < 20 and abs(g - b) < 20 and 85 < r < 185:
                        rs.append(r); gs.append(g); bs.append(b)
            if rs:
                out[name] = (statistics.median(rs), statistics.median(gs), statistics.median(bs))
        return out

    ref_m = medians(rpx, 128)
    tgt_m = medians(tpx, 144)
    deltas = {k: tuple(ref_m[k][i] - tgt_m[k][i] for i in range(3)) for k in ref_m if k in tgt_m}

    for y in range(h):
        for x in range(w):
            r, g, b, a = tpx[x, y]
            if a < 128:
                continue
            # Protect bright green ball, teal fish, golden bone, and blue bag/lanyard
            is_blue = (b > r + 15)
            is_green_ball = (g > r + 15 and g > b + 20)
            is_cream_bone = (r > 210 and g > 180 and b > 95 and (r - b) > 55 and (x % 144) < 52 and y < 145)
            if is_blue or is_green_ball or is_cream_bone:
                continue

            d = None
            if y < 145 and 40 < r < 155 and g < 105 and b < 95 and r > g:
                d = deltas.get("hair")
            elif r > 175 and g > 125 and b > 95 and (r - b) > 22 and y < 205:
                d = deltas.get("skin")
            elif 130 <= y <= 190 and abs(r - g) < 22 and abs(g - b) < 22 and 80 < r < 190:
                d = deltas.get("shirt")

            if d:
                tpx[x, y] = (clamp(r + d[0]), clamp(g + d[1]), clamp(b + d[2]), a)


def slice_job(job):
    im = clear_white_bg(Image.open(job["src"]))
    w, h = im.size
    col_w = w // 4
    out_fw, out_fh = 144, 264
    target_h = job["target_h"]

    crops = []
    for f in range(4):
        cell = im.crop((f * col_w, 0, (f + 1) * col_w, h))
        bbox = cell.getbbox()
        crops.append(cell.crop(bbox))

    max_ch = max(c.height for c in crops)
    scale = target_h / max_ch

    sheet = Image.new("RGBA", (out_fw * 4, out_fh), (0, 0, 0, 0))
    for f, crop in enumerate(crops):
        nw = max(1, round(crop.width * scale))
        nh = max(1, round(crop.height * scale))
        resized = crop.resize((nw, nh), Image.NEAREST)

        # Align character head center horizontally at x=76 inside each 144px cell
        rpx = resized.load()
        head_xs = [
            x
            for y in range(int(nh * 0.08), int(nh * 0.34))
            for x in range(nw)
            if rpx[x, y][3] > 128
        ]
        if head_xs:
            head_cx = (min(head_xs) + max(head_xs)) / 2
            dx = round(76 - head_cx)
        else:
            dx = (out_fw - nw) // 2
        dx = max(0, min(out_fw - nw, dx))
        dy = out_fh - nh
        sheet.paste(resized, (f * out_fw + dx, dy), resized)

    clean_specks(sheet, out_fw)
    color_match_girl(sheet, job["ref"])
    sheet.save(job["dst"])
    print(f"Saved {job['dst']} ({sheet.size[0]}x{sheet.size[1]}, target_h={target_h})")


if __name__ == "__main__":
    for job in JOBS:
        slice_job(job)
