"""Prepares the wallpaper photos and the thumbnails of every wallpaper.

    python3 scripts/wallpapers/photos.py [folder with the original photos]

With a folder, laid out as apps/web/public/wallpaper is, each photo in it is written at the size and quality the
desktop needs, under 1 MB. Without one, only the thumbnails are drawn again. Settings shows the thumbnails, and the
accent colour is read from them, so neither has to load the full pictures.
"""

import sys
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageOps

OUT = Path(__file__).resolve().parents[2] / "apps/web/public/wallpaper"
THUMBNAILS = "thumbnails"
MAX_SIZE = (2440, 1440)
MAX_BYTES = 1000 * 1000
THUMBNAIL_SIZE = (400, 250)


def encode(image):
    """The best quality that stays under the limit."""
    for quality in range(86, 40, -4):
        data = BytesIO()
        image.save(data, "webp", quality=quality, method=6)
        if data.tell() <= MAX_BYTES:
            break
    return data.getvalue()


def prepare(source):
    for path in sorted(source.glob("*/*.webp")):
        if path.name.startswith("atom63-"):
            continue
        image = Image.open(path).convert("RGB")
        image.thumbnail(MAX_SIZE, Image.Resampling.LANCZOS)
        target = OUT / path.relative_to(source)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(encode(image))


def draw_thumbnails():
    for path in sorted(OUT.glob("*/*.webp")):
        if path.parent.name == THUMBNAILS:
            continue
        image = ImageOps.fit(Image.open(path).convert("RGB"), THUMBNAIL_SIZE, Image.Resampling.LANCZOS)
        target = OUT / THUMBNAILS / path.name
        target.parent.mkdir(exist_ok=True)
        image.save(target, quality=80, method=6)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        prepare(Path(sys.argv[1]))
    draw_thumbnails()
