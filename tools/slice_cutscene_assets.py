"""
Slice & chroma-key Nano Banana's two Surprise Cutscene pixel-art assets:
  1. assets/sprites/magic_scissors.png (96x96 transparent icon)
  2. assets/sprites/couple_back_fireworks.png (512x264 = 2 x 256x264 transparent frames)
     - Frame 0: Back-view Sean & Iza holding hands looking up at fireworks
     - Frame 1: Back-view Sean & Iza holding hands with Iza tilting her head onto Sean's shoulder!
"""

from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SPRITES_DIR = ROOT / "assets" / "sprites"

SCISSORS_SRC = Path(
    r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\magic_scissors_icon_1796977336721.jpg"
)
BACK_SRC = Path(
    r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\couple_back_stargaze_sheet_1796977363075.jpg"
)


def is_magenta_bg(r, g, b):
    return r > 170 and b > 170 and g < 115 and (r - g) > 80 and (b - g) > 80


def chroma_key_clean(im, protect_pink_inside=False):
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

    # Seed interior pure-magenta holes (finger handle loops of scissors, gaps between legs/arms!)
    for y in range(h):
        for x in range(w):
            if not visited[x][y]:
                r, g, b, _ = px[x, y]
                if r > 195 and b > 195 and g < 75 and (min(r, b) - g) > 120:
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

    # 3-pass edge magenta halo removal & outline despill
    for _ in range(3):
        to_clear = []
        to_despill = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                near_trans = any(
                    px[x + dx, y + dy][3] == 0
                    for dy in (-1, 0, 1)
                    for dx in (-1, 0, 1)
                    if dx != 0 or dy != 0
                )
                if not near_trans:
                    continue
                is_purple_pink = (b > g + 18) and (r > g + 18) and (b >= r - 48)
                if not is_purple_pink:
                    continue
                chroma = min(r, b) - g
                if chroma > 46 and (r > 110 or b > 110):
                    to_clear.append((x, y))
                elif not protect_pink_inside or chroma > 34:
                    nr = max(28, min(78, int(g * 1.15 + 16)))
                    ng = max(16, min(52, int(g * 0.95 + 6)))
                    nb = max(16, min(48, int(g * 0.90 + 4)))
                    to_despill.append((x, y, (nr, ng, nb, 255)))
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)
        for x, y, col in to_despill:
            px[x, y] = col

    return rgba


def build_scissors():
    raw = Image.open(SCISSORS_SRC)
    keyed = chroma_key_clean(raw, protect_pink_inside=True)
    bb = keyed.getbbox()
    tight = keyed.crop(bb)
    # Fit cleanly into 96x96 square canvas with subtle padding
    scale = 88.0 / max(tight.width, tight.height)
    nw = max(1, int(round(tight.width * scale)))
    nh = max(1, int(round(tight.height * scale)))
    resized = tight.resize((nw, nh), Image.Resampling.NEAREST)
    out = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    out.alpha_composite(resized, ((96 - nw) // 2, (96 - nh) // 2))
    dst = SPRITES_DIR / "magic_scissors.png"
    out.save(dst)
    print(f"Saved {dst} ({out.size}, tight={tight.size} -> {nw}x{nh})")


def build_couple_back():
    raw = Image.open(BACK_SRC)
    keyed = chroma_key_clean(raw, protect_pink_inside=False)
    w, h = keyed.size
    px = keyed.load()

    # Split into left & right halves cleanly (1x2 sheet)
    mid = w // 2
    # Find the cleanest empty column near center
    best_split = mid
    best_cnt = 10**9
    for x in range(mid - 80, mid + 80):
        cnt = sum(1 for y in range(h) if px[x, y][3] > 20)
        if cnt < best_cnt:
            best_cnt = cnt
            best_split = x
    print(f"Couple back sheet split at x={best_split} (pixels in col={best_cnt})")

    halves = [keyed.crop((0, 0, best_split, h)), keyed.crop((best_split, 0, w, h))]
    bboxes = [sub.getbbox() for sub in halves]
    for i, bb in enumerate(bboxes):
        print(f"  Frame {i} bbox={bb} ({bb[2]-bb[0]}x{bb[3]-bb[1]})")

    # Match boy_idle.png exact standing height (248px inside 264px frame!)
    ref_h = bboxes[0][3] - bboxes[0][1]
    scale = 248.0 / float(ref_h)
    FW, FH = 256, 264
    sheet = Image.new("RGBA", (FW * 2, FH), (0, 0, 0, 0))

    for fi, (sub, bb) in enumerate(zip(halves, bboxes)):
        tight = sub.crop(bb)
        nw = max(1, int(round(tight.width * scale)))
        nh = max(1, int(round(tight.height * scale)))
        if nw > FW - 4:
            r = (FW - 4) / float(nw)
            nw = FW - 4
            nh = int(round(nh * r))
        resized = tight.resize((nw, nh), Image.Resampling.NEAREST)
        px_x = (FW - nw) // 2
        px_y = FH - nh  # Flush to feet baseline!
        sheet.alpha_composite(resized, (fi * FW + px_x, px_y))
        print(f"  Placed frame {fi}: ({nw}x{nh}) at x={px_x}, y={px_y}..{FH}")

    dst = SPRITES_DIR / "couple_back_fireworks.png"
    sheet.save(dst)
    print(f"Saved {dst} ({sheet.size})")


if __name__ == "__main__":
    build_scissors()
    build_couple_back()
