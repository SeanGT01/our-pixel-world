"""Cleanly chroma-key, defringe, head-center align, and color-match Sean & Iza's
1x4 Nano Banana Fish & Bone Treat Throw sprite sheets into 576x264 (4 x 144x264),
matching boy_throw.png (h=248, bottom=264) & girl_throw.png (h=228, bottom=264)!
"""
from collections import deque
import statistics
from PIL import Image

JOBS = [
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\boy_throw_fish_sheet_1797069907347.jpg",
        "dst": "assets/sprites/boy_throw_fish.png",
        "ref": "assets/sprites/boy_throw.png",
        "target_h": 248,
        "char": "boy",
    },
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\boy_throw_treat_sheet_1797069968567.jpg",
        "dst": "assets/sprites/boy_throw_bone.png",
        "ref": "assets/sprites/boy_throw.png",
        "target_h": 248,
        "char": "boy",
    },
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_fish_throw_sheet_1797069908310.jpg",
        "dst": "assets/sprites/girl_throw_fish.png",
        "ref": "assets/sprites/girl_throw.png",
        "target_h": 228,
        "char": "girl",
    },
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_throw_treat_sheet_1797069986821.jpg",
        "dst": "assets/sprites/girl_throw_bone.png",
        "ref": "assets/sprites/girl_throw.png",
        "target_h": 228,
        "char": "girl",
    },
]


def clamp(v):
    return max(0, min(255, int(round(v))))


def is_magenta(r, g, b):
    return r > 170 and b > 140 and g < 135 and (r - g) > 55 and (b - g) > 35


def clear_magenta(im):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()

    # Clear pure neon magenta anywhere (including enclosed pockets between fingers/legs)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r > 180 and b > 155 and g < 115 and (r - g) > 75 and (b - g) > 55:
                px[x, y] = (0, 0, 0, 0)

    # Border flood-fill with slightly wider JPEG transition threshold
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

    # 3-pass border defringe to eliminate JPEG magenta halo cleanly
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
                if (r - g) > 28 and (b - g) > 22:
                    if (r + b) > 260 and g < 135:
                        to_clear.append((x, y))
                    else:
                        to_despill.append((x, y, (min(r, 48), min(g, 32), min(b, 34), 255)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_despill:
            px[x, y] = col

    return im


def color_match_sheet(sheet, ref_path, char_id):
    """Align hair/skin/shirt/pants RGB medians directly to boy_throw.png / girl_throw.png."""
    ref = Image.open(ref_path).convert("RGBA").crop((0, 0, 144, 264))
    rpx = ref.load()
    tpx = sheet.load()
    w, h = sheet.size

    def medians(px, fw):
        bands = {"hair": (20, 105), "skin": (75, 150), "shirt": (132, 182)}
        out = {}
        for name, (y0, y1) in bands.items():
            rs, gs, bs = [], [], []
            for y in range(y0, y1):
                for x in range(fw):
                    r, g, b, a = px[x, y]
                    if a < 200:
                        continue
                    if name == "hair" and char_id == "girl" and 45 < r < 145 and g < 95 and b < 85 and r > g:
                        rs.append(r); gs.append(g); bs.append(b)
                    elif name == "skin" and r > 180 and g > 130 and b > 100 and (r - b) > 25:
                        rs.append(r); gs.append(g); bs.append(b)
                    elif name == "shirt" and char_id == "girl" and abs(r - g) < 20 and abs(g - b) < 20 and 85 < r < 185:
                        rs.append(r); gs.append(g); bs.append(b)
            if rs:
                out[name] = (statistics.median(rs), statistics.median(gs), statistics.median(bs))
        return out

    ref_m = medians(rpx, 144)
    tgt_m = medians(tpx, 144)
    deltas = {k: tuple(ref_m[k][i] - tgt_m[k][i] for i in range(3)) for k in ref_m if k in tgt_m}

    for y in range(h):
        for x in range(w):
            r, g, b, a = tpx[x, y]
            if a < 128:
                continue
            # Protect bright teal fish & golden-cream bone pixels held up in left/upper hand zone
            is_teal_fish = (b > r + 15 and g > r + 5)
            is_cream_bone = (r > 215 and g > 185 and b > 105 and (r - b) > 55 and (x % 144) < 52 and y < 145)
            if is_teal_fish or is_cream_bone:
                continue

            d = None
            if char_id == "girl" and y < 145 and 40 < r < 155 and g < 105 and b < 95 and r > g:
                d = deltas.get("hair")
            elif r > 175 and g > 125 and b > 95 and (r - b) > 22 and y < 205:
                d = deltas.get("skin")
            elif char_id == "girl" and 130 <= y <= 190 and abs(r - g) < 22 and abs(g - b) < 22 and 80 < r < 190:
                d = deltas.get("shirt")

            if d:
                nr, ng, nb = clamp(r + d[0]), clamp(g + d[1]), clamp(b + d[2])
                if nr < 85 and nb > ng + 3:
                    nb = ng + 2
                tpx[x, y] = (nr, ng, nb, a)
            elif r < 85 and b > g + 5 and not (b > r + 15):
                tpx[x, y] = (r, g, g + 2, a)


def slice_job(job):
    im = clear_magenta(Image.open(job["src"]))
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

        # Center horizontally by HEAD center (top 36% of sprite, ignoring left-extended fish/bone in hand!)
        head_band = resized.crop((int(nw * 0.18), 0, int(nw * 0.96), max(1, int(nh * 0.36))))
        hb = head_band.getbbox()
        head_cx = (int(nw * 0.18) + (hb[0] + hb[2]) / 2.0) if hb else nw / 2.0

        paste_x = round(out_fw / 2.0 - head_cx)
        paste_y = out_fh - nh
        sheet.paste(resized, (f * out_fw + paste_x, paste_y), resized)

    color_match_sheet(sheet, job["ref"], job["char"])
    sheet.save(job["dst"])
    print(f"Saved {job['dst']}: {sheet.size}, scale={scale:.4f}")


if __name__ == "__main__":
    for j in JOBS:
        slice_job(j)
