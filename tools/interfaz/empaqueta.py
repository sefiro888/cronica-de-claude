"""Pasa las piezas de piezas.py a WebP. python tools/interfaz/empaqueta.py <carpeta con los PNG>"""
import os, sys
from PIL import Image
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'interface')
for n, w in (('marco', 900), ('cuadrado', 900), ('panel', 640), ('medallon', 300), ('separador', 1100), ('peana', 900)):
    if not os.path.exists(os.path.join(sys.argv[1], n + '.png')): continue
    i = Image.open(os.path.join(sys.argv[1], n + '.png')).convert('RGBA'); i.resize((w, round(w * i.height / i.width)), Image.LANCZOS).save(os.path.join(SAL, f'{n}-v1.webp'), quality=86, method=6, alpha_quality=92)
