"""
Slice Nano Banana's 1x4 solo swing sprite sheets for Sean (boy_swing.png) and
Iza (girl_swing.png) matching couple_swing.png style, hands, and proportions.
"""

from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SPRITES_DIR = ROOT / "assets" / "sprites"

JOBS = [
    {
        "name": "boy",
        "src": Path(r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\boy_swing_1796966969506.jpg"),
        "dst": SPRITES_DIR / "boy_swing.png",
        "target_h": 232,  # Exact height of boy_sit.png Frame 1 (264 - 32)
    },
    {
        "name": "girl",
        "src": Path(r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\girl_swing_1x4_1796966969328.jpg"),
        "dst": SPRITES_DIR / "girl_swing.png",
        "target_h": 214,  # Exact height of girl_sit.png Frame 1 (264 - 50)
    },
]

FW, FH = 144, 264  # Generous 144px width (matches boy_throw/girl_throw) so billowing hair & fists never clip!
DRAW_H = 158.0


def is_magenta_bg(r, g, b):
    return r > 175 and b > 175 and g < 115 and (r - g) > 85 and (b - g) > 85


def chroma_key_floodfill(im):
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = [[False] * h for _ in range(w)]
    q = deque()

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

    # Interior pure-magenta gaps (under arms, between legs)
    for y in range(h):
        for x in range(w):
            if not visited[x][y]:
                r, g, b, _ = px[x, y]
                if r > 205 and b > 205 and g < 70:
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

    # 2-pass edge fringe cleanup & magenta despill
    for _ in range(2):
        to_clear = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                near_trans = (
                    px[x - 1, y][3] == 0
                    or px[x + 1, y][3] == 0
                    or px[x, y - 1][3] == 0
                    or px[x, y + 1][3] == 0
                )
                if near_trans:
                    if r > 140 and b > 140 and g < 115 and (min(r, b) - g) > 55:
                        to_clear.append((x, y))
                    elif b > g + 30 and r > g + 25 and (r + g + b) < 380:
                        lum = int(r * 0.25 + g * 0.55 + b * 0.20)
                        px[x, y] = (max(20, lum), max(14, lum - 6), max(18, lum - 2), 255)
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)

    return rgba


def find_four_spans(rgba):
    w, h = rgba.size
    px = rgba.load()
    col_has = []
    for x in range(w):
        cnt = 0
        for y in range(h):
            if px[x, y][3] > 20:
                cnt += 1
        col_has.append(cnt >= 8)

    spans = []
    in_span = False
    start = 0
    for x, has in enumerate(col_has):
        if has and not in_span:
            in_span = True
            start = x
        elif not has and in_span:
            in_span = False
            if x - start > 60:
                spans.append((start, x))
    if in_span and w - start > 60:
        spans.append((start, w))
    return spans


def process_job(job):
    raw = Image.open(job["src"])
    print(f"\n=== {job['name']} ({raw.size}) ===")
    keyed = chroma_key_floodfill(raw)
    spans = find_four_spans(keyed)
    print(f"Detected {len(spans)} spans: {spans}")
    assert len(spans) == 4, f"Expected 4 frames for {job['name']}, found {len(spans)}"

    crops, bboxes = [], []
    for x0, x1 in spans:
        sub = keyed.crop((x0, 0, x1, keyed.height))
        bb = sub.getbbox()
        crops.append(sub)
        bboxes.append(bb)
        print(f"  span [{x0}..{x1}] -> bbox={bb} (w={bb[2]-bb[0]}, h={bb[3]-bb[1]})")

    ref_bb = bboxes[1]
    ref_h = ref_bb[3] - ref_bb[1]
    scale = job["target_h"] / float(ref_h)
    ref_top_y = ref_bb[1]
    print(f"Uniform scale = {scale:.4f} (ref_h={ref_h} -> {job['target_h']}px)")

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))
    for fi, (sub, bb) in enumerate(zip(crops, bboxes)):
        tight = sub.crop(bb)
        nw = max(1, int(round(tight.width * scale)))
        nh = max(1, int(round(tight.height * scale)))
        if nw > FW - 4:
            ratio = (FW - 4) / float(nw)
            nw = FW - 4
            nh = int(round(nh * ratio))
        resized = tight.resize((nw, nh), Image.Resampling.NEAREST)

        paste_x = (FW - nw) // 2
        dy_from_ref_top = int(round((bb[1] - ref_top_y) * scale))
        paste_y = (FH - job["target_h"]) + dy_from_ref_top
        paste_y = max(2, min(FH - nh, paste_y))

        sheet.alpha_composite(resized, (fi * FW + paste_x, paste_y))
        print(f"  Placed frame {fi}: size=({nw}x{nh}) at x={paste_x}, y={paste_y}..{paste_y+nh}")

    sheet.save(job["dst"])
    print(f"Saved {job['dst']} ({sheet.size})")

    # Measure outer fist X offset in world px (drawW = (144/264)*158 = 86.18px)
    f1 = sheet.crop((FW, 0, FW * 2, FH))
    px1 = f1.load()
    skin_xs = []
    for y in range(140, 180):
        for x in range(FW):
            r, g, b, a = px1[x, y]
            if a > 200 and r > 180 and g > 115 and (r - b) > 22:
                skin_xs.append(x)
    if skin_xs:
        lf = min(skin_xs) + 5
        rf = max(skin_xs) - 5
        draw_w = (FW / float(FH)) * DRAW_H
        wl = (lf - FW / 2.0) * (draw_w / FW)
        wr = (rf - FW / 2.0) * (draw_w / FW)
        print(f"  Frame 1 fists: src=[{lf}, {rf}] -> world=[{wl:.1f}, {wr:.1f}] (ideal solo ropeSpan ≈ {(wr-wl)/2:.1f}px)")


if __name__ == "__main__":
    for job in JOBS:
        process_job(job)
