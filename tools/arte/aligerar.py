"""La mesa y la mano cargan `art/`; la carta a tamaño completo, `art-full/`.

Un cuarto de millar de cartas tenía la lámina de 1024 px metida en `art/`: medio
mega por carta en la mesa, y a la mitad le faltaba la de `art-full/`, así que al
abrirla se pedía un archivo que no existe. Aquí cada cosa va a su sitio.

    python tools/arte/aligerar.py             # las que pasen de 640 px
    python tools/arte/aligerar.py --comprobar # solo las cuenta

Después hay que lanzar `python tools/arte/miniaturas.py`.
"""
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2] / 'public' / 'assets' / 'cards'
MESA, LAMINA = RAIZ / 'art', RAIZ / 'art-full'
ANCHO = 640
CALIDAD = 82


def pasada(ruta: Path) -> bool:
    with Image.open(ruta) as imagen:
        return imagen.width > ANCHO


def aligerar(nombre: str) -> tuple[int, int]:
    mesa, lamina = MESA / nombre, LAMINA / nombre
    antes = mesa.stat().st_size + (lamina.stat().st_size if lamina.exists() else 0)
    if not lamina.exists():
        shutil.copyfile(mesa, lamina)
    with Image.open(mesa) as imagen:
        chica = imagen.convert('RGB').resize((ANCHO, round(imagen.height * ANCHO / imagen.width)), Image.LANCZOS)
    chica.save(mesa, 'WEBP', quality=CALIDAD, method=6)
    return antes, mesa.stat().st_size + lamina.stat().st_size


def main() -> int:
    grandes = [ruta.name for ruta in sorted(MESA.glob('*.webp')) if pasada(ruta)]
    if '--comprobar' in sys.argv:
        print(f'{len(grandes)} por aligerar', *grandes[:10], sep='\n')
        return 1 if grandes else 0
    with ProcessPoolExecutor(max_workers=4) as grupo:
        pesos = list(grupo.map(aligerar, grandes, chunksize=8))
    print(f'{len(grandes)} aligeradas: de {sum(a for a, _ in pesos) / 1e6:.1f} a {sum(d for _, d in pesos) / 1e6:.1f} MB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
