"""
slice_couple_hold_walk.py - Cleanly chroma-key the magenta (#FF00FF) background
                            from assets/sprites/couple_hold_walk_raw.jpg (1x4 walk strip)
                            and align all 4 frames into a crisp 1024x264 transparent
                            horizontal sprite strip matching couple_hug.png proportions:
                              - assets/sprites/couple_hold_walk.png (4x 256x264, target h=246)

Run from project root:
    python tools/slice_couple_hold_walk.py
"""

from pathlib import Path
from PIL import Image

from slice_takoyaki_sprites import remove_magenta_bg

FRAME_W = 256
FRAME_H = 264
TARGET_H = 246  # Exact standing couple height in couple_hug.png Frame 1 (y=18..264)


def find_frame_spans(rgba: Image.Image, min_width: int = 40) -> list[tuple[int, int]]:
    w, h = rgba.size
    apx = rgba.getchannel("A").load()
    col_counts = [sum(1 for y in range(h) if apx[x, y] > 180) for x in range(w)]

    spans = []
    in_span = False
    start = 0
    for x, count in enumerate(col_counts):
        if count > 0 and not in_span:
            in_span = True
            start = x
        elif count == 0 and in_span:
            in_span = False
            if x - start >= min_width:
                spans.append((start, x))
    if in_span and w - start >= min_width:
        spans.append((start, w))
    return spans


def slice_couple_hold_walk(src_path: Path, out_path: Path) -> None:
    im = Image.open(src_path).convert("RGB")
    rgba = remove_magenta_bg(im)

    spans = find_frame_spans(rgba)
    if len(spans) != 4:
        raise RuntimeError(f"Expected 4 frames in {src_path}, found {len(spans)}: {spans}")

    cells = []
    max_w = 1
    max_h = 1
    for x0, x1 in spans:
        sub = rgba.crop((x0, 0, x1, rgba.height))
        bb = sub.getbbox()
        if not bb:
            raise RuntimeError(f"Empty frame in span {(x0, x1)}")
        crop = sub.crop(bb)
        max_w = max(max_w, crop.width)
        max_h = max(max_h, crop.height)

        # Compute stable horizontal anchor from torso/head center (top 75%) so stride swings smoothly
        apx = crop.getchannel("A").load()
        torso_bottom = max(1, int(crop.height * 0.72))
        xs = [
            x
            for y in range(0, torso_bottom)
            for x in range(crop.width)
            if apx[x, y] > 180
        ]
        torso_cx = (min(xs) + max(xs)) / 2.0 if xs else crop.width / 2.0
        cells.append((crop, torso_cx))

    scale = min(TARGET_H / max_h, (FRAME_W - 12) / max_w)
    strip = Image.new("RGBA", (FRAME_W * 4, FRAME_H), (0, 0, 0, 0))

    print(f"Raw frame max bbox: {max_w}x{max_h}, uniform scale: {scale:.4f}")
    for i, (crop, torso_cx) in enumerate(cells):
        nw = max(1, int(round(crop.width * scale)))
        nh = max(1, int(round(crop.height * scale)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)

        rel_cx = torso_cx * scale
        paste_x = int(round(FRAME_W / 2 - rel_cx))
        paste_y = FRAME_H - nh
        paste_x = max(0, min(FRAME_W - nw, paste_x))
        paste_y = max(0, min(FRAME_H - nh, paste_y))

        strip.paste(resized, (i * FRAME_W + paste_x, paste_y), resized)
        print(f"  Frame {i}: src={crop.width}x{crop.height} -> {nw}x{nh} at ({paste_x}, {paste_y})")

    # Verify near-zero magenta remnants
    px = strip.load()
    magenta_left = 0
    for y in range(strip.height):
        for x in range(strip.width):
            r, g, b, a = px[x, y]
            if a > 0 and r > 170 and b > 155 and g < 110 and (r - g) > 70 and (b - g) > 65:
                magenta_left += 1

    out_path.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out_path)
    print(f"Saved {out_path} ({strip.width}x{strip.height}, mode={strip.mode}, magenta_remnants={magenta_left})")


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    sprites_dir = root / "assets" / "sprites"
    pairs = [
        ("couple_hold_walk_raw.jpg", "couple_hold_walk.png"),
        ("couple_hold_walk_boy_raw.jpg", "couple_hold_walk_boy.png"),
    ]
    for raw_name, out_name in pairs:
        src = sprites_dir / raw_name
        if src.exists():
            slice_couple_hold_walk(src, sprites_dir / out_name)
