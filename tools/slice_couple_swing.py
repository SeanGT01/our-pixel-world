"""
Slice Nano Banana's 1x4 couple swing sprite sheet into a crisp transparent
1024x264 (4 frames x 256x264) pixel-art strip: assets/sprites/couple_swing.png

- Flood-fill keys the #FF00FF magenta background + despills JPEG edge halos cleanly
- Auto-detects the 4 horizontal character spans (no rigid column clipping!)
- Scales uniformly so Frame 1 (dangling mid-swing) matches boy_sit.png / girl_sit.png height
- Locks all 4 frames to the same seated hip/seat baseline so transitions are buttery smooth
- Reports the exact outer fist X coordinates in world pixels so swing ropes align right through their hands!
"""

from collections import deque
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC_PATH = Path(
    r"C:\Users\seanm\.gemini\antigravity\brain\9c52bf9a-52c7-4779-a0de-a95e19898b38\couple_swing_spritesheet_1796965892136.jpg"
)
OUT_PATH = ROOT / "assets" / "sprites" / "couple_swing.png"

FW, FH = 256, 264
TARGET_H = 232  # Exact height of Sean in boy_sit.png (264 - 32 = 232)


def is_magenta_bg(r, g, b):
    # Pure magenta is (255, 0, 255); JPEG edges stay very high R & B and low G
    return r > 175 and b > 175 and g < 115 and (r - g) > 85 and (b - g) > 85


def chroma_key_floodfill(im):
    """Flood-fill from outer borders + remove enclosed magenta pockets between arms/legs + despill fringe."""
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = [[False] * h for _ in range(w)]
    q = deque()

    # Seed all edges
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

    # Also seed any interior pure-magenta gaps (e.g. between legs, under arms, between Sean & Iza!)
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

    # 2-pass edge fringe cleanup & magenta despill right next to transparent pixels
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
                    # Strong residual pink/magenta JPEG halo pixel -> clear
                    if r > 140 and b > 140 and g < 115 and (min(r, b) - g) > 55:
                        to_clear.append((x, y))
                    # Subtle purplish tint on dark outline -> despill cleanly to dark outline
                    elif b > g + 30 and r > g + 25 and (r + g + b) < 380:
                        lum = int((r * 0.25 + g * 0.55 + b * 0.20))
                        px[x, y] = (max(20, lum), max(14, lum - 6), max(18, lum - 2), 255)
        for x, y in to_clear:
            px[x, y] = (0, 0, 0, 0)

    return rgba


def find_four_spans(rgba):
    """Detect the 4 horizontal non-transparent frame columns cleanly."""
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


def main():
    raw = Image.open(SRC_PATH)
    print(f"Loaded {SRC_PATH.name}: {raw.size}")
    keyed = chroma_key_floodfill(raw)
    spans = find_four_spans(keyed)
    print(f"Detected {len(spans)} spans: {spans}")
    assert len(spans) == 4, f"Expected 4 frames, found {len(spans)}"

    # Measure each frame's tight vertical bounds (top of Sean's hair -> bottom of shoes)
    crops = []
    bboxes = []
    for x0, x1 in spans:
        sub = keyed.crop((x0, 0, x1, keyed.height))
        bb = sub.getbbox()
        crops.append(sub)
        bboxes.append(bb)
        print(f"  span [{x0}..{x1}] -> bbox={bb} (w={bb[2]-bb[0]}, h={bb[3]-bb[1]})")

    # Calibrate uniform scale using Frame 1 (index 1: Mid-Swing dangling full-length legs!)
    ref_bb = bboxes[1]
    ref_h = ref_bb[3] - ref_bb[1]
    scale = TARGET_H / float(ref_h)
    ref_top_y = ref_bb[1]
    print(f"Uniform scale = {scale:.4f} (ref_h={ref_h} -> {TARGET_H}px)")

    sheet = Image.new("RGBA", (FW * 4, FH), (0, 0, 0, 0))

    # Align all 4 frames by the same head/torso Y reference from the source sheet
    # (Frame 1 bottom sits cleanly at y = 263, and Frames 0, 2, 3 keep their exact vertical kick lift!)
    ref_bottom_src = ref_bb[3]
    for fi, (sub, bb) in enumerate(zip(crops, bboxes)):
        tight = sub.crop(bb)
        nw = max(1, int(round(tight.width * scale)))
        nh = max(1, int(round(tight.height * scale)))
        if nw > FW - 4:
            # Safety clamp if wide hair ever touches edge
            ratio = (FW - 4) / float(nw)
            nw = FW - 4
            nh = int(round(nh * ratio))
        resized = tight.resize((nw, nh), Image.Resampling.NEAREST)

        # Horizontal center inside 256px frame
        paste_x = (FW - nw) // 2
        # Vertical position preserves natural relative lift from the source sheet!
        # Frame 1 (dangling) sits with feet at y = 264; other frames keep their exact src top-offset
        dy_from_ref_top = int(round((bb[1] - ref_top_y) * scale))
        paste_y = (FH - TARGET_H) + dy_from_ref_top
        paste_y = max(2, min(FH - nh, paste_y))

        sheet.alpha_composite(resized, (fi * FW + paste_x, paste_y))
        print(f"  Placed frame {fi}: size=({nw}x{nh}) at x={paste_x}, y={paste_y}..{paste_y+nh}")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT_PATH)
    print(f"Saved {OUT_PATH} ({sheet.size})")

    # Report exact outer fist X coordinates on Frame 1 in 256px source & 153px world space!
    f1 = sheet.crop((FW, 0, FW * 2, FH))
    px1 = f1.load()
    # Scan around chest/fist band y = 135..170 to find outer skin fists
    skin_xs = []
    for y in range(135, 175):
        for x in range(FW):
            r, g, b, a = px1[x, y]
            if a > 200 and r > 180 and g > 115 and (r - b) > 22:
                skin_xs.append(x)
    if skin_xs:
        left_fist = min(skin_xs) + 5
        right_fist = max(skin_xs) - 5
        # Convert from 256px frame (center=128) to COUPLE_DRAW_W=153px world space
        world_left = (left_fist - 128) * (153.0 / 256.0)
        world_right = (right_fist - 128) * (153.0 / 256.0)
        print(
            f"Frame 1 outer fists: src x=[{left_fist}, {right_fist}] -> "
            f"world offset=[{world_left:.1f}, {world_right:.1f}] (ideal couple ropeSpan ≈ {(world_right - world_left)/2:.1f}px)"
        )


if __name__ == "__main__":
    main()
