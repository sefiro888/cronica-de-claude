"""Recorta las esencias de los 28 pueblos para los rótulos.   python esencias.py <carpeta de cine>

Las esencias del juego van sobre negro; aquí el negro se vuelve transparente y se encuadra la pieza.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
dest = os.path.join(sys.argv[1], 'esencias'); os.makedirs(dest, exist_ok=True)
for ruta in glob.glob(os.path.join(AQUI, '..', '..', 'public', 'assets', 'essences', 'grande', '*.webp')):
    img = np.asarray(Image.open(ruta).convert('RGB')).astype(float) / 255; luz = img.max(2)
    ys, xs = np.where(luz > .30); cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2; r = max(np.ptp(ys), np.ptp(xs)) / 2 * 1.10
    a = np.clip((luz - .03) / .27, 0, 1); a = a * a * (3 - 2 * a); rgba = (np.dstack([(img * 1.25).clip(0, 1) ** .88, a]) * 255).astype(np.uint8)
    Image.fromarray(rgba).crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r))).resize((360, 360), Image.LANCZOS).save(os.path.join(dest, os.path.basename(ruta)[:-5] + '.png'))
