"""Cleanly chroma-key, defringe, and head-align Chope & Panda's 1x4 Nano Banana back-view
tail-wagging sprite sheets into 448x100 (4 x 112x100) matching chope_sit.png & panda_sit.png!
"""
from collections import deque
from PIL import Image

JOBS = [
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\chope_back_sit_sheet_1796983945622.jpg",
        "dst": "assets/sprites/chope_back_watch.png",
        "target_h": 81,
        "outline_despill": (68, 36, 26, 255),
    },
    {
        "src": r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\panda_back_sit_sheet_1796983996766.jpg",
        "dst": "assets/sprites/panda_back_watch.png",
        "target_h": 83,
        "outline_despill": (24, 18, 26, 255),
    },
]


def is_magenta(r, g, b):
    return r > 175 and b > 145 and g < 135 and (r - g) > 55 and (b - g) > 35


def flood_clear_magenta(im, outline_despill):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    visited = bytearray(w * h)
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_magenta(r, g, b):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                r, g, b, _ = px[x, y]
                if is_magenta(r, g, b):
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_magenta(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # 3 defringe passes to cleanly eliminate JPEG magenta edge halos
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
                if (r - g) > 22 and (b - g) > 16:
                    if (r + b) > 250 and g < 145:
                        to_clear.append((x, y))
                    else:
                        to_despill.append((x, y, outline_despill))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_despill:
            px[x, y] = col

    return im


def slice_job(job):
    im = flood_clear_magenta(Image.open(job["src"]), job["outline_despill"])
    w, h = im.size
    col_w = w // 4
    out_fw, out_fh = 112, 100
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

        # Lock horizontal alignment by HEAD center (top 40%) and vertical alignment by TOP of head
        # so body & ears stay rock-steady across all 4 frames while ONLY the tail wags!
        head_band = resized.crop((0, 0, nw, max(1, int(nh * 0.40))))
        hb = head_band.getbbox()
        head_cx = (hb[0] + hb[2]) / 2.0 if hb else nw / 2.0

        paste_x = round(out_fw / 2.0 - head_cx)
        paste_y = out_fh - target_h
        sheet.paste(resized, (f * out_fw + paste_x, paste_y), resized)

    sheet.save(job["dst"])
    print(f"Saved {job['dst']}: {sheet.size}, scale={scale:.4f}")


if __name__ == "__main__":
    for j in JOBS:
        slice_job(j)
