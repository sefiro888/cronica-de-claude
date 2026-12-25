"""Quita el cuadro negro de los emblemas pintados sobre fondo oscuro.

Once de los 28 sigilos llegaron sobre negro y, junto al retrato del
comandante, se veían como un rectángulo pegado. Se recorre el fondo desde los
bordes y se vuelve transparente según su brillo, devolviendo el color al halo
para que no quede un cerco sucio. Lo de dentro de la figura no se toca.

    python tools/emblemas/quitar_fondo.py <carpeta con los originales> [--vista hoja.png]

Los originales con fondo están en el historial de Git: `sigil-*.webp` en el
commit 0f16f5d7. Hay que partir siempre de ellos: pasarlo dos veces sobre el
mismo archivo iría comiéndose el halo.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

CARPETA = Path(__file__).resolve().parents[2] / 'public/assets/factions'
# bajo: hasta aquí es fondo; figura: desde este brillo es dibujo; cierre: huecos oscuros que se dan por dibujo (px);
# hueco: el centro negro es un agujero de verdad y se ve a través.
AJUSTES = {
    'arcane': dict(bajo=30, figura=95, cierre=16),
    'duna': dict(bajo=62, figura=150, cierre=4),
    'fimbul': dict(bajo=20, figura=92, cierre=9),
    'fury': dict(bajo=34, figura=120, cierre=8),
    'jade': dict(bajo=10, figura=60, cierre=2, hueco=True),
    'nature': dict(bajo=36, figura=74, cierre=13),
    'olimpo': dict(bajo=12, figura=190, cierre=4),
    'order': dict(bajo=36, figura=90, cierre=6),
    'samsara': dict(bajo=10, figura=60, cierre=1, hueco=True),
    'shadow': dict(bajo=38, figura=105, cierre=3),
    'void': dict(bajo=40, figura=75, cierre=5),
}


def disco(radio: int) -> np.ndarray:
    y, x = np.ogrid[-radio:radio + 1, -radio:radio + 1]
    return x * x + y * y <= radio * radio


def recortar(imagen: Image.Image, bajo: int, figura: int, cierre: int, hueco: bool = False) -> Image.Image:
    datos = np.asarray(imagen.convert('RGBA')).astype(np.float32)
    color = datos[..., :3] * (datos[..., 3:] / 255)
    brillo = ndimage.gaussian_filter(color.max(axis=-1), 0.5)
    dentro = np.pad(brillo >= figura, 24)
    dentro = ndimage.binary_closing(dentro, disco(cierre))[24:-24, 24:-24]
    if not hueco:
        dentro = ndimage.binary_fill_holes(dentro)
    # Motas sueltas del fondo: se quedan en el halo, no son dibujo.
    grupos, cuantos = ndimage.label(dentro)
    grandes = [n for n in range(1, cuantos + 1) if (grupos == n).sum() >= 40]
    solido = np.clip(ndimage.gaussian_filter(np.isin(grupos, grandes).astype(np.float32), 0.8) * 2 - 0.55, 0, 1)
    # Sobre negro, la luz ya viene multiplicada por su transparencia: el brillo ES el alfa.
    # Donde el lienzo cortó el resplandor, se apaga antes de llegar al corte.
    orilla = ndimage.distance_transform_edt(np.pad(datos[..., 3] > 127, 1))[1:-1, 1:-1]
    halo = np.clip((brillo - bajo) / (255 - bajo), 0, 1) * np.clip((orilla - 1) / 22, 0, 1)
    alfa = solido + (1 - solido) * halo
    luz = color * (halo * 255 / np.maximum(brillo, 1))[..., None]
    mezcla = solido[..., None] * color + (1 - solido[..., None]) * luz
    limpio = np.where(alfa[..., None] > 0.01, mezcla / np.maximum(alfa[..., None], 0.01), 0)
    return Image.fromarray(np.dstack([np.clip(limpio, 0, 255), alfa * 255]).round().astype(np.uint8), 'RGBA')


def encuadrar(imagen: Image.Image, lado: int = 300, margen: int = 6) -> Image.Image:
    """Centra la figura y la hace llenar el lienzo, como los demás emblemas."""
    caja = imagen.getchannel('A').point(lambda valor: 255 if valor > 24 else 0).getbbox()
    figura = imagen.crop(caja)
    escala = (lado - 2 * margen) / max(figura.size)
    figura = figura.resize((round(figura.width * escala), round(figura.height * escala)), Image.LANCZOS)
    lienzo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    lienzo.alpha_composite(figura, ((lado - figura.width) // 2, (lado - figura.height) // 2))
    return lienzo


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('origen', type=Path)
    args.add_argument('--vista', help='solo dibuja una hoja con el antes y el después, sin guardar los emblemas')
    opciones = args.parse_args()
    vista, origen = opciones.vista, opciones.origen
    hechos = {nombre: encuadrar(recortar(Image.open(origen / f'sigil-{nombre}.webp'), **ajuste)) for nombre, ajuste in AJUSTES.items()}
    if vista:
        hoja = Image.new('RGB', (len(hechos) * 170, 510), (20, 24, 34))
        for i, (nombre, limpio) in enumerate(hechos.items()):
            for fila, (fondo, dibujo) in enumerate((((20, 24, 34), Image.open(origen / f'sigil-{nombre}.webp').convert('RGBA')), ((20, 24, 34), limpio), ((150, 120, 90), limpio))):
                celda = Image.new('RGB', (170, 170), fondo)
                menor = dibujo.resize((160, 160), Image.LANCZOS)
                celda.paste(menor, (5, 5), menor)
                hoja.paste(celda, (i * 170, fila * 170))
        hoja.save(vista)
    else:
        for nombre, limpio in hechos.items():
            limpio.save(CARPETA / f'sigil-{nombre}.webp', quality=88, method=6, alpha_quality=95)
            print(nombre, (CARPETA / f'sigil-{nombre}.webp').stat().st_size // 1024, 'KB')
