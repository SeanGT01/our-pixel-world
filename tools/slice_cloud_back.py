"""Cleanly chroma-key and head-center-align Cloud's 1x4 Nano Banana back-view sprite sheet
into assets/sprites/cat_back_watch.png (320x72, matching cat_sit.png's 80x72 frames!).
"""
from collections import deque
from PIL import Image

SRC = r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\cat_back_sit_sheet_1796980480640.jpg"
DST = "assets/sprites/cat_back_watch.png"


def is_magenta(r, g, b):
    # Generous chroma-key for JPEG-compressed #FF00FF magenta
    return r > 175 and b > 145 and g < 135 and (r - g) > 55 and (b - g) > 35


def flood_clear_magenta(im):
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

    # Defringe 3 passes of pink/magenta JPEG halo pixels bordering transparent background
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
                        # Despill cleanly into Cloud's dark-brown outline color
                        to_despill.append((x, y, (min(r, 56), min(g, 40), min(b, 38), 255)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_despill:
            px[x, y] = col

    return im


def main():
    im = flood_clear_magenta(Image.open(SRC))
    w, h = im.size
    col_w = w // 4
    out_fw, out_fh = 80, 72
    target_h = 56  # exact silhouette height of cat_sit.png!

    sheet = Image.new("RGBA", (out_fw * 4, out_fh), (0, 0, 0, 0))

    crops = []
    for f in range(4):
        cell = im.crop((f * col_w, 0, (f + 1) * col_w, h))
        bbox = cell.getbbox()
        crops.append(cell.crop(bbox))

    # Consistent scale across all 4 frames based on max height
    max_ch = max(c.height for c in crops)
    scale = target_h / max_ch

    for f, crop in enumerate(crops):
        nw = max(1, round(crop.width * scale))
        nh = max(1, round(crop.height * scale))
        resized = crop.resize((nw, nh), Image.NEAREST)

        # Align horizontally by HEAD center (top 42%) and vertically by EAR TOP (y = 16)
        # so Cloud's body & ears stay 100% locked steady while ONLY her fluffy tail sways!
        head_band = resized.crop((0, 0, nw, max(1, int(nh * 0.42))))
        hb = head_band.getbbox()
        head_cx = (hb[0] + hb[2]) / 2.0 if hb else nw / 2.0

        paste_x = round(out_fw / 2.0 - head_cx)
        paste_y = out_fh - target_h  # locked ear-top baseline (y = 16)!
        sheet.paste(resized, (f * out_fw + paste_x, paste_y), resized)

    sheet.save(DST)
    print(f"Saved {DST}: {sheet.size}, scale={scale:.4f}")


if __name__ == "__main__":
    main()
