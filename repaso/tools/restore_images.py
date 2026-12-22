"""Restore, edit and un-name plate photos with Gemini image editing.

Dry run by default: lists what it would send and the estimated cost. Add --run to spend money.
Everything it produces goes to a work folder outside the repository, with a spend ledger so
that --max-usd holds across runs. Nothing reaches the repository until --apply.

  python repaso/tools/restore_images.py --work DIR --stage restore [--files a b] [--run]
  python repaso/tools/restore_images.py --work DIR --stage edit --run
  python repaso/tools/restore_images.py --work DIR --stage nameless --run
  python repaso/tools/restore_images.py --work DIR --apply

DIR/verdicts.json records what passed the review by eye, as the accepted attempt number
(null: rejected):  {"restore": {"iowa": 1}, "edit": {}, "nameless": {"iowa": null}}
and in "boxes" where each name is, as fractions of the image: {"iowa": [[0.3, 0.05, 0.7, 0.2]]}.
Only those boxes are taken from a nameless result; every other pixel stays as in its input.
The nameless stage starts from the accepted restore or edit, and from the source otherwise.

Key: env var GEMINI_API_KEY, or ~/.config/gemini/api_key.
"""
import argparse
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat

from convert_images import OUT, REPO, TOOLS, blurred, load

MODEL = "gemini-nano-banana-2.1"
URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
USD_PER_IMAGE = 0.0336  # 1K output, standard tier
KEYFILE = Path.home() / ".config" / "gemini" / "api_key"

PROMPTS = {
    "restore": (
        "This is a photo of a US license plate from {state}. Restore the photo quality only: fix "
        "uneven or poor lighting, shadows, glare, colour cast, blur, noise and JPEG artefacts. "
        "Keep the plate itself identical: every letter, number, sticker, slogan, graphic, bolt "
        "hole, colour, proportion and the framing. Do not add, remove, redraw or rewrite "
        "anything. Do not invent detail: no new text, marks, scratches or texture; where something "
        "is too small or blurred to read, leave it soft. Output only the edited image."
    ),
    "edit": (
        "This is a photo of a US license plate from {state}. {edit} Do not change anything else: "
        "graphics, colours, proportions and framing stay identical. Output only the edited image."
    ),
    "nameless": (
        "This is a photo of a US license plate from {state}. Edit it by removing ONLY the printed "
        "state name text ('{state}') (and any matching state-name lettering that is part of the "
        "same header). Fill the area where that text was so it blends with the surrounding plate "
        "background (colours, gradients, textures, graphics). Keep EVERYTHING else identical: the "
        "plate number, slogans, stickers, county text, bolt holes, borders, colours, image framing "
        "and size. Do not add, move or rewrite any text. Output only the edited image."
    ),
}


def read_json(path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def manifest():
    return read_json(TOOLS / "plates_manifest.json", [])


def is_new(entry):
    return not entry["source"].startswith("plates/img/")


def result_path(work, stage, name, attempt):
    """The model output of an attempt, brought back to the size of the source."""
    return work / stage / f"{name}.v{attempt}.png"


def attempts(work, stage, name):
    n = 0
    while result_path(work, stage, name, n + 1).exists():
        n += 1
    return n


def accepted(work, verdicts, name, stages=("restore", "edit")):
    for stage in stages:
        attempt = verdicts.get(stage, {}).get(name)
        if attempt:
            return result_path(work, stage, name, attempt)
    return None


def select(entry, stage, verdicts):
    if stage == "restore":
        return entry["restore"]
    if stage == "edit":
        return bool(entry["edit"])
    # an existing plate whose restoration was rejected keeps the name-free image it already has
    restored = verdicts.get("restore", {}).get(entry["name"])
    return is_new(entry) or bool(entry["edit"]) or (entry["restore"] and bool(restored))


def get_key():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key and KEYFILE.exists():
        key = KEYFILE.read_text(encoding="utf-8").strip()
    return key


def find_image(response):
    data = response.get("output_image", {}).get("data")
    if data:
        return data

    def walk(node):
        if isinstance(node, dict):
            if node.get("type") == "image" and node.get("data"):
                yield node["data"]
            for value in node.values():
                yield from walk(value)
        elif isinstance(node, list):
            for value in node:
                yield from walk(value)

    found = list(walk(response))
    return found[-1] if found else None


def call(key, prompt, image):
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=95, subsampling=0)
    body = {
        "model": MODEL,
        "input": [
            {"type": "text", "text": prompt},
            {"type": "image", "mime_type": "image/jpeg",
             "data": base64.b64encode(buffer.getvalue()).decode()},
        ],
    }
    request = urllib.request.Request(
        URL, data=json.dumps(body).encode(), method="POST",
        headers={"x-goog-api-key": key, "Content-Type": "application/json",
                 "Api-Revision": "2026-05-20"})
    with urllib.request.urlopen(request, timeout=180) as r:
        response = json.loads(r.read())
    data = find_image(response)
    if not data:
        raise RuntimeError("no image in response")
    return base64.b64decode(data)


def generate(args):
    work = args.work
    ledger_file = work / "ledger.json"
    ledger = read_json(ledger_file, [])
    verdicts = read_json(work / "verdicts.json", {})
    entries = [e for e in manifest() if select(e, args.stage, verdicts)]
    if args.files:
        unknown = set(args.files) - {e["name"] for e in entries}
        if unknown:
            sys.exit(f"not part of stage {args.stage}: {', '.join(sorted(unknown))}")
        entries = [e for e in entries if e["name"] in args.files]
    todo = [e for e in entries if args.retry or not attempts(work, args.stage, e["name"])]
    spent = sum(call_["usd"] for call_ in ledger)
    estimate = len(todo) * USD_PER_IMAGE
    print(f"{args.stage}: {len(todo)} images, estimated ${estimate:.2f}; "
          f"spent ${spent:.2f} of ${args.max_usd:.2f}")
    for entry in todo:
        print("  ", entry["name"], "-", entry["state"])
    if not args.run:
        print("dry run; add --run to spend.")
        return
    if spent + estimate > args.max_usd:
        sys.exit("the estimate goes over --max-usd; pass fewer files")
    key = get_key()
    if not key:
        sys.exit("no key: set GEMINI_API_KEY or create ~/.config/gemini/api_key")

    (work / args.stage).mkdir(parents=True, exist_ok=True)
    for entry in todo:
        name = entry["name"]
        source = accepted(work, verdicts, name) if args.stage == "nameless" else None
        image = load(source or REPO / entry["source"])
        size = load(REPO / entry["source"]).size
        prompt = PROMPTS[args.stage].format(state=entry["state"], edit=entry["edit"])
        if args.note:
            prompt += " " + args.note
        record = {"time": time.strftime("%Y-%m-%d %H:%M:%S"), "stage": args.stage,
                  "name": name, "input": str(source or entry["source"]), "note": args.note, "usd": USD_PER_IMAGE}
        status = None
        try:
            data = call(key, prompt, image)
            result = Image.open(io.BytesIO(data)).convert("RGB")
            record.update(status="ok", raw_size=result.size, size=size)
            if result.size != size:
                result = result.resize(size, Image.LANCZOS)
            result.save(result_path(work, args.stage, name, attempts(work, args.stage, name) + 1))
        except urllib.error.HTTPError as e:
            # a refused request is not billed
            status = e.code
            record.update(status=f"HTTP {e.code}", usd=0)
        except Exception as e:  # it may have been billed: keep it in the ledger
            record.update(status=f"error: {type(e).__name__}: {e}"[:200])
        ledger.append(record)
        ledger_file.write_text(json.dumps(ledger, indent=1), encoding="utf-8")
        total = sum(call_["usd"] for call_ in ledger)
        print(record["status"], name, record.get("raw_size", ""), f"(spent ~${total:.2f})")
        if status in (401, 402, 403, 429):
            sys.exit(f"HTTP {status}: stopping, no retry")
        time.sleep(0.5)


def paste_boxes(base, result, boxes):
    """base with only the boxes taken from result, matched in colour to what surrounds them."""
    width, height = base.size
    output = base.copy()
    for x0, y0, x1, y1 in boxes:
        box = (round(x0 * width), round(y0 * height), round(x1 * width), round(y1 * height))
        margin = round(width / 100) + 2
        # a small box gets a narrow edge, or what it has to cover would show through
        feather = max(1, min(width / 500, (box[3] - box[1]) / 16))
        ring = Image.new("L", base.size, 0)
        draw = ImageDraw.Draw(ring)
        draw.rectangle((box[0] - margin, box[1] - margin, box[2] + margin, box[3] + margin), fill=255)
        draw.rectangle(box, fill=0)
        # pixel by pixel, so that a ring across several colours still gives their common shift
        difference = ImageChops.subtract(base, result, 1, 128)
        shift = [m - 128 for m in ImageStat.Stat(difference, ring).median]
        matched = Image.merge("RGB", [channel.point(lambda v, d=d: v + d)
                                      for channel, d in zip(result.split(), shift)])
        mask = Image.new("L", base.size, 0)
        ImageDraw.Draw(mask).rectangle(box, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
        output = Image.composite(matched, output, mask)
    return output


def save_webp(image, folder, name):
    image.info.clear()
    image.save(OUT / folder / (name + ".webp"), "WEBP", quality=82, method=6)


def apply(work):
    """Writes the accepted results into the deck images and records them in generated.json."""
    if not (work / "verdicts.json").exists():
        sys.exit(f"no verdicts.json in {work}: nothing to apply")
    verdicts = read_json(work / "verdicts.json", {})
    record_file = TOOLS / "generated.json"
    # only added to: an image once edited stays protected from convert_images.py
    generated = read_json(record_file, {})
    for entry in manifest():
        name = entry["name"]
        orig = accepted(work, verdicts, name)
        name_free = accepted(work, verdicts, name, ("nameless",))
        folders = set()
        if orig:
            image = load(orig)
            save_webp(image, "orig", name)
            save_webp(blurred(image), "blur", name)
            folders |= {"orig", "blur"}
        if name_free:
            base = load(orig or REPO / entry["source"])
            boxes = verdicts["boxes"][name]
            save_webp(paste_boxes(base, load(name_free), boxes), "nl", name)
            folders.add("nl")
        if folders:
            generated[name] = sorted(folders | set(generated.get(name, [])))
    record_file.write_text(json.dumps(generated, indent=1, sort_keys=True) + "\n",
                           encoding="utf-8", newline="\n")
    print(f"{len(generated)} plates with generated images")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--work", type=Path, required=True, help="folder outside the repository")
    parser.add_argument("--stage", choices=list(PROMPTS), default="restore")
    parser.add_argument("--files", nargs="*", help="manifest names, e.g. arizona wyoming")
    parser.add_argument("--retry", action="store_true", help="new attempt for existing results")
    parser.add_argument("--note", default="", help="extra instruction, for a retry")
    parser.add_argument("--run", action="store_true", help="call the API (costs money)")
    parser.add_argument("--apply", action="store_true", help="copy accepted results to the repo")
    parser.add_argument("--max-usd", type=float, default=3.0)
    args = parser.parse_args()
    args.work = args.work.resolve()
    if args.work.is_relative_to(REPO):
        sys.exit("--work must be outside the repository")
    if args.retry and not args.files:
        sys.exit("--retry needs --files")
    args.work.mkdir(parents=True, exist_ok=True)
    if args.apply:
        apply(args.work)
    else:
        generate(args)


if __name__ == "__main__":
    main()
