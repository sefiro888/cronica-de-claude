#!/usr/bin/env python3
"""Prepara datos trazables de Orcos y Colosos sin activar cartas incompletas."""

import importlib.util
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location("audit_dossiers", ROOT / "tools" / "auditar-dosieres-facciones.py")
assert SPEC and SPEC.loader
audit_module = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(audit_module)

RARITY = {"común": "common", "infrecuente": "uncommon", "rara": "rare", "mítica": "mythic"}
TYPES = {"Esencia": "mana", "Unidad": "unit", "Hechizo inmediato": "instant", "Estructura": "structure", "Ficha": "token"}
ESSENCE = {"orcos": "ceniza", "colosos": "ámbar"}


def parse_cost(value: str, essence: str) -> dict:
    if value == "0":
        return {"generic": 0, "colored": 0}
    match = re.fullmatch(r"(?:(\d+) gen \+ )?(\d+) " + re.escape(essence), value)
    if not match:
        raise ValueError(f"Coste desconocido: {value!r}")
    return {"generic": int(match.group(1) or 0), "colored": int(match.group(2))}


def convert(name: str) -> list[dict]:
    report = audit_module.audit(name)
    if report["errors"]:
        raise ValueError(f"Dosier incompleto: {report['errors']}")
    result = []
    for source in report["entries"]:
        fields = source["fields"]
        category = fields["Tipo"].split(" — ", 1)[0]
        if category not in TYPES:
            raise ValueError(f"Tipo desconocido: {fields['Tipo']}")
        kind = TYPES[category]
        card = {"id": f"{name}-{source['id']}", "sourceId": source["id"], "faction": name,
                "name": fields.get("Nombre"), "type": kind, "sourceType": fields["Tipo"],
                "rules": fields["Reglas"], "flavor": fields.get("Sabor"), "sourceFields": fields}
        if kind != "token":
            rarity = fields["Rareza"].lower()
            if rarity not in RARITY:
                raise ValueError(f"Rareza desconocida: {rarity}")
            card["rarity"] = RARITY[rarity]
            card["cost"] = parse_cost(fields["Coste"], ESSENCE[name])
        if kind in ("unit", "token"):
            attack, health = fields["ATQ/VID"].split("/")
            card.update(attack=int(attack), health=int(health), movement=int(fields["Movimiento"]))
            card["range"] = int(fields["Alcance"]) if fields.get("Alcance") else None
        if kind == "structure":
            card["resistance"] = int(fields["Resistencia"])
        result.append(card)
    expected = Counter({"mana": 1, "unit": 15, "instant": 8, "structure": 7})
    if name == "colosos":
        expected["token"] = 2
    if Counter(card["type"] for card in result) != expected:
        raise ValueError(f"Recuento incorrecto en {name}")
    return result


def main() -> None:
    cards = [card for name in ("orcos", "colosos") for card in convert(name)]
    output = ROOT / "tools" / "datos" / "dosieres-borradores.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps({"status": "draft-not-playable", "cards": cards}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(cards)} entradas exportadas; faltan nombres visibles y alcance de fichas donde el dosier no los indica")


if __name__ == "__main__":
    main()
