"""Plate images of the manifest to WebP, without metadata.

Run: python repaso/tools/convert_images.py [--force]
Existing files are kept unless --force is given. Generated images (generated.json) are always kept.
"""
import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageCms, ImageFilter, ImageOps

TOOLS = Path(__file__).resolve().parent
REPO = TOOLS.parent.parent
PLATES = REPO / "plates" / "img"
OUT = TOOLS.parent / "img" / "plates"

BLUR_WIDTH = 600
BLUR_RADIUS = 21


def load(path):
    """The pixels of an image: upright, in sRGB and with nothing else attached."""
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source)
        icc = source.info.get("icc_profile")
        if icc:
            image = ImageCms.profileToProfile(
                image, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                ImageCms.createProfile("sRGB"), outputMode="RGB")
        image = image.convert("RGB")
    image.info.clear()
    return image


def blurred(image):
    height = round(image.height * BLUR_WIDTH / image.width)
    small = image.resize((BLUR_WIDTH, height), Image.LANCZOS)
    return small.filter(ImageFilter.GaussianBlur(BLUR_RADIUS))


def jobs(entry):
    """(folder, source file, transform) for each image of a manifest entry."""
    source = REPO / entry["source"]
    existing = source.parent == PLATES
    yield "orig", source, None
    # new and edited plates have no name-free version yet
    name_free = PLATES / "nl" / source.name
    if existing and not entry["edit"] and name_free.exists():
        yield "nl", name_free, None
    if existing:
        yield "blur", PLATES / "blur" / source.name, None
    else:
        yield "blur", source, blurred


def plan(force):
    """(folder, name, source, transform) for each image to write.

    Images that restore_images.py generated are recorded in generated.json: they are never
    rebuilt from the sources, not even with force.
    """
    manifest = json.loads((TOOLS / "plates_manifest.json").read_text(encoding="utf-8"))
    record = TOOLS / "generated.json"
    generated = json.loads(record.read_text(encoding="utf-8")) if record.exists() else {}
    for entry in manifest:
        name = entry["name"]
        for folder, source, transform in jobs(entry):
            if folder in generated.get(name, []):
                continue
            if force or not (OUT / folder / (name + ".webp")).exists():
                yield folder, name, source, transform


def main(force):
    written = 0
    for folder, name, source, transform in plan(force):
        image = load(source)
        if transform:
            image = transform(image)
        target = OUT / folder / (name + ".webp")
        target.parent.mkdir(parents=True, exist_ok=True)
        image.save(target, "WEBP", quality=82, method=6)
        written += 1
    print(f"written {written}")
    for folder in ("orig", "nl", "blur"):
        files = list((OUT / folder).glob("*.webp"))
        print(f"{folder}: {len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.2f} MB")


if __name__ == "__main__":
    main("--force" in sys.argv[1:])
