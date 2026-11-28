#!/usr/bin/env python3
"""Relaciona borradores con imágenes existentes, sin copiar ni aprobar arte."""

import hashlib
import importlib.util
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_module(name: str, filename: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / "tools" / filename)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


tables = load_module("draft_tables", "exportar-borradores-facciones.py")
dosiers = load_module("draft_dossiers", "exportar-dosieres-facciones.py")
art_inventory = load_module("art_inventory", "inventario-arte-nuevas-facciones.py")

SOURCE_ART = {
    "orcos": "fuente-de-ceniza-propuesta.webp",
    "corsarios": "fuente-de-bruma-propuesta.webp",
    "hongos": "fuente-de-micelio-propuesta.webp",
    "enanos": "fuente-del-umbral-propuesta.webp",
    "centauros": "fuente-del-horizonte-propuesta.webp",
    "minotauros": "fuente-del-laberinto-propuesta.webp",
    "colosos": "fuente-colosos-propuesta.webp",
}
ORC_ALTERNATIVES = {"rufian-de-primera-linea", "reparto-del-botin", "cachorro-de-la-horda"}


def candidate(card: dict) -> Path:
    faction = card["faction"]
    if card["type"] == "mana":
        return ROOT / "docs" / "arte-conceptual" / "fuentes-siete-facciones" / SOURCE_ART[faction]
    if faction == "orcos":
        identifier = card["sourceId"]
        if identifier in ORC_ALTERNATIVES:
            return ROOT / "docs" / "arte-conceptual" / "seis-facciones" / "orcos" / f"{identifier}-corregida.webp"
        return ROOT / "public" / "assets" / "cards" / "art" / f"{identifier}.webp"
    if faction == "colosos":
        return ROOT / "docs" / "arte-conceptual" / "colosos" / f"{card['sourceId']}.webp"
    identifier = tables.slug(card["name"])
    filename = art_inventory.ALIASES.get((faction, identifier), identifier)
    return ROOT / "docs" / "arte-conceptual" / "seis-facciones" / faction / f"{filename}.webp"


def alternatives(card: dict, selected: Path) -> list[str]:
    if card["type"] == "mana":
        return []
    faction = card["faction"]
    identifier = card.get("sourceId") or tables.slug(card["name"])
    parent = ROOT / "docs" / "arte-conceptual" / "seis-facciones" / faction
    found = set(parent.glob(f"{identifier}-*.webp")) if parent.exists() else set()
    if faction == "orcos":
        original = ROOT / "public" / "assets" / "cards" / "art" / f"{identifier}.webp"
        if original.is_file():
            found.add(original)
    return sorted(path.relative_to(ROOT).as_posix() for path in found if path != selected)


def build_manifest() -> dict:
    cards = [card for faction, (symbol, source) in tables.FACTIONS.items()
             for card in tables.export_faction(faction, symbol, source)]
    cards += [card for faction in ("orcos", "colosos") for card in dosiers.convert(faction)]
    entries, hashes = [], defaultdict(list)
    for card in cards:
        path = candidate(card)
        exists = path.is_file()
        entry = {"id": card["id"], "faction": card["faction"], "candidate": path.relative_to(ROOT).as_posix(),
                 "exists": exists, "approved": False, "alternatives": alternatives(card, path)}
        if exists:
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            entry["sha256"] = digest
            hashes[digest].append(card["id"])
        entries.append(entry)
    identical = [ids for ids in hashes.values() if len(ids) > 1]
    return {"status": "draft-not-approved", "entries": entries, "identical_files": identical}


def main() -> None:
    manifest = build_manifest()
    output = ROOT / "tools" / "datos" / "arte-borrador.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(manifest['entries'])} entradas; {sum(not entry['exists'] for entry in manifest['entries'])} sin archivo; "
          f"{len(manifest['identical_files'])} grupos de archivos idénticos")
    print("La comparación binaria no detecta imágenes distintas que se parezcan visualmente.")


if __name__ == "__main__":
    main()
