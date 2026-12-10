"""
pixelate_photos.py - Convert all couple photos in assets/photos/photo01..10.jpg
                     into cozy, crisp 16-bit pixel-art versions saved in
                     assets/photos/pixel/photo01..10.png.

Preserves EXIF orientation and exact aspect ratio so the pixelated preview aligns
seamlessly with the original HD photo during the lightbox reveal animation.

Run from project root:
    python tools/pixelate_photos.py
"""

from pathlib import Path
from PIL import Image, ImageEnhance, ImageOps

# Cozy retro 16-bit grid width (keeps faces/smiles charming and clearly recognizable)
PIXEL_GRID_W = 68
PALETTE_COLORS = 52
EXPORT_SCALE = 6  # Upscaled cleanly via NEAREST so pixels stay razor-sharp everywhere


def pixelate_photo(src_path: Path, out_path: Path) -> None:
    im = Image.open(src_path)
    # Respect camera EXIF orientation so portrait photos match browser rendering identically
    im = ImageOps.exif_transpose(im).convert("RGB")

    # Gentle warm retro polish before downscaling so features & smiles pop cleanly
    im = ImageEnhance.Color(im).enhance(1.16)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    im = ImageEnhance.Sharpness(im).enhance(1.30)

    w, h = im.size
    grid_w = PIXEL_GRID_W
    grid_h = max(1, int(round(h * (grid_w / w))))

    # Downsample to crisp pixel grid
    small = im.resize((grid_w, grid_h), Image.Resampling.LANCZOS)

    # Quantize to a clean, painterly retro color palette (no noisy dithering on faces)
    quant = small.quantize(
        colors=PALETTE_COLORS,
        method=Image.Quantize.MEDIANCUT,
        dither=Image.Dither.NONE,
    ).convert("RGB")

    # Upscale with exact nearest-neighbor pixels for crisp display
    pixel_art = quant.resize(
        (grid_w * EXPORT_SCALE, grid_h * EXPORT_SCALE),
        Image.Resampling.NEAREST,
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    pixel_art.save(out_path, "PNG", optimize=True)
    print(f"Saved {out_path.name}: grid {grid_w}x{grid_h} -> {pixel_art.size}")


def main():
    root = Path(__file__).resolve().parent.parent
    photos_dir = root / "assets" / "photos"
    out_dir = photos_dir / "pixel"

    for jpg in sorted(photos_dir.glob("photo*.jpg")):
        out_path = out_dir / f"{jpg.stem}.png"
        pixelate_photo(jpg, out_path)


if __name__ == "__main__":
    main()
