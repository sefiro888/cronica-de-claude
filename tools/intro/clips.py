"""Prepara los vídeos del propietario para el montaje.   python clips.py <carpeta de cine> [clip…]

Llegan a 24 fotogramas por segundo y 720 líneas; la presentación va a 30 y a 1080. Repetir uno de cada
cuatro da tirones en los vuelos de cámara, así que los intermedios se calculan siguiendo el movimiento
de cada punto (flujo óptico en los dos sentidos). Donde los dos sentidos no se ponen de acuerdo —algo
que se tapa o se destapa, espuma, fuego— no se mezcla: se usa el fotograma real más cercano.
"""
import glob
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGEN = os.path.join(AQUI, '..', 'local', 'gemini')
# plano: (archivo, segundo en que empieza, segundos que dura en la presentación, velocidad)
CLIPS = {
    'nexo': ('nexo', 0, 9.6, .972),  # el cristal estalla en 8,16 y la música lo espera en 8,4
    'fenrir': ('lobo-de-fenrir', .05, 2.4, .92),
    'toro': ('toro-alado', 1.2, 2.4, 1.),
    'sobre': ('sobre', 1.3, 7.2, 1.05),  # se rasga en 4,5 y la música lo espera a los 3,05
    'serpiente': ('serpiente-marina', .55, 4.8, 1.),
    'mamut': ('mamut', 1.7, 4.8, 1.),
    'jormun': ('serpiente-del-mundo', 5.0, 4.8, 1.),
    'bestia': ('bestia', 2.95, 4.8, 1.06),
    'asedio': ('asedio', .55, 7.2, 1.02),
}


def guarda(img, ruta):
    g = cv2.resize(img, (1920, 1080), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    g = g + .55 * (g - cv2.GaussianBlur(g, (0, 0), 1.7)) + .18 * (g - cv2.GaussianBlur(g, (0, 0), 7))
    cv2.imwrite(ruta, g.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])


def deforma(img, fx, fy, X, Y): return cv2.remap(img, X + fx, Y + fy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def intermedio(a, b, p, dis):
    ga, gb = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)
    f, r = dis.calc(ga, gb, None), dis.calc(gb, ga, None); h, w = ga.shape
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    ta, tb = -(1 - p) * p * f + p * p * r, (1 - p) ** 2 * f - p * (1 - p) * r
    A, B = deforma(a, ta[..., 0], ta[..., 1], X, Y).astype(np.float32), deforma(b, tb[..., 0], tb[..., 1], X, Y).astype(np.float32)
    # Desacuerdo entre lo que trae cada sentido: cuanto mayor, más manda el fotograma cercano.
    e = cv2.GaussianBlur(np.abs(A - B).max(2), (0, 0), 3); k = np.clip((e - 10) / 26, 0, 1)
    w1 = p * (1 - k) + (0. if p < .5 else 1.) * k
    return (A * (1 - w1[..., None]) + B * w1[..., None]).clip(0, 255).astype(np.uint8)


def tramo(trabajo):
    ruta, dest, ini, vel, cuales = trabajo; cv2.setNumThreads(2); v = cv2.VideoCapture(ruta); n, fps = int(v.get(7)), v.get(5); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setUseSpatialPropagation(True); mem = {}
    def lee(i):
        i = min(n - 1, max(0, i))
        if i not in mem:
            v.set(cv2.CAP_PROP_POS_FRAMES, i); mem[i] = v.read()[1]
            for k in [k for k in mem if k < i - 2]: del mem[k]
        return mem[i]
    for f in cuales:
        x = (ini + f / 30 * vel) * fps; i = int(x); p = x - i
        guarda(lee(i) if p < .06 else lee(i + 1) if p > .94 else intermedio(lee(i), lee(i + 1), p, dis), os.path.join(dest, f'{f:05d}.jpg'))
    return len(cuales)


if __name__ == '__main__':
    cine, quiero, T = sys.argv[1], sys.argv[2:] or list(CLIPS), []
    for c in quiero:
        arch, ini, dur, vel = CLIPS[c]; dest = os.path.join(cine, 'tomas', 'g-' + c); os.makedirs(dest, exist_ok=True); [os.remove(q) for q in glob.glob(dest + '/*.jpg')]
        L = list(range(round(dur * 30) + 5)); T += [(os.path.join(ORIGEN, arch + '.mp4'), dest, ini, vel, L[k:k + 24]) for k in range(0, len(L), 24)]
    with ProcessPoolExecutor(6) as P: print(sum(P.map(tramo, T)), 'fotogramas')
