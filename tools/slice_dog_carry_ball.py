"""
slice_dog_carry_ball.py - Cleanly chroma-key the magenta (#FF00FF) background
                          from Chope's and Panda's 1x4 carrying-tennis-ball sheets
                          and align all 4 frames into crisp 448x100 (4x 112x100)
                          transparent strips matching chope_walk.png & panda_walk.png:
                            - assets/sprites/chope_carry_ball.png (4x 112x100, h=76)
                            - assets/sprites/panda_carry_ball.png (4x 112x100, h=77)

Run from project root:
    python tools/slice_dog_carry_ball.py
"""

from pathlib import Path
from PIL import Image

from slice_takoyaki_sprites import remove_magenta_bg

FRAME_W = 112
FRAME_H = 100
NUM_FRAMES = 4


def find_spans(rgba: Image.Image, expected: int = 4) -> list[tuple[int, int]]:
    w, h = rgba.size
    apx = rgba.getchannel("A").load()
    cols = [sum(1 for y in range(h) if apx[x, y] > 180) for x in range(w)]
    spans = []
    in_s = False
    start = 0
    for x, c in enumerate(cols):
        if c > 0 and not in_s:
            in_s = True
            start = x
        elif c == 0 and in_s:
            in_s = False
            if x - start >= 30:
                spans.append((start, x))
    if in_s and w - start >= 30:
        spans.append((start, w))
    if len(spans) != expected:
        raise RuntimeError(f"Expected {expected} spans, got {len(spans)}: {spans}")
    return spans


def slice_dog_carry(src_path: Path, out_path: Path, target_h: int) -> None:
    im = Image.open(src_path).convert("RGB")
    rgba = remove_magenta_bg(im)
    spans = find_spans(rgba, NUM_FRAMES)

    cells = []
    max_w = 1
    max_h = 1
    for x0, x1 in spans:
        sub = rgba.crop((x0, 0, x1, rgba.height))
        bb = sub.getbbox()
        if not bb:
            raise RuntimeError(f"Empty frame in {src_path}")
        crop = sub.crop(bb)
        max_w = max(max_w, crop.width)
        max_h = max(max_h, crop.height)
        cells.append(crop)

    scale = min(target_h / max_h, (FRAME_W - 6) / max_w)
    strip = Image.new("RGBA", (FRAME_W * NUM_FRAMES, FRAME_H), (0, 0, 0, 0))

    print(f"{src_path.name}: max={max_w}x{max_h}, scale={scale:.4f}")
    for i, crop in enumerate(cells):
        nw = max(1, int(round(crop.width * scale)))
        nh = max(1, int(round(crop.height * scale)))
        resized = crop.resize((nw, nh), Image.Resampling.NEAREST)

        paste_x = int(round((FRAME_W - nw) / 2))
        paste_y = FRAME_H - nh
        paste_x = max(0, min(FRAME_W - nw, paste_x))
        paste_y = max(0, min(FRAME_H - nh, paste_y))
        strip.paste(resized, (i * FRAME_W + paste_x, paste_y), resized)
        print(f"  Frame {i}: {crop.width}x{crop.height} -> {nw}x{nh} at ({paste_x}, {paste_y})")

    # Verify zero magenta remnants
    px = strip.load()
    magenta_left = sum(
        1
        for y in range(strip.height)
        for x in range(strip.width)
        if px[x, y][3] > 0
        and px[x, y][0] > 170
        and px[x, y][2] > 155
        and px[x, y][1] < 110
        and (px[x, y][0] - px[x, y][1]) > 70
        and (px[x, y][2] - px[x, y][1]) > 65
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out_path)
    print(f"Saved {out_path} ({strip.width}x{strip.height}, magenta_remnants={magenta_left})")


if __name__ == "__main__":
    sprites_dir = Path(__file__).resolve().parent.parent / "assets" / "sprites"
    slice_dog_carry(sprites_dir / "chope_carry_ball_raw.jpg", sprites_dir / "chope_carry_ball.png", 76)
    slice_dog_carry(sprites_dir / "panda_carry_ball_raw.jpg", sprites_dir / "panda_carry_ball.png", 77)
