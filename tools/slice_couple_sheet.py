"""
slice_couple_sheet.py - Slice assets/sprites/couple_sheet_raw.png (5x5 RGBA sheet)
                        into crisp, baseline-aligned horizontal sprite strips.

Run from project root:
    python tools/slice_couple_sheet.py
"""

from pathlib import Path
from PIL import Image


SINGLE_W = 64
COUPLE_W = 104
FRAME_H = 132


def find_bands(mask_1d):
    bands = []
    inside = False
    start = 0
    for i, v in enumerate(mask_1d):
        if v and not inside:
            start = i
            inside = True
        elif not v and inside:
            bands.append((start, i - 1))
            inside = False
    if inside:
        bands.append((start, len(mask_1d) - 1))
    return bands


def extract_rows_and_boxes(img: Image.Image):
    """Detect exact row bands and non-empty horizontal sprite boxes in each row."""
    w, h = img.size
    apx = img.getchannel("A").load()

    row_has = [any(apx[x, y] > 16 for x in range(w)) for y in range(h)]
    rbands = find_bands(row_has)

    rows = []
    for y0, y1 in rbands:
        col_has = [any(apx[x, y] > 16 for y in range(y0, y1 + 1)) for x in range(w)]
        cbands = find_bands(col_has)
        boxes = []
        for x0, x1 in cbands:
            crop = img.crop((x0, y0, x1 + 1, y1 + 1))
            bbox = crop.getbbox()
            if bbox:
                boxes.append(crop.crop(bbox))
        rows.append(boxes)
    return rows


def place_in_frame(sprite: Image.Image, frame_w: int, frame_h: int) -> Image.Image:
    """Place sprite bottom-centered inside (frame_w x frame_h) with zero vertical jitter."""
    frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    sw, sh = sprite.size
    ox = (frame_w - sw) // 2
    oy = frame_h - sh
    frame.paste(sprite, (ox, oy), sprite)
    return frame


def make_strip(frames, frame_w: int, frame_h: int) -> Image.Image:
    strip = Image.new("RGBA", (frame_w * len(frames), frame_h), (0, 0, 0, 0))
    for i, sp in enumerate(frames):
        cell = place_in_frame(sp, frame_w, frame_h)
        strip.paste(cell, (i * frame_w, 0), cell)
    return strip


def main():
    root = Path(__file__).resolve().parent.parent
    src_path = root / "assets" / "sprites" / "couple_sheet_raw.png"
    out_dir = root / "assets" / "sprites"
    out_dir.mkdir(parents=True, exist_ok=True)

    im = Image.open(src_path).convert("RGBA")
    rows = extract_rows_and_boxes(im)

    if len(rows) != 5:
        raise RuntimeError(f"Expected 5 rows in sprite sheet, found {len(rows)}")

    # Row 0: 10 separated sprites -> alternating Boy (0,2,4,6,8) and Girl (1,3,5,7,9)
    boy_idle_frames = [rows[0][i] for i in (0, 2, 4, 6, 8)]
    girl_idle_frames = [rows[0][i] for i in (1, 3, 5, 7, 9)]

    # Row 1:
    #   [0] Boy idle stand, [1] Girl stepping stride (facing left),
    #   [2] Couple leaning in, [3] Couple holding hands stepping close,
    #   [4] Couple full hug embrace, [5] Girl stepping behind boy for piggyback
    girl_step = rows[1][1]
    girl_pass = rows[0][1]
    # Build a crisp 4-frame walk cycle (pass -> stride -> pass -> alternate slight-lift stride)
    girl_step_alt = Image.new("RGBA", (girl_step.width, girl_step.height + 2), (0, 0, 0, 0))
    girl_step_alt.paste(girl_step, (0, 0), girl_step)
    girl_walk_frames = [girl_pass, girl_step, rows[0][3], girl_step_alt]

    # Couple hug / kiss sequence (approach -> close -> warm full embrace)
    couple_hug_frames = [rows[1][2], rows[1][3], rows[1][4]]

    # Piggyback mount sequence (stepping behind -> climbing arms around neck -> lifted off ground)
    couple_mount_frames = [rows[1][5], rows[2][0], rows[2][1]]

    # Piggyback idle (3 happy breathing frames)
    couple_carry_idle_frames = [rows[2][2], rows[2][3], rows[2][4]]

    # Full 10-frame piggyback walk cycle (Row 3 + Row 4)
    couple_carry_walk_frames = rows[3] + rows[4]

    outputs = {
        "boy_idle.png": make_strip(boy_idle_frames, SINGLE_W, FRAME_H),
        "girl_idle.png": make_strip(girl_idle_frames, SINGLE_W, FRAME_H),
        "girl_walk.png": make_strip(girl_walk_frames, SINGLE_W, FRAME_H),
        "couple_hug.png": make_strip(couple_hug_frames, COUPLE_W, FRAME_H),
        "couple_carry_mount.png": make_strip(couple_mount_frames, COUPLE_W, FRAME_H),
        "couple_carry_idle.png": make_strip(couple_carry_idle_frames, COUPLE_W, FRAME_H),
        "couple_carry_walk.png": make_strip(couple_carry_walk_frames, COUPLE_W, FRAME_H),
    }

    for name, img in outputs.items():
        path = out_dir / name
        img.save(path, "PNG", optimize=True)
        print(f"Saved {name}: {img.size}")


if __name__ == "__main__":
    main()
