#!/usr/bin/env python3
"""Construye propuestas de 50 cartas a partir de diseños, sin activar mazos."""

import importlib.util
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location("exportar_borradores", ROOT / "tools" / "exportar-borradores-facciones.py")
assert SPEC and SPEC.loader
exporter = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(exporter)
DOSSIER_SPEC = importlib.util.spec_from_file_location("exportar_dosieres", ROOT / "tools" / "exportar-dosieres-facciones.py")
assert DOSSIER_SPEC and DOSSIER_SPEC.loader
dosiers = importlib.util.module_from_spec(DOSSIER_SPEC)
DOSSIER_SPEC.loader.exec_module(dosiers)

COMMANDERS = {
    "corsarios": "marek-el-sin-puerto",
    "hongos": "lumino-voz-de-la-red",
    "enanos": "brottor-guardian-del-umbral",
    "centauros": "sairon-explorador-del-horizonte",
    "minotauros": "dhorak-rey-del-umbral-de-arena",
    "orcos": "ghorak-el-que-cuenta-cascos",
    "colosos": "turia-la-madre-de-la-manada",
}


def build_deck(faction: str, cards: list[dict]) -> dict:
    own = [card for card in cards if card["faction"] == faction]
    sources = [card for card in own if card["type"] == "mana"]
    others = [card for card in own if card["type"] not in ("mana", "token")]
    if len(sources) != 1 or len(others) != 30:
        raise ValueError(f"{faction}: se necesitan una fuente y 30 cartas distintas")
    if len({card["id"] for card in own}) != len(own):
        raise ValueError(f"{faction}: identificadores duplicados")
    return {"id": f"borrador-{faction}", "faction": faction, "commanderId": COMMANDERS[faction],
            "cards": [{"cardId": sources[0]["id"], "count": 20}]
                     + [{"cardId": card["id"], "count": 1} for card in others]}


def main() -> None:
    cards = [card for faction, (symbol, source) in exporter.FACTIONS.items()
             for card in exporter.export_faction(faction, symbol, source)]
    cards += [card for faction in ("orcos", "colosos") for card in dosiers.convert(faction)]
    decks = [build_deck(faction, cards) for faction in COMMANDERS]
    output = ROOT / "tools" / "datos" / "mazos-borrador.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps({"status": "draft-not-playable", "decks": decks}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for deck in decks:
        print(f"{deck['faction']}: {sum(entry['count'] for entry in deck['cards'])} cartas, "
              f"{Counter(entry['count'] for entry in deck['cards'])[20]} fuente con 20 copias")


if __name__ == "__main__":
    main()
