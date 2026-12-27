"""Prepara los maestros del bestiario sobre croma magenta y sus vistas de control.

Uso: python tools/arte/preparar_laminas_bestiario.py <carpeta-png-generados>
"""
from pathlib import Path
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
MASTER = ROOT / 'docs/arte-conceptual/bestiario'
WEB = ROOT / 'public/assets/bestiario'


def preparar(archivo):
    imagen = cv2.imdecode(np.fromfile(archivo, dtype=np.uint8), cv2.IMREAD_COLOR)
    b, g, r = cv2.split(imagen.astype(np.float32))
    # El fondo magenta generado tiene pequeñas variaciones en los bordes.
    # Una transición suave evita dejar una línea rosa al reducir la lámina.
    exceso = np.minimum(r, b) - g
    alfa = np.clip(1 - (exceso - 18) / 95, 0, 1)
    alfa[alfa < .08] = 0
    alfa[alfa > .96] = 1
    rgb = imagen.astype(np.float32)
    borde = (alfa > 0) & (alfa < 1)
    rgb[:, :, 0][borde] = np.minimum(b[borde], g[borde] + 20)
    rgb[:, :, 2][borde] = np.minimum(r[borde], g[borde] + 20)
    rgba = np.dstack((rgb.astype(np.uint8), (alfa * 255).astype(np.uint8)))
    ys, xs = np.where(alfa > .12)
    recorte = Image.fromarray(cv2.cvtColor(rgba[ys.min():ys.max()+1, xs.min():xs.max()+1], cv2.COLOR_BGRA2RGBA))
    # El margen se calcula sobre el lienzo final para conservar el mismo suelo visual.
    factor = 1690 / max(recorte.size)
    recorte = recorte.resize(tuple(round(v * factor) for v in recorte.size), Image.Resampling.LANCZOS)
    ancho, alto = (round(v / .88) for v in recorte.size)
    lienzo = Image.new('RGBA', (ancho, alto))
    lienzo.paste(recorte, ((ancho-recorte.width)//2, alto-round(alto*.06)-recorte.height))
    return lienzo


def main():
    MASTER.mkdir(parents=True, exist_ok=True)
    WEB.mkdir(parents=True, exist_ok=True)
    archivos = sorted(Path(sys.argv[1]).glob('*.png'))
    for archivo in archivos:
        imagen = preparar(archivo)
        imagen.save(MASTER / archivo.name, optimize=True)
        escala = 1100 / max(imagen.size)
        imagen.resize(tuple(round(v*escala) for v in imagen.size), Image.Resampling.LANCZOS).save(
            WEB / (archivo.stem + '.webp'), quality=86, method=6)
    hoja = Image.new('RGB', (1400, ((len(archivos)+4)//5)*210*2), '#ddd')
    dibujo = ImageDraw.Draw(hoja)
    for fondo in range(2):
        color = '#eeeeee' if fondo == 0 else '#222631'
        for i, archivo in enumerate(archivos):
            x = (i % 5)*280
            y = (fondo*((len(archivos)+4)//5) + i//5)*210
            dibujo.rectangle((x,y,x+279,y+209), fill=color)
            im = Image.open(WEB / (archivo.stem+'.webp')).convert('RGBA')
            im.thumbnail((260,180), Image.Resampling.LANCZOS)
            hoja.paste(im, (x+(280-im.width)//2,y+180-im.height), im)
            dibujo.text((x+8,y+187), archivo.stem, fill='#111' if fondo == 0 else '#fff')
    hoja.save(MASTER / 'hoja-control.png')


if __name__ == '__main__':
    main()
