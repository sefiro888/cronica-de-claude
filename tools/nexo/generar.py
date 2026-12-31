"""Un Nexo por facción, esculpido y ya partido en trozos por dentro.

blender -b --python tools/nexo/generar.py -- <salida> <facción,facción…|todas>

Cada GLB lleva una sola malla. El trozo al que pertenece cada vértice viaja en el
color, y una tabla en `extras` dice dónde está su centro, cuándo se suelta y
dónde cae: el juego los mueve en la tarjeta gráfica, así que agrietarse, perder
piedras y derrumbarse cuesta lo mismo que estar quieto.

El contorno de la corona sale de `src/battle/nexusForms.ts`: es el mismo que usa
el relicario del duelo.
"""
import bpy, bmesh, math, os, sys, re, json, struct, random, time
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PIEDRA, METAL, CRISTAL, DENTRO, CANAL = 0, 1, 2, 3, 4
PI = math.pi
R = random.Random(7)
def U(a, b): return R.uniform(a, b)


# ── Contornos ────────────────────────────────────────────────────────────

def formas():
    texto = open(os.path.join(RAIZ, 'src/battle/nexusForms.ts'), encoding='utf8').read()
    out = {}
    for m in re.finditer(r"^  (\w+): \{(.*?)\},\n", texto, re.M):
        cuerpo = m.group(2)
        contorno = [tuple(map(float, p.split(','))) for p in re.search(r"outline: '([^']+)'", cuerpo).group(1).split()]
        hueco = re.search(r"hole: ([\d.]+)", cuerpo)
        out[m.group(1)] = (contorno, float(hueco.group(1)) if hueco else 0)
    return out


def dentro_distancia(P, contorno, hueco):
    """Distancia al borde, positiva hacia dentro. P: (n,2)."""
    c = np.array(contorno); d = np.full(len(P), 1e9); dentro = np.zeros(len(P), bool)
    for i in range(len(c)):
        a, b = c[i], c[(i + 1) % len(c)]; ab = b - a
        t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.minimum(d, np.linalg.norm(P - (a + t[:, None] * ab), axis=1))
        cruza = (a[1] > P[:, 1]) != (b[1] > P[:, 1])
        with np.errstate(divide='ignore', invalid='ignore'):
            x = (b[0] - a[0]) * (P[:, 1] - a[1]) / (b[1] - a[1]) + a[0]
        dentro ^= cruza & (P[:, 0] < x)
    s = np.where(dentro, d, -d)
    return np.minimum(s, np.linalg.norm(P, axis=1) - hueco) if hueco else s


def suaviza(contorno, veces=1, r=.12):
    """Redondea un poco las esquinas del contorno: el metal colado no tiene aristas de papel."""
    c = [np.array(p) for p in contorno]
    for _ in range(veces):
        n = []
        for i, p in enumerate(c):
            a, b = c[i - 1], c[(i + 1) % len(c)]
            for q in (a, b):
                l = np.linalg.norm(q - p); n.append(p + (q - p) * min(r, l * .3) / l)
        c = n
    return [tuple(p) for p in c]


def isolinea(contorno, hueco, nivel, n=170, paso=.035):
    """Lazos cerrados donde la distancia al borde vale `nivel` (cuadrados que marchan)."""
    g = np.linspace(-1.12, 1.12, n); X, Y = np.meshgrid(g, g, indexing='ij')
    F = dentro_distancia(np.stack([X.ravel(), Y.ravel()], 1), contorno, hueco).reshape(n, n) - nivel
    seg = {}
    def cruce(a, b):
        fa, fb = F[a], F[b]; t = fa / (fa - fb)
        return (round(g[a[0]] + (g[b[0]] - g[a[0]]) * t, 6), round(g[a[1]] + (g[b[1]] - g[a[1]]) * t, 6))
    for i in range(n - 1):
        for j in range(n - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; s = [F[k] > 0 for k in q]
            if all(s) or not any(s): continue
            # Recorrido con el interior a la izquierda: los lazos salen ordenados.
            sale = [k for k in range(4) if s[k] and not s[(k + 1) % 4]]; entra = [k for k in range(4) if not s[k] and s[(k + 1) % 4]]
            if len(sale) == 1: pares = [(sale[0], entra[0])]
            else: pares = [(k, (k + 3) % 4) for k in sale]
            for a, b in pares: seg[cruce(q[a], q[(a + 1) % 4])] = cruce(q[b], q[(b + 1) % 4])
    lazos = []
    while seg:
        ini, sig = seg.popitem(); lazo = [ini]
        while sig != ini and sig in seg: lazo.append(sig); sig = seg.pop(sig)
        L = np.array(lazo)
        if len(L) < 6: continue
        e = np.linalg.norm(np.roll(L, -1, 0) - L, axis=1); total = e.sum()
        if total < .16: continue
        m = max(6, int(total / paso)); acum = np.concatenate([[0], np.cumsum(e)]); cerrado = np.vstack([L, L[:1]])
        t = np.linspace(0, total, m, endpoint=False)
        lazos.append(np.stack([np.interp(t, acum, cerrado[:, k]) for k in (0, 1)], 1))
    return lazos


# ── Constructores: devuelven (vértices, caras, material por cara) cerrados ─

def une(*mallas):
    V, F, M = [], [], []
    for v, f, m in mallas:
        k = len(V); V += list(v); F += [tuple(i + k for i in c) for c in f]; M += list(m)
    return V, F, M

def mueve(malla, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    from mathutils import Euler
    s = (s, s, s) if isinstance(s, (int, float)) else s
    T = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1))
    return [tuple(T @ Vector(p)) for p in malla[0]], malla[1] if s[0] * s[1] * s[2] > 0 else [tuple(reversed(c)) for c in malla[1]], malla[2]


def torno(perfil, n=48, rx=1, ry=1, lados=0, chaflan=.0, mat=PIEDRA, giro=0):
    """Perfil [(radio, z[, material del tramo que sube])] girado; con `lados`, la planta es un polígono."""
    V, F, M = [], [], []
    def radio(a):
        if not lados: return 1
        k = 2 * PI / lados; b = (a + k / 2) % k - k / 2
        return min(math.cos(k / 2) / math.cos(b), 1 - chaflan)
    for p in perfil:
        for i in range(n):
            a = 2 * PI * i / n + giro; r = p[0] * radio(a - giro); V.append((r * rx * math.cos(a), r * ry * math.sin(a), p[1]))
    for j in range(len(perfil) - 1):
        m = perfil[j + 1][2] if len(perfil[j + 1]) > 2 else mat
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n)); M.append(m)
    F.append(tuple(reversed(range(n)))); M.append(mat); F.append(tuple(range((len(perfil) - 1) * n, len(perfil) * n))); M.append(mat)
    return V, F, M


def barrido(eje, radios, n=12, mat=METAL, estria=0, plano=1):
    """Tubo que sigue un eje; `estria` marca anillos o nervios y `plano` aplasta la sección."""
    P = [Vector(p) for p in eje]; V, F, M = [], [], []
    t = (P[1] - P[0]).normalized(); u = t.orthogonal().normalized() if abs(t.y) > .9 else (Vector((0, 1, 0)) - t * t.y).normalized()
    for j, p in enumerate(P):
        d = (P[min(j + 1, len(P) - 1)] - P[max(j - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized(); w = d.cross(u)
        for i in range(n):
            a = 2 * PI * i / n; r = radios[j] * (1 + estria * math.cos(a * n / 2)); V.append(tuple(p + u * math.cos(a) * r * plano + w * math.sin(a) * r))
    for j in range(len(P) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n; F.append((a, b, b + n, a + n)); M.append(mat)
    F.append(tuple(reversed(range(n)))); M.append(mat); F.append(tuple(range((len(P) - 1) * n, len(P) * n))); M.append(mat)
    return V, F, M


def curva(puntos, n=18):
    """Catmull-Rom por los puntos dados."""
    P = [Vector(puntos[0]) * 2 - Vector(puntos[1])] + [Vector(p) for p in puntos] + [Vector(puntos[-1]) * 2 - Vector(puntos[-2])]; out = []
    for k in range(n):
        x = k / (n - 1) * (len(puntos) - 1); i = min(int(x), len(puntos) - 2); t = x - i; a, b, c, d = P[i:i + 4]
        out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out

def interp(tabla, n): x = np.linspace(0, 1, len(tabla)); return list(np.interp(np.linspace(0, 1, n), x, tabla))


def bloque(dx, dy, dz, bisel=.02, mat=PIEDRA, loc=(0, 0, 0), rot=(0, 0, 0), punta=1):
    """Sillar con las aristas matadas; `punta` estrecha la cara de arriba."""
    b = bisel; perfil = [(1 - b / dx * 1.6, -dz), (1, -dz + b), (punta, dz - b), (punta * (1 - b / dx * 1.6), dz)]
    V, F, M = [], [], []
    for e, z in perfil:
        for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            x, y = dx * e, dy * e
            for q in (((x, y - b), (x - b, y)) if sx * sy > 0 else ((x - b, y), (x, y - b))): V.append((q[0] * sx, q[1] * sy, z))
    for j in range(3):
        for i in range(8): a, c = j * 8 + i, j * 8 + (i + 1) % 8; F.append((a, c, c + 8, a + 8)); M.append(mat)
    F.append(tuple(reversed(range(8)))); M.append(mat); F.append(tuple(range(24, 32))); M.append(mat)
    return mueve((V, F, M), loc, rot)


def gema(r, h, lados=6, mat=CRISTAL, loc=(0, 0, 0), rot=(0, 0, 0), hombro=.62):
    return mueve(torno([(.02, -h), (r * .72, -h * .45), (r, h * .05), (r * hombro, h * .55), (.02, h)], n=lados, mat=mat), loc, rot)


def relieve(contorno, hueco, d0, d1, alto, mat, puntos=0):
    """Placa entre dos distancias al borde, con el alto que diga `alto(d)`, igual por las dos caras."""
    lazos0 = isolinea(contorno, hueco, d0); lazos1 = isolinea(contorno, hueco, d1) if d1 else []
    niveles = [d for d in (np.linspace(d0, d1, 5)[1:-1] if d1 else np.arange(d0 + .05, 1, .055))]
    P, E = [], []
    def lazo(L):
        k = len(P); P.extend(map(tuple, L)); E.extend((k + i, k + (i + 1) % len(L)) for i in range(len(L)))
    for L in lazos0 + lazos1: lazo(L)
    borde = len(P)
    for d in niveles:
        for L in isolinea(contorno, hueco, d, paso=.05): lazo(L)
    v2, _, tri, _, _, _ = delaunay_2d_cdt([Vector(p) for p in P], E, [], 0, 1e-5)
    Q = np.array([tuple(v) for v in v2]); D = dentro_distancia(Q, contorno, hueco)
    centros = np.array([Q[list(t)].mean(0) for t in tri]); C = dentro_distancia(centros, contorno, hueco)
    T = [t for t, c in zip(tri, C) if c > d0 - .004 and (not d1 or c < d1 + .004)]
    usados = sorted({i for t in T for i in t}); mapa = {v: i for i, v in enumerate(usados)}; n = len(usados)
    V, F = [], []
    for s in (1, -1):
        for i in usados: V.append((Q[i][0], s * -alto(D[i]), Q[i][1]))
    lados = {}
    for t in T:
        a = [mapa[i] for i in t]
        if (Q[t[1]] - Q[t[0]])[0] * (Q[t[2]] - Q[t[0]])[1] - (Q[t[1]] - Q[t[0]])[1] * (Q[t[2]] - Q[t[0]])[0] < 0: a.reverse()
        F.append(tuple(a)); F.append(tuple(i + n for i in reversed(a)))
        for i in range(3): e = (a[i], a[(i + 1) % 3]); lados[e] = lados.get(e, 0) + 1
    for (a, b) in list(lados):
        if (b, a) not in lados: F.append((b, a, a + n, b + n))
    return V, F, [mat] * len(F)


# ── Trozos ───────────────────────────────────────────────────────────────

def a_bmesh(malla, ruido=0):
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in malla[0]]
    for c, m in zip(*malla[1:]):
        try: f = bm.faces.new([vs[i] for i in c]); f.material_index = m
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    if ruido:
        from mathutils import noise
        bm.normal_update()
        for v in bm.verts:
            n = noise.noise(v.co * 7) * .6 + noise.noise(v.co * 19) * .4; muerde = max(0, noise.noise(v.co * 5 + Vector((3, 1, 7))) - .32) * 3
            v.co += v.normal * (n - muerde * 1.4) * ruido
    return bm


def normales(bm, angulo=math.radians(38)):
    """Normal de cada esquina, suave salvo en las aristas vivas."""
    bm.normal_update(); bm.faces.ensure_lookup_table(); lim = math.cos(angulo); out = []
    for f in bm.faces:
        fila = []
        for v in f.verts:
            s = Vector()
            for g in v.link_faces:
                if g.normal.dot(f.normal) > lim: s += g.normal * g.calc_area()
            fila.append(s.normalized() if s.length > 1e-9 else f.normal.copy())
        out.append(fila)
    return out


def sitios(bm, n):
    """Reparto por el punto más lejano: trozos de tamaño parecido, sin astillas."""
    P = np.array([tuple(f.calc_center_median()) for f in bm.faces]); c = P.mean(0)
    i = R.randrange(len(P)); S = [P[i] * .82 + c * .18]
    for _ in range(n - 1):
        d = np.min([np.linalg.norm(P - s, axis=1) for s in S], 0); d *= np.array([U(.75, 1) for _ in range(len(P))])
        S.append(P[int(d.argmax())] * .82 + c * .18 + np.array([U(-.015, .015) for _ in range(3)]))
    return [Vector(s) for s in S]


def parte(bm, n):
    if n <= 1: return [bm.copy()]
    S = sitios(bm, n); out = []
    for i, s in enumerate(S):
        t = bm.copy()
        for o in sorted((o for j, o in enumerate(S) if j != i), key=lambda o: (o - s).length):
            no = (o - s).normalized(); co = (o + s) / 2
            if not t.verts or max((v.co - co).dot(no) for v in t.verts) < 1e-6: continue
            r = bmesh.ops.bisect_plane(t, geom=t.verts[:] + t.edges[:] + t.faces[:], dist=1e-6, plane_co=co, plane_no=no, clear_outer=True)
            if not t.faces: break
            borde = [e for e in t.edges if len(e.link_faces) == 1]
            if not borde: continue
            g = bmesh.ops.triangle_fill(t, use_beauty=True, use_dissolve=False, edges=borde, normal=no)
            for f in g['geom']:
                if isinstance(f, bmesh.types.BMFace):
                    f.material_index = DENTRO; f.normal_update()
                    if f.normal.dot(no) < 0: f.normal_flip()
        if len(t.faces) > 3: out.append(t)
    return out


# ── Diseño ───────────────────────────────────────────────────────────────

FAMILIA = {
    'garra': 'fury orcos bestiario minotauros plaga grillete', 'columna': 'olimpo order alba tercios duna sol centauros',
    'cristal': 'arcane void fimbul shadow', 'raiz': 'nature hongos kalevala colosos', 'ola': 'marea corsarios',
    'alero': 'jade samsara', 'bloque': 'enanos forja goblins',
}
FAMILIA = {f: k for k, v in FAMILIA.items() for f in v.split()}


def pilares(familia):
    """El brazo derecho del Nexo, el que abraza la corona. El izquierdo es su espejo."""
    if familia == 'garra':
        n = 26; eje = curva([(.80, 0, .06), (1.05, 0, .42), (1.10, 0, .84), (.95, 0, 1.24), (.66, 0, 1.56)], n); r = interp([.17, .155, .13, .085, .012], n)
        r = [a * (1 + .10 * (k % 3 == 0)) for k, a in enumerate(r)]; espina = []
        for k, (h, l) in enumerate(((.30, .20), (.52, .24), (.74, .20))): p = eje[int(h * (n - 1))]; espina.append(barrido(curva([p, (p[0] + l * .7, 0, p[2] + l * .35), (p[0] + l, 0, p[2] + l)], 7), interp([.055, .035, .006], 7), 8))
        return [(barrido(eje, r, 14), 6), *((e, 1) for e in espina)]
    if familia == 'columna':
        fuste = torno([(.115, .42), (.108, .50), (.100, 1.02), (.108, 1.06)], n=40); fuste = ([(x * (1 - .10 * (i % 40 % 4 == 0)), y * (1 - .10 * (i % 40 % 4 == 0)), z) for i, (x, y, z) in enumerate(fuste[0])], fuste[1], fuste[2])
        basa = torno([(.17, .10), (.17, .17), (.14, .19), (.155, .23), (.155, .27), (.125, .30), (.125, .42)], n=28)
        capitel = torno([(.11, 1.06), (.135, 1.10, METAL), (.12, 1.13, METAL), (.175, 1.19, METAL), (.175, 1.24, METAL), (.10, 1.25, METAL)], n=28, mat=METAL)
        return [(mueve(basa, (.92, 0, 0)), 3), (mueve(fuste, (.92, 0, 0)), 4), (mueve(capitel, (.92, 0, 0)), 2), (gema(.085, .17, 6, loc=(.92, 0, 1.44)), 2)]
    if familia == 'cristal':
        out = []
        for x, y, r, h, t, k in ((.92, 0, .150, .62, -.16, 5), (1.10, .14, .095, .38, .20, 3), (.98, -.20, .085, .34, .10, 3), (.74, .16, .070, .30, -.05, 2)):
            out.append((mueve(torno([(r * .80, 0), (r, h * .5), (r * .86, h * 1.45), (.015, h * 2)], n=6, mat=CRISTAL if r > .09 else METAL), (x, y, .08), (0, t, U(0, 1))), k))
        return out
    if familia == 'raiz':
        out = []
        for k, (dy, g, l) in enumerate(((0, .125, 1), (.15, .085, .86), (-.14, .075, .74))):
            n = 24; f = k * 2.1; eje = [(x + .05 * math.sin(i * .55 + f), y + dy * (1 - i / n) + .06 * math.cos(i * .55 + f), z) for i, (x, y, z) in enumerate(curva([(1.02, 0, .02), (1.02, 0, .34 * l), (1.06, 0, .76 * l), (.88, 0, 1.18 * l), (.62, 0, 1.46 * l)], n))]
            out.append((barrido(eje, [a * U(.88, 1.14) for a in interp([g * 1.35, g, g * .86, g * .55, .010], n)], 12, METAL), 5 if not k else 3))
        for h, l in ((.55, .17), (.72, .13)): p = out[0][0][0][int(h * 24) * 12]; out.append((gema(.05, l * .6, 5, loc=(p[0] + .07, p[1], p[2] + .05), rot=(0, .7, 0)), 1))
        return out
    if familia == 'ola':
        n = 40; eje = []
        for i in range(n):
            t = i / (n - 1)
            if t < .55: k = t / .55; eje.append((.92 + .20 * math.sin(k * PI * .75), 0, .06 + k * 1.02))
            else: k = (t - .55) / .45; a = .35 + k * PI * 2.05; r = .27 * (1 - k * .74); eje.append((.79 + r * math.cos(a), 0, 1.13 + r * math.sin(a)))
        return [(barrido(eje, interp([.18, .15, .125, .10, .075, .045, .014], n), 14, METAL, plano=1.25), 7), (gema(.065, .11, 6, loc=(.79, 0, 1.15)), 1)]
    if familia == 'alero':
        out = [(mueve(torno([(.17, .08), (.17, .16), (.12, .20), (.095, .50), (.10, .56)], n=28), (.92, 0, 0)), 3)]
        for k, (z, r) in enumerate(((.56, .25), (.88, .20), (1.14, .15))):
            out.append((mueve(torno([(r * .45, 0, METAL), (r * 1.12, .025, METAL), (r * 1.18, .055, METAL), (r * .55, .11, METAL), (r * .38, .14, METAL)], n=32, lados=4, chaflan=.0, mat=METAL), (.92, 0, z), (0, 0, PI / 4)), 2))
            if k < 2: out.append((mueve(torno([(r * .46, .12, CANAL), (r * .46, .33 if not k else .27, CANAL)], n=16, mat=CANAL), (.92, 0, z)), 1))
        return out + [(gema(.045, .13, 6, loc=(.92, 0, 1.38)), 1)]
    out = []; z = .10
    for k, (a, h) in enumerate(((.20, .20), (.165, .17), (.185, .055), (.135, .19), (.155, .05), (.105, .10))):
        out.append((bloque(a, a * .95, h, .022, METAL if k in (2, 4) else PIEDRA, (.93 - k * .012, 0, z + h), (0, 0, U(-.03, .03)), punta=.93), (3, 3, 1, 3, 1, 2)[k])); z += h * 2
    return out + [(gema(.075, .12, 4, loc=(.86, 0, z + .16)), 1)]


# La Corte conserva aleros de latón; la Manada, raíces de hierro ennegrecido.
FAMILIA.update({'genios': 'alero', 'licantropos': 'raiz'})

def nexo(faccion, contorno, hueco):
    """Lista de (malla, trozos, ruido, cuándo empieza a ceder de 0 a 1)."""
    familia = FAMILIA[faccion]; P = []
    P.append((torno([(1.00, -.08), (1.02, .00), (1.00, .06), (.97, .085), (.97, .105, CANAL), (.99, .115), (.95, .15), (.90, .165)], n=72, rx=1.18, ry=.80, lados=8, chaflan=.03, giro=PI / 8), 11, .010, .30))
    P.append((torno([(1.00, .16), (1.00, .20), (.95, .225), (.92, .235), (.91, .32), (.95, .335), (.95, .36), (.86, .375)], n=64, rx=.80, ry=.56, lados=8, chaflan=.03, giro=PI / 8), 8, .008, .48))
    P.append((torno([(1.00, .37), (.96, .41), (.86, .44), (.80, .47), (.80, .50, CANAL), (.83, .51), (.80, .60), (.86, .63), (1.04, .67), (1.08, .70, METAL), (1.08, .74, METAL), (.98, .755, METAL)], n=56, rx=.50, ry=.38, lados=8, chaflan=.02, giro=PI / 8), 8, .006, .66))
    for a in range(4):
        x, y = (.93, .54) if a % 2 else (-.93, .54); y = y if a < 2 else -y
        P.append((mueve(torno([(.09, 0), (.09, .06), (.06, .08), (.07, .10, METAL), (.05, .13, METAL)], n=12), (x * .86, y * .92, .12)), 1, 0, .12))
        P.append((gema(.048, .10, 6, loc=(x * .86, y * .92, .33)), 1, 0, .16 + .2 * (3 - a), 0, .22 + .2 * (3 - a)))
    # Los brazos ceden desde la punta: una punta en el aire con el medio caído no se sostiene.
    for malla, n in pilares(familia):
        for s in (1, -1): P.append((mueve(malla, s=(s, 1, 1)) if s < 0 else malla, n, .006, .16, 0, 'punta' if s > 0 else 'punta+'))
    # La corona: aro de metal colado y, dentro, el cristal tallado a dos aguas.
    c = suaviza(contorno); w = .135 if not hueco else .10
    escala = (.60, 1.0, .50); alto = 1.36
    def aro(d): k = np.clip(d / w, 0, 1); return .045 + .085 * math.sqrt(max(0, 1 - (2 * k - 1) ** 2)) + .02 * (k > .72)
    def talla(d): return .040 + min(.125, max(0, d - w) * .62)
    P.append((mueve(relieve(c, hueco, .0, w, aro, METAL), (0, 0, alto), s=escala), 11, .003, .34, 1))
    P.append((mueve(relieve(c, hueco, w + .012, 0, talla, CRISTAL), (0, 0, alto), s=escala), 13, 0, .58, 1))
    if hueco: P.append((gema(hueco * .34, hueco * .42, 8, loc=(0, 0, alto)), 4, 0, .72, 1))
    return P


# ── Horneado por vértice y escritura ─────────────────────────────────────

def genera(faccion, contorno, hueco, salida):
    R.seed(sum(map(ord, faccion)) * 31); t0 = time.time()
    enteros, trozos, tabla = [], [], []
    todo_v, todo_f = [], []
    for malla, n, ruido, cede, *resto in nexo(faccion, contorno, hueco):
        bm = a_bmesh(malla, ruido); k = len(todo_v); bm.verts.ensure_lookup_table(); bm.verts.index_update()
        todo_v += [v.co.copy() for v in bm.verts]; todo_f += [tuple(v.index + k for v in f.verts) for f in bm.faces]
        enteros.append((bm, n, cede, resto[0] if resto else 0, resto[1] if len(resto) > 1 else None))
    sombra = BVHTree.FromPolygons(todo_v, todo_f)
    rayos = []
    for i in range(18): z = (i + .5) / 18; a = i * 2.39996; r = math.sqrt(1 - z * z); rayos.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    pos, nor, col, idx = [], [], [], []; vistos = {}
    for bm, n, cede, flota, caida in enteros:
        nn = normales(bm); arbol = BVHTree.FromBMesh(bm); bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
        # Filo gastado: lo convexo aclara, lo cóncavo guarda mugre.
        filo = []
        for v in bm.verts:
            s = sum(((e.other_vert(v).co - v.co).normalized().dot(v.normal) for e in v.link_edges), 0) / max(1, len(v.link_edges)); filo.append(max(0, min(1, .5 - s * 1.3)))
        ao = []
        for v in bm.verts:
            q = v.normal.to_track_quat('Z', 'Y'); libre = 0
            for r in rayos:
                golpe = sombra.ray_cast(v.co + v.normal * .006, q @ r, .55); libre += 1 if golpe[0] is None else golpe[3] / .55 * .7
            ao.append(libre / len(rayos))
        for t in parte(bm, n):
            trozo = len(tabla); vol = [v.co for v in t.verts]; c = sum(vol, Vector()) / len(vol); radio = float(np.mean([(p - c).length for p in vol]))
            bajo = c.z < .4; fuera = Vector((c.x, c.y, 0)); fuera = fuera.normalized() if fuera.length > .05 else Vector((U(-1, 1), U(-1, 1), 0)).normalized()
            orden = max(.02, min(.98, cede + U(-.16, .22) - (.10 if radio < .10 else 0)))
            # Una de cada tres piezas de fuera se cae de verdad al ceder, y siempre a un lado: delante está el tablero.
            mat = max(set(f.material_index for f in t.faces if f.material_index != DENTRO) or {PIEDRA}, key=lambda m: sum(f.calc_area() for f in t.faces if f.material_index == m))
            cae = max(.12, min(.97, orden + .06)) if radio < .24 and R.random() < (.42 if mat != CRISTAL else .30) else 2
            if isinstance(caida, float): orden, cae = cede, caida
            elif caida: cae = min(.96, .26 + .66 * (1 - min(1, c.z / 1.5)) + (.07 if caida[-1] == '+' else 0) + U(-.03, .03)); orden = cae - .10
            lado = 1 if c.x > 0 else -1 if c.x < 0 else R.choice((1, -1))
            suelo = (lado * U(1.22, 1.85), U(-.62, .62)); giro = Vector((U(-1, 1), U(-1, 1), U(-1, 1))).normalized()
            tabla.append(dict(c=c, radio=radio, orden=orden, semilla=R.random(), cae=cae, mat=mat, flota=flota, suelo=suelo, giro=giro, vuelta=U(1.2, 2.9) * R.choice((1, -1))))
            for f in t.faces:
                m = f.material_index; fn = f.normal; cen = f.calc_center_median(); esquinas = []
                for v in f.verts:
                    if m == DENTRO: no, a, w = fn, .75, .5
                    else:
                        _, _, i, _ = arbol.find_nearest(v.co.lerp(cen, .04)); g = bm.faces[i]
                        pesos = [1 / max(1e-6, (x.co - v.co).length) ** 2 for x in g.verts]; tot = sum(pesos)
                        no = sum((nn[i][j] * p for j, p in enumerate(pesos)), Vector()).normalized()
                        a = sum(ao[x.index] * p for x, p in zip(g.verts, pesos)) / tot; w = sum(filo[x.index] * p for x, p in zip(g.verts, pesos)) / tot
                    # Ejes del juego: Y arriba.
                    p = (v.co.x, v.co.z, -v.co.y); q = (no.x, no.z, -no.y)
                    clave = (tuple(int(round(x * 9000)) for x in p), tuple(int(round(x * 127)) for x in q), int(w * 255), int(min(1, a) * 255), m, trozo)
                    if clave not in vistos: vistos[clave] = len(pos); pos.append(clave[0]); nor.append((*clave[1], 0)); col.append((clave[2], clave[3], m * 32, trozo))
                    esquinas.append(vistos[clave])
                for i in range(1, len(esquinas) - 1): idx.append((esquinas[0], esquinas[i], esquinas[i + 1]))
            t.free()
        bm.free()
    escribe(os.path.join(salida, f'{faccion}.glb'), pos, nor, col, idx, tabla)
    print(f'NEXO {faccion}: {len(tabla)} trozos, {len(pos)} vértices, {len(idx)} caras, {time.time() - t0:.1f} s', flush=True)


def escribe(ruta, pos, nor, col, idx, tabla):
    pos = np.array(pos, np.int16); pos4 = np.zeros((len(pos), 4), np.int16); pos4[:, :3] = pos
    nor = np.array(nor, np.int8); col = np.array(col, np.uint8); idx = np.array(idx, np.uint16 if len(pos) < 65535 else np.uint32).ravel()
    partes = [pos4.tobytes(), nor.tobytes(), col.tobytes(), idx.tobytes()]; vistas, off = [], 0
    for i, p in enumerate(partes):
        vistas.append(dict(buffer=0, byteOffset=off, byteLength=len(p), target=34963 if i == 3 else 34962, **({} if i == 3 else dict(byteStride=(8, 4, 4)[i])))); off += len(p) + (-len(p) % 4)
    datos = b''.join(p + b'\0' * (-len(p) % 4) for p in partes); f = lambda x: round(float(x), 4)
    trozos = [[f(t['c'].x), f(t['c'].z), f(-t['c'].y), f(t['radio']), f(t['orden']), f(t['semilla']), f(t['cae']), t['mat'], f(t['suelo'][0]), f(t['suelo'][1]), f(t['vuelta']), t['flota'], f(t['giro'].x), f(t['giro'].y), f(t['giro'].z), 0] for t in tabla]
    js = dict(asset=dict(version='2.0', generator='Crónicas del Nexo'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[0])],
        nodes=[dict(mesh=0, name='nexo', scale=[1 / 9000] * 3)], meshes=[dict(name='nexo', extras=dict(trozos=trozos), primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, _TROZO=2), indices=3)])],
        accessors=[dict(bufferView=0, componentType=5122, count=len(pos), type='VEC3', min=pos.min(0).tolist(), max=pos.max(0).tolist()), dict(bufferView=1, componentType=5120, normalized=True, count=len(pos), type='VEC3'),
            dict(bufferView=2, componentType=5121, count=len(pos), type='VEC4'), dict(bufferView=3, componentType=5123 if idx.dtype == np.uint16 else 5125, count=len(idx), type='SCALAR')],
        bufferViews=vistas, buffers=[dict(byteLength=len(datos))])
    texto = json.dumps(js, separators=(',', ':'), ensure_ascii=False).encode(); texto += b' ' * (-len(texto) % 4)
    with open(ruta, 'wb') as h: h.write(struct.pack('<III', 0x46546C67, 2, 28 + len(texto) + len(datos)) + struct.pack('<II', len(texto), 0x4E4F534A) + texto + struct.pack('<II', len(datos), 0x004E4942) + datos)


if __name__ == '__main__':
    salida, ids = sys.argv[sys.argv.index('--') + 1:][:2]; os.makedirs(salida, exist_ok=True); F = formas()
    for f in (F if ids == 'todas' else ids.split(',')): genera(f, *F[f], salida)
