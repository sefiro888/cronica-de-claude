#!/usr/bin/env python3
"""Exporta diseños escritos para revisarlos; no activa cartas ni implementa efectos."""

import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FACTIONS = {
    "corsarios": ("B", "Fuente de Bruma"),
    "hongos": ("M", "Fuente de Micelio"),
    "enanos": ("U", "Fuente del Umbral"),
    "centauros": ("H", "Fuente del Horizonte"),
    "minotauros": ("L", "Fuente del Laberinto"),
}
RARITY = {"común": "common", "infrecuente": "uncommon", "rara": "rare", "mítica": "mythic"}
SECTIONS = {"Unidades": "unit", "Hechizos": "instant", "Hechizos inmediatos": "instant", "Estructuras": "structure"}


def slug(value: str) -> str:
    text = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def parse_cost(value: str, essence: str) -> dict:
    match = re.fullmatch(r"(?:(\d+)G\+)?(\d+)" + re.escape(essence), value)
    if not match:
        raise ValueError(f"Coste no reconocido: {value!r}")
    return {"generic": int(match.group(1) or 0), "colored": int(match.group(2))}


def export_faction(faction: str, essence: str, source_name: str) -> list[dict]:
    path = ROOT / "docs" / f"DISENO-CARTAS-{faction.upper()}.md"
    text = path.read_text(encoding="utf-8")
    source_match = re.search(r"\*\*" + re.escape(source_name) + r"\*\*[^\n]*?\. (.*?) «(.*?)»", text)
    if not source_match:
        raise ValueError(f"No se ha encontrado la fuente de {faction}")
    cards = [{"id": f"{faction}-{slug(source_name)}", "faction": faction, "name": source_name,
              "type": "mana", "rarity": "common", "cost": {"generic": 0, "colored": 0},
              "rules": source_match.group(1), "flavor": source_match.group(2)}]
    section = None
    for line in text.splitlines():
        if line.startswith("## "):
            section = SECTIONS.get(line[3:].strip())
        if not section or not line.startswith("| "):
            continue
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if cells[0] in ("Carta", "---"):
            continue
        expected = {"unit": 8, "instant": 5, "structure": 6}[section]
        if len(cells) != expected:
            raise ValueError(f"Fila incompleta en {faction}: {line}")
        name, rarity, cost = cells[:3]
        if rarity.lower() not in RARITY:
            raise ValueError(f"Rareza desconocida: {rarity}")
        entry = {"id": f"{faction}-{slug(name)}", "faction": faction, "name": name,
                 "type": section, "rarity": RARITY[rarity.lower()], "cost": parse_cost(cost, essence)}
        if section == "unit":
            attack, health = cells[3].split("/")
            entry.update(attack=int(attack), health=int(health), range=int(cells[4]), movement=int(cells[5]),
                         rules=cells[6], flavor=cells[7])
        elif section == "structure":
            entry.update(resistance=int(cells[3]), rules=cells[4], flavor=cells[5])
        else:
            entry.update(rules=cells[3], flavor=cells[4])
        if not entry["rules"] or not entry["flavor"]:
            raise ValueError(f"Faltan reglas o sabor en {name}")
        cards.append(entry)
    counts = Counter(card["type"] for card in cards)
    if counts != {"mana": 1, "unit": 15, "instant": 8, "structure": 7}:
        raise ValueError(f"Recuento incorrecto en {faction}: {counts}")
    return cards


def main() -> None:
    cards = [card for faction, (symbol, source) in FACTIONS.items()
             for card in export_faction(faction, symbol, source)]
    if len({card["id"] for card in cards}) != len(cards):
        raise ValueError("Hay identificadores repetidos")
    output = ROOT / "tools" / "datos" / "siete-facciones-borradores.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps({"status": "draft-not-playable", "cards": cards}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(cards)} cartas de cinco facciones exportadas como borradores a {output}")


if __name__ == "__main__":
    main()
