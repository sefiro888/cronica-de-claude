"""Inventario orientativo de bocetos; un archivo presente no implica aprobación.

Los nombres son provisionales: solo la revisión humana y la integración con el
catálogo definitivo permiten considerar terminada una ilustración de carta.
"""

from pathlib import Path
import json
import re
import sys
import unicodedata


ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "docs" / "CATALOGO-ARTE-SEIS-FACCIONES.md"
ART = ROOT / "docs" / "arte-conceptual" / "seis-facciones"
FACTIONS = ("corsarios", "hongos", "enanos", "centauros", "minotauros")

# Algunos bocetos anteriores tenían nombres descriptivos más cortos.
ALIASES = {
    ("corsarios", "vigia-de-la-niebla"): "vigia",
    ("corsarios", "timonel-del-arrecife"): "timonel",
    ("corsarios", "cartografo-de-mareas-viejas"): "cartografo",
    ("corsarios", "muelle-de-las-cadenas"): "muelle-de-las-cadenas-corregida",
    ("corsarios", "almacen-de-botin"): "almacen-de-botin-corregida",
    ("corsarios", "taberna-del-sin-puerto"): "taberna-del-sin-puerto-corregida",
    ("corsarios", "astillero-de-niebla"): "astillero-de-niebla-corregida",
    ("hongos", "jardinero-de-esporas"): "jardinero",
    ("hongos", "explorador-de-las-geodas"): "explorador",
    ("hongos", "guardian-del-micelio"): "guardian",
    ("hongos", "anciano-de-las-geodas"): "anciano-de-las-geodas-alternativa",
    ("hongos", "coloso-de-la-caverna"): "coloso-de-la-caverna-alternativa",
    ("hongos", "constructor-del-micelio"): "constructor-del-micelio-alternativa",
    ("hongos", "espora-protectora"): "espora-protectora-alternativa",
    ("hongos", "sanador-de-la-comunidad"): "sanador-de-la-comunidad-alternativa",
    ("hongos", "torre-de-las-raices"): "torre-de-las-raices-alternativa",
    ("hongos", "vigia-del-puente-vivo"): "vigia-del-puente-vivo-alternativa",
    ("enanos", "cantero-del-porton"): "cantero",
    ("enanos", "escudero-de-la-puerta"): "escudero",
    ("enanos", "explorador-del-umbral"): "explorador",
    ("enanos", "maestro-de-llaves"): "maestro-de-llaves-variado-v2",
    ("enanos", "vigia-de-las-murallas"): "vigia-de-las-murallas-variado-v2",
    ("centauros", "mensajero-de-la-llanura"): "mensajero",
    ("centauros", "arquero-de-la-colina"): "arquero",
    ("centauros", "lancero-del-campamento"): "lancero",
    ("minotauros", "guerrero-del-umbral"): "guerrero",
    ("minotauros", "heraldo-de-los-reyes"): "heraldo",
    ("minotauros", "veterano-de-la-arena"): "veterano",
    ("minotauros", "campeon-de-bronce"): "campeon-de-bronce-variado-v2",
}


def slug(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value.lower())
    ascii_text = "".join(c for c in normalized if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")


def main() -> None:
    text = CATALOG.read_text(encoding="utf-8")
    as_json = "--json" in sys.argv[1:]
    report = {}
    for faction in FACTIONS:
        section = text.split(f"## {faction.capitalize()}\n", 1)[1].split("\n## ", 1)[0]
        names = []
        for category in ("Unidades", "Hechizos", "Estructuras"):
            line = re.search(rf"\*\*{category}:\*\* (.+)", section)
            if not line:
                raise ValueError(f"Falta {category} en {faction}")
            names.extend(name.strip().rstrip(".") for name in line.group(1).split(";"))
        names.insert(0, f"Esencia de {faction}")
        if len(names) != 31:
            raise ValueError(f"{faction}: se esperaban 31 nombres, hay {len(names)}")
        available = []
        missing = []
        for name in names:
            identifier = slug(name)
            filename = ALIASES.get((faction, identifier), identifier)
            (available if (ART / faction / f"{filename}.webp").exists() else missing).append(name)
        report[faction] = {"available": available, "missing": missing}
        if not as_json:
            print(f"\n{faction}: {len(available)}/31 bocetos encontrados; {len(missing)} pendientes de crear")
            for name in missing:
                print(f"  - {name}")
    if as_json:
        print(json.dumps(report, ensure_ascii=True))
    else:
        print("\nLos bocetos requieren revisión visual y no son cartas integradas.")


if __name__ == "__main__":
    main()
