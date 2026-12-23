"""Pergamino del texto de reglas y reverso oficial de las cartas.

python tools/interfaz/pergamino.py <dorso.png>
Escribe public/assets/interface/pergamino-v1.webp (elástico, va como border-image)
y dorso-nexo-v1.webp. El dorso se compone a partir del sobre del Nexo.
"""
import os, sys
import numpy as np, cv2
from PIL import Image
SAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'interface')
r = np.random.default_rng(28); H, W = 640, 1000
def nube(h, w, esc, oct=6, semilla=0):
    q = np.random.default_rng(semilla); o = np.zeros((h, w), np.float32); a = 1.
    for k in range(oct):
        n = max(2, int(esc * 2 ** k)); g = q.random((max(2, n * h // w) + 2, n + 2)).astype(np.float32); o += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); a *= .52
    o -= o.min(); return o / o.max()
y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y))
# Borde comido: la distancia al canto se perturba con dos ruidos, uno ancho y otro de fibra.
borde = d - 9 - 20 * (nube(H, W, 9, 5, 1) - .35) - 6 * (nube(H, W, 60, 3, 2) - .5); alfa = np.clip(borde / 1.6 + .5, 0, 1); dentro = np.clip(borde, 0, None)
tinta = np.array([232, 212, 170], np.float32); osc = np.array([166, 124, 74], np.float32); quema = np.array([62, 34, 16], np.float32)
m = nube(H, W, 3, 7, 3); f = nube(H, W, 26, 4, 4); fibra = cv2.GaussianBlur(r.standard_normal((H, W)).astype(np.float32), (0, 0), sigmaX=7, sigmaY=.7); fibra /= np.abs(fibra).max()
k = np.clip(.10 + .55 * (m - .42) + .22 * (f - .5) + .10 * fibra, 0, 1)[..., None]; c = tinta * (1 - k) + osc * k
v = np.exp(-dentro / 34)[..., None] * .62; c = c * (1 - v) + osc * .72 * v; v = np.exp(-dentro / 6.5)[..., None] * .92; c = c * (1 - v) + quema * v
luz = cv2.Sobel(cv2.GaussianBlur(m + .35 * f, (0, 0), 1.6), cv2.CV_32F, 1, 1, ksize=5); c *= 1 + np.clip(luz * .22, -.10, .10)[..., None]
Image.fromarray(np.dstack([np.clip(c, 0, 255), alfa * 255]).astype(np.uint8)).save(os.path.join(SAL, 'pergamino-v1.webp'), quality=84, method=6)
if len(sys.argv) > 1: Image.open(sys.argv[1]).convert('RGB').resize((720, 1075), Image.LANCZOS).save(os.path.join(SAL, 'dorso-nexo-v1.webp'), quality=84, method=6)
