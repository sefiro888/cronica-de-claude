"""Encuadre del cuadrado de carta a partir de su lámina completa.

`tools/import_art.py` recorta siempre por el centro. En una lámina vertical con
la figura de pie eso deja la cabeza fuera o pegada al borde, y en la mesa solo
se ve el cuadrado. Aquí queda anotado desde dónde se recorta cada una de esas.

    python tools/arte/encuadre.py             # rehace las de la lista
    python tools/arte/encuadre.py id-carta …  # solo esas

Después hay que lanzar `python tools/arte/miniaturas.py`.
"""
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2] / 'public' / 'assets' / 'cards'
LADO = 640
CALIDAD = 82

# Parte de la lámina que se deja fuera por arriba: 0 pega el recorte al borde
# superior y 0.5 es el centro, que es lo que hace `import_art.py`.
ENCUADRES = {
    'aliento-primavera': 0.0,
    'angel-celestial': 0.0,
    'centinela-cristal': 0.0,
    'ciervo-sagrado': 0.0,
    'clerigo-luz': 0.0,
    'driada-manantial': 0.0,
    'eco-cronomante': 0.0,
    'esqueleto-guerrero': 0.0,
    'fenix-pavesa': 0.0,
    'gigante-magma': 0.0,
    'golem-azur': 0.0,
    'guardian-robledal': 0.0,
    'juicio-divino': 0.0,
    'nigromante-oscuro': 0.0,
    'oso-forestal': 0.0,
    'paladin-glorioso': 0.0,
    'quimera-caos': 0.0,
    'tejedora-escarcha': 0.0,
}


def encuadrar(carta: str) -> None:
    with Image.open(RAIZ / 'art-full' / f'{carta}.webp') as lamina:
        lamina = lamina.convert('RGB')
        lado = min(lamina.size)
        arriba = round((lamina.height - lado) * ENCUADRES[carta])
        izquierda = (lamina.width - lado) // 2
        recorte = lamina.crop((izquierda, arriba, izquierda + lado, arriba + lado))
        recorte.resize((LADO, LADO), Image.LANCZOS).save(RAIZ / 'art' / f'{carta}.webp', 'WEBP', quality=CALIDAD, method=6)


def main() -> int:
    cartas = sys.argv[1:] or sorted(ENCUADRES)
    sin_anotar = [carta for carta in cartas if carta not in ENCUADRES]
    if sin_anotar:
        print('Sin encuadre anotado:', *sin_anotar)
        return 1
    for carta in cartas:
        encuadrar(carta)
    print(f'{len(cartas)} cuadrados rehechos')
    return 0


if __name__ == '__main__':
    sys.exit(main())
