#!/usr/bin/env python3
"""Inventario de bloques de cartas de los dosieres; no convierte ni activa cartas."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HEAD = re.compile(r"^#### `([^`]+)`\s*$")
FIELD = re.compile(r"\*\*([^*]+)\*\*\s*:?\s*(.*?)(?=\s*·\s*\*\*|$)")


def sections(path: Path) -> list[dict]:
    cards: list[dict] = []
    current: dict | None = None
    for line in path.read_text(encoding="utf-8").splitlines():
        match = HEAD.match(line)
        if match:
            current = {"id": match.group(1), "fields": {}}
            cards.append(current)
        elif line.startswith("## ") or line.startswith("### "):
            current = None
        elif current is not None and line.startswith("- **"):
            for field in FIELD.finditer(line):
                key, value = field.groups()
                if key != "Prompt":
                    current["fields"][key] = value.strip()
    return cards


def audit(name: str) -> dict:
    cards = sections(ROOT / "docs" / f"FACCION_{name.upper()}.md")
    seen = set()
    errors = []
    decisions = []
    for card in cards:
        identifier, fields = card["id"], card["fields"]
        if identifier in seen:
            errors.append(f"identificador duplicado: {identifier}")
        seen.add(identifier)
        kind = fields.get("Tipo", "")
        token = kind.startswith("Ficha")
        for field in (("Tipo", "Reglas") if token else ("Tipo", "Rareza", "Coste", "Reglas", "Sabor")):
            if not fields.get(field):
                errors.append(f"{identifier}: falta {field}")
        if kind.startswith("Unidad") or token:
            for field in (("ATQ/VID", "Movimiento") if token else ("ATQ/VID", "Alcance", "Movimiento")):
                if not fields.get(field):
                    errors.append(f"{identifier}: falta {field}")
            if token and not fields.get("Alcance"):
                decisions.append(f"{identifier}: el dosier no especifica Alcance")
        if kind.startswith("Estructura") and not fields.get("Resistencia"):
            errors.append(f"{identifier}: falta Resistencia")
    return {"faction": name, "cards_and_tokens": len(cards), "errors": errors, "pending_decisions": decisions, "entries": cards}


def main() -> None:
    audits = [audit(name) for name in ("orcos", "colosos")]
    output = ROOT / "tools" / "datos" / "dosieres-inventario.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps({"status": "draft-not-playable", "audits": audits}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for report in audits:
        print(f"{report['faction']}: {report['cards_and_tokens']} bloques, {len(report['errors'])} incidencias y {len(report['pending_decisions'])} decisiones")
        for error in report["errors"]:
            print(f"  {error}")
        for decision in report["pending_decisions"]:
            print(f"  pendiente: {decision}")


if __name__ == "__main__":
    main()
