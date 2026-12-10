"""
slice_takoyaki_sprites.py - Cleanly chroma-key the magenta (#FF00FF) background
                            from the generated Takoyaki Stall (2x2) and Sean/Iza
                            eating takoyaki (1x4) sheets into crisp, baseline-aligned
                            transparent horizontal sprite strips:
                              - assets/sprites/takoyaki_stall.png (4x 256x256)
                              - assets/sprites/boy_eat.png        (4x 128x264, h=248)
                              - assets/sprites/girl_eat.png       (4x 128x264, h=228)

Run from project root:
    python tools/slice_takoyaki_sprites.py
"""

from pathlib import Path
from PIL import Image

STALL_FRAME_W = 256
STALL_FRAME_H = 256

CHAR_FRAME_W = 128
CHAR_FRAME_H = 264
BOY_TARGET_H = 248   # Exact standing height matching boy_idle.png
GIRL_TARGET_H = 228  # Exact standing height matching girl_idle.png


def is_magenta_bg(r: int, g: int, b: int) -> bool:
    """Detect pure/compressed #FF00FF magenta background pixels without touching warm cheeks or reds."""
    # Strong magenta: both R and B significantly exceed G, and R/B are fairly balanced
    if r >= 150 and b >= 145 and g <= 115:
        if (r - g) >= 65 and (b - g) >= 65:
            return True
    # Brighter magenta JPEG ringing near edges
    if r >= 195 and b >= 180 and g <= 155:
        if (r - g) >= 55 and (b - g) >= 48 and abs(r - b) <= 75:
            return True
    return False


def is_magenta_fringe(r: int, g: int, b: int) -> bool:
    """Detect 1px dark/medium magenta-tinted JPEG halo bordering transparent pixels."""
    # Dark purple-magenta bleed where B is noticeably pulled up toward R above G
    if b >= g + 22 and r >= g + 22:
        if (r + b) // 2 - g >= 32:
            # Exclude warm brown/red/orange pixels where R >> B
            if b >= r * 0.62:
                return True
    return False


def remove_magenta_bg(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    bg = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if is_magenta_bg(r, g, b):
                bg[y][x] = True

    # Two-pass fringe cleanup for pixels directly touching transparent background
    for _ in range(2):
        to_clear = []
        for y in range(h):
            for x in range(w):
                if bg[y][x]:
                    continue
                r, g, b, _ = px[x, y]
                if not is_magenta_fringe(r, g, b):
                    continue
                touches_bg = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg[ny][nx]:
                        touches_bg = True
                        break
                if touches_bg:
                    # If pixel is bright/medium magenta halo, make transparent; if dark outline with subtle tint, despill
                    lum = (r + g + b) / 3.0
                    if lum > 72 or (r > 95 and b > 90 and g < 60):
                        to_clear.append((x, y))
                    else:
                        # Subtle despill on dark outline pixel so it stays crisp charcoal
                        ng = g
                        nr = min(r, ng + 14)
                        nb = min(b, ng + 14)
                        px[x, y] = (nr, ng, nb, 255)
        for x, y in to_clear:
            bg[y][x] = True

    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                px[x, y] = (0, 0, 0, 0)

    # Remove tiny isolated 1-2px JPEG speckle islands floating in transparency
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if px[x, y][3] > 0:
                neighbors = sum(
                    1
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                    if px[nx, ny][3] > 0
                )
                if neighbors == 0:
                    px[x, y] = (0, 0, 0, 0)

    return rgba


def slice_stall(src_path: Path, out_path: Path) -> None:
    im = Image.open(src_path).convert("RGB")
    hw, hh = im.width // 2, im.height // 2
    quads = [
        im.crop((0, 0, hw, hh)),              # Frame 0: Idle
        im.crop((hw, 0, im.width, hh)),       # Frame 1: Cooking A
        im.crop((0, hh, hw, im.height)),      # Frame 2: Cooking B
        im.crop((hw, hh, im.width, im.height)),  # Frame 3: Ready / Serving
    ]

    cleaned = [remove_magenta_bg(q) for q in quads]

    # Measure consistent stall dimensions across all 4 frames so scale & anchor never shift
    max_w = 1
    max_h = 1
    anchors = []
    for cell in cleaned:
        bb = cell.getbbox()
        if not bb:
            anchors.append((cell.width // 2, cell.height - 1, cell.size))
            continue
        bw = bb[2] - bb[0]
        bh = bb[3] - bb[1]
        max_w = max(max_w, bw)
        max_h = max(max_h, bh)

        # Anchor horizontally on the wooden counter base (bottom 35% of stall) for zero wobble
        apx = cell.getchannel("A").load()
        base_top = bb[1] + int(bh * 0.65)
        xs = [x for y in range(base_top, bb[3]) for x in range(bb[0], bb[2]) if apx[x, y] > 180]
        base_cx = (min(xs) + max(xs)) / 2.0 if xs else (bb[0] + bb[2]) / 2.0
        anchors.append((base_cx, bb[3], bb))

    # Scale to fit comfortably inside 256x256 with a tiny top margin and bottom flush at y=256
    scale = min((STALL_FRAME_W - 8) / max_w, (STALL_FRAME_H - 8) / max_h)
    strip = Image.new("RGBA", (STALL_FRAME_W * 4, STALL_FRAME_H), (0, 0, 0, 0))

    for i, (cell, (base_cx, bottom_y, bb)) in enumerate(zip(cleaned, anchors)):
        crop = cell.crop(bb)
        nw = max(1, int(round(crop.width * scale)))
        nh = max(1, int(round(crop.height * scale)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)

        # Position using the locked counter-base center & bottom baseline
        rel_cx = (base_cx - bb[0]) * scale
        paste_x = int(round(STALL_FRAME_W / 2 - rel_cx))
        paste_y = STALL_FRAME_H - nh
        paste_x = max(0, min(STALL_FRAME_W - nw, paste_x))
        paste_y = max(0, min(STALL_FRAME_H - nh, paste_y))
        strip.paste(resized, (i * STALL_FRAME_W + paste_x, paste_y), resized)

    strip.save(out_path, "PNG", optimize=True)
    print(f"Saved {out_path}: {strip.size}")


def slice_character_strip(src_path: Path, out_path: Path, target_h: int) -> None:
    im = Image.open(src_path).convert("RGB")
    cell_w = im.width / 4.0

    cleaned = []
    heights = []
    for c in range(4):
        x0 = int(round(c * cell_w))
        x1 = int(round((c + 1) * cell_w))
        sp = remove_magenta_bg(im.crop((x0, 0, x1, im.height)))
        bb = sp.getbbox()
        cleaned.append((sp, bb))
        if bb:
            heights.append(bb[3] - bb[1])

    # Use median/mean height so character height stays 100% locked across all 4 frames
    ref_h = sorted(heights)[len(heights) // 2] if heights else 1
    scale = target_h / ref_h

    strip = Image.new("RGBA", (CHAR_FRAME_W * 4, CHAR_FRAME_H), (0, 0, 0, 0))
    for i, (sp, bb) in enumerate(cleaned):
        if not bb:
            continue
        crop = sp.crop(bb)
        nw = max(1, int(round(crop.width * scale)))
        nh = max(1, int(round(crop.height * scale)))
        # Ensure tray never clips horizontally if slightly wider than 128px
        if nw > CHAR_FRAME_W:
            adj = CHAR_FRAME_W / nw
            nw = CHAR_FRAME_W
            nh = max(1, int(round(nh * adj)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)

        # Anchor horizontally using feet/legs (bottom 28% of character) so character stands rock-steady
        apx = resized.getchannel("A").load()
        foot_top = int(nh * 0.72)
        fxs = [x for y in range(foot_top, nh) for x in range(nw) if apx[x, y] > 180]
        foot_cx = (min(fxs) + max(fxs)) / 2.0 if fxs else nw / 2.0

        paste_x = int(round(CHAR_FRAME_W / 2 - foot_cx))
        paste_x = max(0, min(CHAR_FRAME_W - nw, paste_x))
        paste_y = CHAR_FRAME_H - nh
        strip.paste(resized, (i * CHAR_FRAME_W + paste_x, paste_y), resized)

    strip.save(out_path, "PNG", optimize=True)
    print(f"Saved {out_path}: {strip.size}")


def main():
    root = Path(__file__).resolve().parent.parent
    sprites_dir = root / "assets" / "sprites"

    slice_stall(sprites_dir / "takoyaki_stall_raw.jpg", sprites_dir / "takoyaki_stall.png")
    slice_character_strip(sprites_dir / "boy_eat_raw.jpg", sprites_dir / "boy_eat.png", BOY_TARGET_H)
    slice_character_strip(sprites_dir / "girl_eat_raw.jpg", sprites_dir / "girl_eat.png", GIRL_TARGET_H)
    if (sprites_dir / "boy_allergy_raw.jpg").exists():
        slice_character_strip(sprites_dir / "boy_allergy_raw.jpg", sprites_dir / "boy_allergy.png", BOY_TARGET_H)
    if (sprites_dir / "boy_medicine_raw.jpg").exists():
        slice_character_strip(sprites_dir / "boy_medicine_raw.jpg", sprites_dir / "boy_medicine.png", BOY_TARGET_H)
    if (sprites_dir / "girl_worried_raw.jpg").exists():
        slice_character_strip(sprites_dir / "girl_worried_raw.jpg", sprites_dir / "girl_worried.png", GIRL_TARGET_H)
    if (sprites_dir / "girl_relief_raw.jpg").exists():
        slice_character_strip(sprites_dir / "girl_relief_raw.jpg", sprites_dir / "girl_relief.png", GIRL_TARGET_H)


if __name__ == "__main__":
    main()
