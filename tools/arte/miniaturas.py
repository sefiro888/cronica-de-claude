"""Miniaturas de las ilustraciones de carta (F60).

Lee  public/assets/cards/art/*.webp  y escribe  public/assets/cards/art-mini/*.webp
a 280 px de ancho. Solo rehace las que faltan o las que cambiaron: guarda la
huella del original en `huellas.json`, así que se puede lanzar siempre.

    python tools/arte/miniaturas.py             # genera lo que falte
    python tools/arte/miniaturas.py --comprobar # solo avisa, para las pruebas
"""
import hashlib
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2] / 'public' / 'assets' / 'cards'
ORIGEN = RAIZ / 'art'
DESTINO = RAIZ / 'art-mini'
HUELLAS = Path(__file__).with_name('miniaturas-huellas.json')
ANCHO = 280


def huella(ruta: Path) -> str:
    return hashlib.sha1(ruta.read_bytes()).hexdigest()[:12]


def reducir(nombre: str) -> None:
    with Image.open(ORIGEN / nombre) as imagen:
        imagen = imagen.convert('RGB')
        if imagen.width > ANCHO:
            imagen = imagen.resize((ANCHO, round(imagen.height * ANCHO / imagen.width)), Image.LANCZOS)
        imagen.save(DESTINO / nombre, 'WEBP', quality=64, method=6)


def main() -> int:
    conocidas = json.loads(HUELLAS.read_text('utf8')) if HUELLAS.exists() else {}
    actuales = {ruta.name: huella(ruta) for ruta in sorted(ORIGEN.glob('*.webp'))}
    pendientes = [nombre for nombre, valor in actuales.items()
                  if conocidas.get(nombre) != valor or not (DESTINO / nombre).exists()]
    if '--comprobar' in sys.argv:
        print(f'{len(pendientes)} miniaturas por rehacer', *pendientes[:10], sep='\n')
        return 1 if pendientes else 0
    DESTINO.mkdir(exist_ok=True)
    with ProcessPoolExecutor(max_workers=4) as grupo:
        list(grupo.map(reducir, pendientes, chunksize=16))
    for sobrante in DESTINO.glob('*.webp'):
        if sobrante.name not in actuales:
            sobrante.unlink()
    HUELLAS.write_text(json.dumps(actuales, indent=0, sort_keys=True), 'utf8')
    peso = sum(ruta.stat().st_size for ruta in DESTINO.glob('*.webp')) / 1e6
    print(f'{len(pendientes)} hechas, {len(actuales)} en total, {peso:.1f} MB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
