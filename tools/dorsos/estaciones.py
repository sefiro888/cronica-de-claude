"""Los cuatro dorsos de temporada, a partir del dorso del Nexo.   python tools/dorsos/estaciones.py

No es un filtro de color sobre toda la lámina: se separan cuero, gema, oro, plata
y lacre por su tono y cada material se tiñe por su cuenta. La escarcha, el polen,
las ascuas y las hojas se pintan encima, siempre desde los bordes.
"""
import os
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter as desenfoque

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
BASE = cv2.imdecode(np.fromfile(os.path.join(RAIZ, 'public/assets/interface/dorso-nexo-v1.webp'), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255
H, W = BASE.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
hsv = cv2.cvtColor(BASE, cv2.COLOR_RGB2HSV)
tono, sat, luz = hsv[..., 0], hsv[..., 1], hsv[..., 2]
borde = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
suave = lambda m: desenfoque(m.astype(np.float32), 1.2)

frio = borde(tono, 150, 172) * (1 - borde(tono, 238, 262)) * borde(sat, .22, .42)
rojo = np.maximum(1 - borde(tono, 8, 18), borde(tono, 325, 342)) * borde(sat, .45, .62)
metal = borde(tono, 16, 26) * (1 - borde(tono, 62, 80)) * borde(sat, .16, .34)
# La gema es el hexágono central; el resto de lo azul es cuero.
hexa = np.maximum(np.abs(xx - W * .5) / (W * .152), (np.abs(xx - W * .5) * .5 / (W * .152) + np.abs(yy - H * .5) / (H * .139)) / 1.0)
gema = suave((hexa < 1.02).astype(np.float32)) * frio
cuero, rojo, metal = suave(frio) * (1 - gema), suave(rojo), suave(metal)
plata = suave((1 - borde(sat, .2, .38)) * borde(luz, .25, .4))
rng = np.random.default_rng(28)


def degradado(l, paradas):
    xs = [p[0] for p in paradas]
    return np.stack([np.interp(l, xs, [p[1][c] / 255 for p in paradas]) for c in range(3)], -1).astype(np.float32)


def ruido(escala, semilla):
    r = np.random.default_rng(semilla).standard_normal((H, W)).astype(np.float32)
    r = desenfoque(r, escala)
    return (r - r.min()) / (r.max() - r.min())


def pinta(img, mascara, color):
    m = np.clip(mascara, 0, 1)[..., None]
    return img * (1 - m) + color * m


orilla = np.minimum(np.minimum(xx, W - xx) / W, np.minimum(yy, H - yy) / W)


def escarcha(img):
    # Agujas de hielo: ruido estirado en varias direcciones y sumado por el máximo.
    total = np.zeros((H, W), np.float32)
    for k, ang in enumerate(np.linspace(0, np.pi, 7, endpoint=False)):
        n = np.random.default_rng(k).random((H, W)).astype(np.float32) ** 24
        largo = 31
        nucleo = np.zeros((largo, largo), np.float32)
        cv2.line(nucleo, (int(15 - 15 * np.cos(ang)), int(15 - 15 * np.sin(ang))), (int(15 + 15 * np.cos(ang)), int(15 + 15 * np.sin(ang))), 1, 1, cv2.LINE_AA)
        total = np.maximum(total, cv2.filter2D(n, -1, nucleo))
    total = np.clip(total / np.percentile(total, 99.4), 0, 1)
    avance = 1 - borde(orilla + (ruido(26, 3) - .5) * .16, .02, .15)
    img = pinta(img, avance * (.28 + .72 * total), np.array([.88, .96, 1], np.float32))
    return img


def motas(img, n, color, radio, semilla, alarga=0.):
    r = np.random.default_rng(semilla)
    capa = np.zeros((H, W), np.float32)
    for _ in range(n):
        x, y = r.random() * W, r.random() * H
        if min(x, W - x) / W > .3 and .2 < y / H < .8 and r.random() < .8:
            continue
        s = radio * (.4 + r.random() ** 2 * 1.4)
        cv2.ellipse(capa, (int(x), int(y)), (max(1, int(s)), max(1, int(s * (1 + alarga)))), r.random() * 40 - 20, 0, 360, float(.5 + r.random() * .5), -1, cv2.LINE_AA)
    halo = desenfoque(capa, radio * 2.2) * 2.4
    c = np.array(color, np.float32)
    return 1 - (1 - img) * (1 - np.clip(halo, 0, 1)[..., None] * c * .55) * (1 - capa[..., None] * (c * .5 + .5))


def hojas(img, n, colores, semilla, tam):
    r = np.random.default_rng(semilla)
    for _ in range(n):
        lado = r.integers(4)
        x, y = (r.random() * W, r.random() ** 2 * H * .16) if lado == 0 else (r.random() * W, H - r.random() ** 2 * H * .16) if lado == 1 else (r.random() ** 2 * W * .14, r.random() * H) if lado == 2 else (W - r.random() ** 2 * W * .14, r.random() * H)
        a, s, col = r.random() * 6.283, tam * (.6 + r.random() * .8), np.array(colores[r.integers(len(colores))], np.float32) / 255
        t = np.linspace(0, 1, 26)
        ancho = np.sin(np.pi * t ** .8) * .36
        pts = np.concatenate([np.stack([t - .5, ancho], -1), np.stack([t - .5, -ancho], -1)[::-1]]) * s
        rot = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
        q = pts @ rot.T + (x, y)
        sombra = np.zeros((H, W), np.float32)
        cv2.fillPoly(sombra, [np.round((q + (3, 5)) * 16).astype(np.int32)], .6, cv2.LINE_AA, 4)
        img = pinta(img, desenfoque(sombra, 3), np.zeros(3, np.float32))
        m = np.zeros((H, W), np.float32)
        cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 1, cv2.LINE_AA, 4)
        u = ((xx - x) * np.cos(a) + (yy - y) * np.sin(a)) / s
        v = (-(xx - x) * np.sin(a) + (yy - y) * np.cos(a)) / s
        nervio = np.exp(-(v / .012) ** 2) + .5 * np.exp(-((np.abs(v) - ((u * 7) % 1) / 7) / .01) ** 2)
        tono_h = col * (.72 + .5 * np.clip(v * 2.2 + .35, 0, 1))[..., None] * (1 + .25 * (ruido(9, 5) - .5))[..., None]
        img = pinta(img, m, np.clip(tono_h + nervio[..., None] * .16, 0, 1))
    return img


L = cv2.cvtColor(BASE, cv2.COLOR_RGB2GRAY)
ESTACIONES = {
    'invierno': dict(cuero=[(0, (4, 10, 22)), (.25, (28, 58, 96)), (.55, (116, 168, 208)), (1, (236, 248, 255))], gema=[(0, (18, 52, 96)), (.35, (104, 186, 232)), (.7, (214, 244, 255)), (1, (255, 255, 255))],
                     metal=[(0, (10, 14, 22)), (.35, (92, 110, 134)), (.7, (196, 212, 230)), (1, (255, 255, 255))], rojo=[(0, (6, 14, 40)), (.35, (30, 74, 152)), (.8, (150, 196, 255)), (1, (240, 250, 255))]),
    'primavera': dict(cuero=[(0, (4, 14, 8)), (.25, (24, 74, 42)), (.55, (108, 158, 84)), (1, (232, 246, 196))], gema=[(0, (10, 58, 36)), (.35, (48, 178, 98)), (.7, (178, 248, 158)), (1, (255, 255, 236))],
                      metal=[(0, (26, 18, 6)), (.35, (142, 112, 48)), (.7, (236, 212, 136)), (1, (255, 252, 226))], rojo=[(0, (52, 8, 32)), (.35, (196, 74, 118)), (.8, (255, 176, 200)), (1, (255, 240, 246))]),
    'verano': dict(cuero=[(0, (16, 2, 4)), (.25, (98, 18, 16)), (.55, (190, 66, 30)), (1, (255, 214, 140))], gema=[(0, (96, 12, 4)), (.35, (242, 96, 16)), (.7, (255, 202, 74)), (1, (255, 255, 224))],
                   metal=[(0, (28, 12, 2)), (.35, (164, 98, 24)), (.7, (252, 204, 96)), (1, (255, 250, 208))], rojo=[(0, (4, 4, 8)), (.35, (30, 26, 34)), (.8, (128, 110, 120)), (1, (240, 220, 220))]),
    'otono': dict(cuero=[(0, (12, 5, 8)), (.25, (62, 30, 30)), (.55, (128, 74, 52)), (1, (240, 204, 150))], gema=[(0, (72, 24, 4)), (.35, (206, 106, 22)), (.7, (252, 190, 82)), (1, (255, 248, 214))],
                  metal=[(0, (20, 8, 4)), (.35, (142, 74, 36)), (.7, (226, 156, 92)), (1, (255, 236, 200))], rojo=[(0, (6, 18, 8)), (.35, (40, 92, 48)), (.8, (150, 196, 120)), (1, (236, 250, 210))]),
}
for nombre, p in ESTACIONES.items():
    img = BASE.copy()
    img = pinta(img, cuero, degradado(np.clip(L * 1.5, 0, 1), p['cuero']))
    img = pinta(img, gema, degradado(np.clip(L * 1.12, 0, 1), p['gema']))
    img = pinta(img, metal, degradado(L, p['metal']))
    img = pinta(img, rojo, degradado(np.clip(L * 1.35, 0, 1), p['rojo']))
    if nombre == 'invierno':
        img = motas(escarcha(img), 90, (.8, .93, 1), 2.4, 4)
    elif nombre == 'primavera':
        img = pinta(img, plata * .55, degradado(L, [(0, (12, 24, 10)), (.5, (150, 190, 110)), (1, (244, 255, 220))]))
        img = motas(hojas(img, 34, [(246, 186, 204), (255, 214, 226), (236, 150, 180)], 12, 34), 80, (1, .95, .6), 2.2, 6)
    elif nombre == 'verano':
        img = pinta(img, plata * .5, degradado(L, [(0, (40, 10, 2)), (.5, (222, 130, 40)), (1, (255, 240, 190))]))
        img = motas(img, 190, (1, .55, .15), 2.6, 7, .5)
    else:
        img = pinta(img, plata * .6, degradado(L, [(0, (30, 12, 4)), (.5, (190, 108, 48)), (1, (255, 226, 170))]))
        img = hojas(img, 40, [(206, 84, 24), (226, 148, 40), (150, 44, 26), (176, 120, 44)], 21, 62)
    sale = (np.clip(img, 0, 1) * 255).astype(np.uint8)[..., ::-1]
    cv2.imencode('.webp', sale, [cv2.IMWRITE_WEBP_QUALITY, 86])[1].tofile(os.path.join(RAIZ, f'public/assets/interface/dorso-{nombre}-v1.webp'))
