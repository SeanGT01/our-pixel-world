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

    # 2-pass magenta fringe cleanup & outline despill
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
                    if r > 145 and b > 145 and g < 115 and (min(r, b) - g) > 55:
                        to_clear.append((x, y))
                    elif b > g + 30 and r > g + 25 and (r + g + b) < 380:
                        lum = int(r * 0.25 + g * 0.55 + b * 0.20)
                        px[x, y] = (max(24, lum), max(16, lum - 6), max(18, lum - 4), 255)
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
