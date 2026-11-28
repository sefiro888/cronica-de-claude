#!/usr/bin/env python3
"""Señala posibles composiciones duplicadas sin modificar imágenes ni aprobarlas."""

import json
from itertools import combinations
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent


def difference_hash(path: Path) -> int:
    with Image.open(path) as image:
        image = ImageOps.exif_transpose(image).convert("L").resize((9, 8), Image.Resampling.LANCZOS)
        pixels = [image.getpixel((x, y)) for y in range(8) for x in range(9)]
    result = 0
    for row in range(8):
        for column in range(8):
            result = (result << 1) | (pixels[row * 9 + column] > pixels[row * 9 + column + 1])
    return result


def find_candidates(entries: list[dict], root: Path, max_distance: int = 10) -> dict:
    available, missing = [], []
    for entry in entries:
        path = root / entry["candidate"]
        if not path.is_file():
            missing.append(entry["id"])
            continue
        available.append((entry, difference_hash(path)))
    pairs = []
    for (left, left_hash), (right, right_hash) in combinations(available, 2):
        if left["faction"] != right["faction"]:
            continue
        distance = (left_hash ^ right_hash).bit_count()
        pairs.append({"faction": left["faction"], "distance": distance,
                      "cards": [left["id"], right["id"]],
                      "images": [left["candidate"], right["candidate"]]})
    pairs.sort(key=lambda pair: (pair["distance"], pair["faction"], pair["cards"]))
    closest = []
    for faction in sorted({pair["faction"] for pair in pairs}):
        closest.extend([pair for pair in pairs if pair["faction"] == faction][:5])
    return {"method": "dHash de 64 bits; menor distancia indica composición posiblemente similar",
            "warning": "Solo orientativo: no detecta todas las similitudes de personaje, postura ni escena; requiere revisión humana.",
            "max_distance": max_distance, "examined": len(available), "missing": missing,
            "pairs": [pair for pair in pairs if pair["distance"] <= max_distance], "closest_by_faction": closest}


def main() -> None:
    manifest = json.loads((ROOT / "tools/datos/arte-borrador.json").read_text(encoding="utf-8"))
    report = find_candidates(manifest["entries"], ROOT)
    destination = ROOT / "tools/datos/arte-similitudes.json"
    destination.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{report['examined']} imágenes revisadas; {len(report['missing'])} ausentes; {len(report['pairs'])} parejas candidatas a revisión")


if __name__ == "__main__":
    main()
