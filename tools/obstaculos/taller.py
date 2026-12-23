"""Taller de obstáculos: piezas modeladas por código y horneado de texturas.

Cada pieza nace densa (con mellas, desgaste y grietas de verdad), se hornea sobre
una malla ligera y se entrega partida en trozos, para que al romper el obstáculo
en la partida se derrumbe pieza a pieza. Medidas: 1 unidad = 1 del tablero.
"""
import bpy, bmesh, math, random, os, time
from mathutils import Vector, Matrix, Euler, noise

R = random.Random(1)
PI = math.pi
TROZO = [0]
API = os.environ.get('HORNO', 'CUDA')


def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = API
    p.get_devices()
    for d in p.devices:
        d.use = d.type == API
    s.cycles.device = 'GPU'
    s.cycles.samples = 12
    s.cycles.use_denoising = False
    s.render.bake.margin = 6


def trozo(n):
    """Las piezas que se creen a partir de aquí caen juntas."""
    TROZO[0] = n


def _obj(bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), nombre='p'):
    me = bpy.data.meshes.new(nombre)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o['trozo'] = TROZO[0]
    me.materials.append(mat)
    for f in me.polygons:
        f.use_smooth = True
    return o


def aplica(o):
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    viejo = o.data
    o.modifiers.clear()
    o.data = me
    bpy.data.meshes.remove(viejo)
    for f in me.polygons:
        f.use_smooth = True
    return o


def bulto(o, vox=.012, fuerza=.02, escala=.12, fino=.006):
    """Vóxeles y dos escalas de ruido: lo que separa una caja de una piedra."""
    if vox:
        m = o.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox
    o = aplica(o)
    sem = Vector((R.uniform(0, 90), R.uniform(0, 90), R.uniform(0, 90)))
    me = o.data
    ns = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, ns):
        p = v.co
        d = noise.fractal((p + sem) / escala, 1, 2, 3) * fuerza
        c = noise.noise((p + sem) / (escala * .28))
        d -= max(0, c - .25) * fino * 3
        v.co = p + n * d
    me.update()
    return o


def _corta(bm, n, hondo=.35):
    """Mellas: planos que se llevan esquinas."""
    for _ in range(n):
        vs = [v.co.copy() for v in bm.verts]
        if len(vs) < 4:
            return
        c = sum(vs, Vector()) / len(vs)
        e = R.choice(vs)
        d = (e - c)
        nor = (d.normalized() + Vector((R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(-.5, .5)))).normalized()
        pt = c + d * (1 - hondo * R.uniform(.25, 1))
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=pt, plane_no=nor, clear_outer=True)
        ed = [g for g in r['geom_cut'] if isinstance(g, bmesh.types.BMEdge)]
        if ed:
            bmesh.ops.edgenet_fill(bm, edges=ed)


def bloque(mat, t, loc, rot=(0, 0, 0), mellas=3, vox=.011, fuerza=.008, hondo=.35, fino=.005):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    _corta(bm, mellas, hondo)
    return bulto(_obj(bm, mat, loc, rot), vox, fuerza, .1, fino)


def roca(mat, t, loc, rot=None, caras=9, vox=.011, fuerza=.014, fino=.006):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.5)
    for _ in range(caras):
        n = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * R.uniform(.24, .42), plane_no=n, clear_outer=True)
        ed = [g for g in r['geom_cut'] if isinstance(g, bmesh.types.BMEdge)]
        if ed:
            bmesh.ops.edgenet_fill(bm, edges=ed)
    bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    return bulto(_obj(bm, mat, loc, rot or (R.uniform(-.3, .3), R.uniform(-.3, .3), R.uniform(0, 6))), vox, fuerza, .12, fino)


def torno(mat, perfil, loc=(0, 0, 0), rot=(0, 0, 0), lados=40, ondas=0, hondo=0., tapa=True, medio=2 * PI):
    """Revolución de un perfil [(radio, z)…]; `ondas` talla acanaladuras."""
    bm = bmesh.new()
    an = []
    cierra = abs(medio - 2 * PI) < 1e-3
    pasos = lados if cierra else lados + 1
    for r, z in perfil:
        an.append([bm.verts.new(((r - (hondo * abs(math.sin(a * ondas / 2)) if ondas else 0)) * math.cos(a), (r - (hondo * abs(math.sin(a * ondas / 2)) if ondas else 0)) * math.sin(a), z)) for a in (medio * i / lados for i in range(pasos))])
    for a, b in zip(an, an[1:]):
        for i in range(pasos if cierra else pasos - 1):
            j = (i + 1) % pasos
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if tapa:
        bm.faces.new(an[0][::-1])
        bm.faces.new(an[-1])
    return _obj(bm, mat, loc, rot)


def columna(mat, r, h, loc, rot=(0, 0, 0), rota=True, basa=True, estrias=14, vox=.010):
    p = []
    if basa:
        p += [(r * 1.45, 0), (r * 1.45, r * .3), (r * 1.25, r * .42), (r * 1.3, r * .6), (r * 1.05, r * .8)]
    z0 = p[-1][1] if p else 0
    p += [(r * (1 - .08 * i / 8), z0 + (h - z0) * i / 8) for i in range(1 if basa else 0, 9)]
    o = torno(mat, p, loc, rot, lados=estrias * 5, ondas=estrias, hondo=r * .13)
    if rota:
        bm = bmesh.new(); bm.from_mesh(o.data)
        n = Vector((R.uniform(-.7, .7), R.uniform(-.7, .7), 1)).normalized()
        g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, h * .86), plane_no=n, clear_outer=True)
        ed = [x for x in g['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]
        bmesh.ops.edgenet_fill(bm, edges=ed)
        bm.to_mesh(o.data); bm.free()
    return bulto(o, vox, .006, .07, .006)


def cristal(mat, r, h, loc, rot=(0, 0, 0), lados=6):
    bm = bmesh.new()
    a0 = R.uniform(0, 1)
    k = R.uniform(.62, .78)
    an = []
    for rr, z in ((r * .72, 0), (r, h * .18), (r * .92, h * k)):
        an.append([bm.verts.new((rr * R.uniform(.92, 1.08) * math.cos(a0 + 2 * PI * i / lados), rr * R.uniform(.92, 1.08) * math.sin(a0 + 2 * PI * i / lados), z + (R.uniform(-.04, .04) * h if z > h * .3 else 0))) for i in range(lados)])
    pico = bm.verts.new((r * R.uniform(-.3, .3), r * R.uniform(-.3, .3), h))
    for a, b in zip(an, an[1:]):
        for i in range(lados):
            j = (i + 1) % lados
            bm.faces.new((a[i], a[j], b[j], b[i]))
    for i in range(lados):
        bm.faces.new((an[-1][i], an[-1][(i + 1) % lados], pico))
    bm.faces.new(an[0][::-1])
    o = _obj(bm, mat, loc, rot, 'cristal')
    m = o.modifiers.new('b', 'BEVEL'); m.width = r * .07; m.segments = 2
    o = aplica(o)
    for f in o.data.polygons:
        f.use_smooth = False
    return o


def tubo(mat, puntos, radios, loc=(0, 0, 0), rot=(0, 0, 0), lados=12, suave=8, ruido=.0, plano=1.):
    """Barrido por una curva suave (raíces, huesos, sogas, tuberías)."""
    P = [Vector(p) for p in puntos]
    if not isinstance(radios, (list, tuple)):
        radios = [radios] * len(P)
    q, rr = [], []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for s in range(suave):
            t = s / suave
            q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
            rr.append(radios[i] + (radios[i + 1] - radios[i]) * t)
    q.append(P[-1]); rr.append(radios[-1])
    bm = bmesh.new()
    an = []
    up = Vector((0, 0, 1)) if abs((q[1] - q[0]).normalized().z) < .9 else Vector((1, 0, 0))
    for i, p in enumerate(q):
        t = (q[min(i + 1, len(q) - 1)] - q[max(i - 1, 0)]).normalized()
        x = t.cross(up)
        x = x.normalized() if x.length > 1e-4 else Vector((1, 0, 0))
        y = t.cross(x).normalized()
        up = -y if y.dot(up) < 0 else y
        y = up
        k = rr[i] * (1 + ruido * noise.noise(p * 14))
        an.append([bm.verts.new(p + (x * math.cos(2 * PI * j / lados) + y * math.sin(2 * PI * j / lados) * plano) * max(k, .0008)) for j in range(lados)])
    for a, b in zip(an, an[1:]):
        for j in range(lados):
            bm.faces.new((a[j], a[(j + 1) % lados], b[(j + 1) % lados], b[j]))
    bm.faces.new(an[0][::-1]); bm.faces.new(an[-1])
    return _obj(bm, mat, loc, rot, 'tubo')


def tabla(mat, t, loc, rot=(0, 0, 0), rota=.0):
    """Madera: veta en relieve y puntas astilladas."""
    bm = bmesh.new()
    nx = max(6, int(t[0] / .02))
    bmesh.ops.create_grid(bm, x_segments=nx, y_segments=6, size=.5)
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    bmesh.ops.translate(bm, vec=(0, 0, 1), verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)])
    s = R.uniform(0, 50)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z - .5
        if rota and abs(x) > .499 and (x > 0 or rota > 1):
            x -= math.copysign(R.uniform(0, .16) * min(1, rota), x)
        e = .10 * noise.noise(Vector((x * 2 + s, y * 9, s)))
        v.co = Vector((x * t[0], y * t[1] * (1 + .5 * e), (z * (1 + e)) * t[2] + .06 * t[2] * noise.noise(Vector((x * 3, s, 1))) * 6))
    o = _obj(bm, mat, loc, rot, 'tabla')
    m = o.modifiers.new('b', 'BEVEL'); m.width = min(t) * .12; m.segments = 2; m.limit_method = 'ANGLE'
    return aplica(o)


def tronco(mat, r, h, loc, rot=(0, 0, 0), punta=False, roto=False):
    pts = [(R.uniform(-.1, .1) * r * (0 if i in (0, 6) else 1), R.uniform(-.1, .1) * r, h * i / 6) for i in range(7)]
    rr = [r * (1.12 if i == 0 else 1 - .05 * i) for i in range(7)]
    if punta:
        rr[-1] = r * .06; rr[-2] = r * .72
    o = tubo(mat, pts, rr, loc, rot, lados=30, suave=5, ruido=.1)
    s = R.uniform(0, 99)
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        k = 1 + .07 * noise.noise(Vector((math.cos(a) * 5, math.sin(a) * 5, v.co.z * 3 / max(r, .02) * .1 + s)))
        v.co.x *= k; v.co.y *= k
        if roto and v.co.z > h * .97:
            v.co.z += R.uniform(-.25, .2) * r * 2.4
    return o


def anillo(mat, R1, r, loc=(0, 0, 0), rot=(0, 0, 0), esc=(1, 1, 1), seg=26, lados=10, arco=2 * PI):
    n = seg
    pts = [(R1 * math.cos(arco * i / n), R1 * math.sin(arco * i / n)) for i in range(n + (0 if arco > 6.28 else 1))]
    bm = bmesh.new(); an = []
    for i, (x, y) in enumerate(pts):
        a = arco * i / n
        an.append([bm.verts.new(((R1 + r * math.cos(2 * PI * j / lados)) * math.cos(a) * esc[0], (R1 + r * math.cos(2 * PI * j / lados)) * math.sin(a) * esc[1], r * math.sin(2 * PI * j / lados) * esc[2])) for j in range(lados)])
    m = len(an)
    for i in range(m if arco > 6.28 else m - 1):
        for j in range(lados):
            bm.faces.new((an[i][j], an[(i + 1) % m][j], an[(i + 1) % m][(j + 1) % lados], an[i][(j + 1) % lados]))
    if arco < 6.28:
        bm.faces.new(an[0]); bm.faces.new(an[-1][::-1])
    return _obj(bm, mat, loc, rot, 'anillo')


def cadena(mat, a, b, n, r=.018, comba=.06):
    A, B = Vector(a), Vector(b)
    for i in range(n):
        t = (i + .5) / n
        p = A.lerp(B, t) - Vector((0, 0, comba * 4 * t * (1 - t)))
        t2 = t + .02
        q = A.lerp(B, t2) - Vector((0, 0, comba * 4 * t2 * (1 - t2)))
        d = (q - p).to_track_quat('X', 'Z').to_euler()
        o = anillo(mat, r, r * .27, p, d, (1.5, .85, 1), 14, 7)
        if i % 2:
            o.rotation_euler = ((q - p).to_track_quat('X', 'Z') @ Euler((PI / 2, 0, 0)).to_quaternion()).to_euler()


def engranaje(mat, r, g, loc, rot=(0, 0, 0), dientes=12, radios=5, roto=0):
    bm = bmesh.new()
    n = dientes * 8
    ex, inn = [], []
    for i in range(n):
        a = 2 * PI * i / n
        d = (i % 8)
        k = r * (1.0 if d in (0, 1, 2, 3) else .84)
        if roto and a < roto:
            k = r * R.uniform(.7, .82)
        ex.append((k * math.cos(a), k * math.sin(a)))
        inn.append((r * .66 * math.cos(a), r * .66 * math.sin(a)))
    def capa(pts, z): return [bm.verts.new((x, y, z)) for x, y in pts]
    A, B, C, D = capa(ex, g / 2), capa(ex, -g / 2), capa(inn, g / 2), capa(inn, -g / 2)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((A[i], A[j], C[j], C[i])); bm.faces.new((B[j], B[i], D[i], D[j])); bm.faces.new((A[j], A[i], B[i], B[j])); bm.faces.new((C[i], C[j], D[j], D[i]))
    o = _obj(bm, mat, loc, rot, 'engranaje')
    m = o.modifiers.new('b', 'BEVEL'); m.width = g * .12; m.segments = 2; m.limit_method = 'ANGLE'
    aplica(o)
    M = Euler(rot).to_matrix()
    caja(mat, (r * .3, r * .3, g * 1.5), loc, rot, bisel=r * .08)
    for i in range(radios):
        a = 2 * PI * i / radios
        q = (M @ Euler((0, 0, a)).to_matrix()).to_euler()
        caja(mat, (r * .62, r * .15, g * .7), Vector(loc) + M @ Vector((r * .38 * math.cos(a), r * .38 * math.sin(a), 0)), q, bisel=.004)
    return o


def caja(mat, t, loc, rot=(0, 0, 0), bisel=.006, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    o = _obj(bm, mat, loc, rot, 'caja')
    m = o.modifiers.new('b', 'BEVEL'); m.width = bisel; m.segments = seg
    return aplica(o)


def remaches(mat, pts, r=.012, rot=(0, 0, 0)):
    for p in pts:
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=r); bmesh.ops.scale(bm, vec=(1, 1, .7), verts=bm.verts)
        _obj(bm, mat, p, rot, 'remache')


def tela(mat, w, h, loc, rot=(0, 0, 0), ondas=3, vuelo=.03, rasgado=.12, g=.006):
    bm = bmesh.new(); nx, nz = 26, 30; V = []
    s = R.uniform(0, 40)
    for j in range(nz + 1):
        V.append([])
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            largo = 1 - rasgado * max(0, noise.noise(Vector((u * 7 + s, 1, 2))) + .4) * 1.5
            y = vuelo * math.sin(u * ondas * PI + v * 2.4 + s) * (.25 + v) + .4 * vuelo * noise.noise(Vector((u * 5, v * 5, s)))
            V[-1].append(bm.verts.new(((u - .5) * w * (1 - .06 * v), y, -v * h * largo)))
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    o = _obj(bm, mat, loc, rot, 'tela')
    m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = g; m.offset = 0
    return aplica(o)


def esfera(mat, t, loc, rot=(0, 0, 0), sub=4, ruido=0., esc=.1):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=.5); bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    o = _obj(bm, mat, loc, rot, 'esfera')
    return bulto(o, 0, ruido, esc, ruido * .3) if ruido else o


def funde(objs, vox=.008, fuerza=.004, escala=.06, suave=4):
    """Une volúmenes en una sola masa esculpida (cráneos, setas, cabezas)."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    m = o.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox
    if suave:
        q = o.modifiers.new('s', 'SMOOTH'); q.iterations = suave; q.factor = .5
    o = aplica(o)
    return bulto(o, 0, fuerza, escala, fuerza * .4)


def resta(o, corte):
    m = o.modifiers.new('r', 'BOOLEAN'); m.object = corte; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    o = aplica(o)
    bpy.data.objects.remove(corte)
    return o


def coloca(objs, loc, rot=(0, 0, 0), s=1.):
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
    bpy.context.view_layer.update()
    for o in objs:
        o.matrix_world = M @ o.matrix_world
    return objs


def nuevos(f):
    antes = set(bpy.context.scene.objects)
    f()
    return [o for o in bpy.context.scene.objects if o not in antes]


# ── Conjuntos ────────────────────────────────────────────────────────────
def calavera(mat, s, loc, rot=(0, 0, 0), cuernos=None, matc=None):
    """Cráneo humano sencillo mirando a −Y."""
    c = esfera(mat, (.78, .95, .80), (0, .06, .20)); p = esfera(mat, (.56, .42, .5), (0, -.27, -.05)); m = esfera(mat, (.44, .34, .22), (0, -.27, -.32)); z1 = esfera(mat, (.24, .22, .16), (.25, -.30, .0)); z2 = esfera(mat, (.24, .22, .16), (-.25, -.30, .0)); ce = esfera(mat, (.66, .2, .16), (0, -.36, .19))
    o = funde([c, p, m, z1, z2, ce], .022, .01, .2, 6)
    for x in (-.17, .17):
        o = resta(o, esfera(mat, (.23, .34, .21), (x, -.50, .06), (0, 0, x)))
    o = resta(o, esfera(mat, (.10, .26, .16), (0, -.50, -.12)))
    for i in range(-3, 4):
        o = resta(o, caja(mat, (.012, .2, .10), (i * .052, -.47, -.29), bisel=.002))
    ob = [o]
    if cuernos:
        for sx in (-1, 1):
            ob.append(tubo(matc or mat, [(sx * .30, .05, .32), (sx * .62, .02, .42), (sx * .86, -.10, .72), (sx * .80, -.22, 1.05)], [.13, .11, .07, .012], lados=14, ruido=.12))
    return coloca(ob, loc, rot, s)


def hueso(mat, a, b, r):
    A, B = Vector(a), Vector(b); d = B - A
    o = tubo(mat, [A, A + d * .15, A + d * .5, A + d * .85, B], [r * 1.5, r * .9, r * .75, r * .9, r * 1.5], lados=12)
    n = d.normalized().orthogonal() * r * .9
    for p in (A, B):
        for k in (-1, 1):
            esfera(mat, (r * 2.4,) * 3, p + n * k, sub=2)
    return o


def seta(mt, mp, r, h, loc, inc=(0, 0), luz=None):
    x, y, z = loc
    top = Vector((x + inc[0], y + inc[1], z + h))
    tubo(mp, [(x, y, z), (x + inc[0] * .25, y + inc[1] * .25, z + h * .5), top], [r * .34, r * .2, r * .24], lados=14, ruido=.15)
    q = (inc[1] * -1.2 / max(h, .1), inc[0] * 1.2 / max(h, .1), R.uniform(0, 6))
    pr = [(r * .02, r * .62), (r * .4, r * .56), (r * .75, r * .36), (r * .98, r * .06), (r, -.05 * r), (r * .9, -.09 * r), (r * .5, .06 * r), (r * .2, .1 * r)]
    o = torno(mt, pr, top, q, lados=44, tapa=True)
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1
    aplica(o)
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x); v.co.z += r * .06 * math.sin(a * 5 + r * 90) * (v.co.xy.length / r) ** 2
    if luz:
        n = 26
        for i in range(n):
            a = 2 * PI * i / n
            c = caja(luz, (r * .66, r * .018, r * .10), (0, 0, 0), (0, .12, a), .001)
            coloca([c], top, q); c.location += Euler(q).to_matrix() @ Vector((math.cos(a) * r * .52, math.sin(a) * r * .52, -r * .04))
    return o


def raiz(mat, base, dirs, r, largo):
    for a in dirs:
        p = Vector(base); d = Vector((math.cos(a), math.sin(a), 0)); pts = [p]
        for i in range(1, 6):
            t = i / 5
            pts.append(Vector(base) + d * largo * t + Vector((R.uniform(-.03, .03), R.uniform(-.03, .03), 0)) + Vector((0, 0, -base[2] * min(1, t * 1.5) + .02 * math.sin(t * 7))))
        tubo(mat, pts, [r, r * .8, r * .55, r * .4, r * .25, r * .06], lados=12, ruido=.25)


def hoja(mat, l, w, loc, rot):
    bm = bmesh.new(); n = 8; A = []
    for i in range(n + 1):
        t = i / n; k = w * math.sin(PI * min(1, t * .92 + .06)) ** .8 * (1 - t * .3); z = -l * .28 * t * t
        A.append((bm.verts.new((l * t, -k / 2, z + k * .25)), bm.verts.new((l * t, 0, z)), bm.verts.new((l * t, k / 2, z + k * .25))))
    for a, b in zip(A, A[1:]):
        bm.faces.new((a[0], b[0], b[1], a[1])); bm.faces.new((a[1], b[1], b[2], a[2]))
    o = _obj(bm, mat, loc, rot, 'hoja'); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .004
    return aplica(o)


def helecho(mat, loc, n=7, l=.2, w=.05):
    for i in range(n):
        hoja(mat, l * R.uniform(.7, 1.1), w, loc, (R.uniform(-.2, .2), R.uniform(-1.0, -.35), 2 * PI * i / n + R.uniform(-.3, .3)))


def hiedra(mt, mh, pts, hojas=16, r=.008, t=.05):
    tubo(mt, pts, r, lados=6, suave=8, ruido=.3)
    P = [Vector(p) for p in pts]
    for i in range(hojas):
        k = R.uniform(0, len(P) - 1.001); j = int(k); p = P[j].lerp(P[j + 1], k - j)
        hoja(mh, t * R.uniform(.7, 1.3), t * .8, p + Vector((R.uniform(-.015, .015), R.uniform(-.02, .005), R.uniform(-.01, .02))), (R.uniform(-.6, .6), R.uniform(-.9, .6), R.uniform(0, 6.28)))


def espada(ma, mg, l, loc, rot):
    def f():
        bm = bmesh.new(); w = l * .055
        A = [bm.verts.new(p) for p in ((-w, 0, l * .24), (0, -w * .28, l * .24), (w, 0, l * .24), (0, w * .28, l * .24))]; B = [bm.verts.new(p) for p in ((-w * .85, 0, l * .88), (0, -w * .24, l * .88), (w * .85, 0, l * .88), (0, w * .24, l * .88))]; t = bm.verts.new((0, 0, l))
        for i in range(4):
            bm.faces.new((A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i])); bm.faces.new((B[i], B[(i + 1) % 4], t))
        bm.faces.new(A[::-1]); o = _obj(bm, ma, nombre='hoja')
        for p in o.data.polygons: p.use_smooth = False
        caja(mg, (l * .3, l * .035, l * .035), (0, 0, l * .23), bisel=.004); tubo(mg, [(0, 0, 0), (0, 0, l * .22)], l * .017, lados=10); esfera(mg, (l * .06,) * 3, (0, 0, -.01 * l), sub=2)
    coloca(nuevos(f), loc, rot)


def lanza(mm, ma, l, loc, rot, hoja_=.16):
    def f():
        tubo(mm, [(0, 0, 0), (.003, 0, l * .5), (0, 0, l)], l * .014, lados=8, ruido=.1); cristal(ma, l * .04, l * hoja_, (0, 0, l * .98), lados=4)
    coloca(nuevos(f), loc, rot)


def escudo(mm, mb, r, loc, rot, umbo=True, emblema=None):
    def f():
        torno(mm, [(r * .01, r * .20), (r * .4, r * .17), (r * .8, r * .06), (r * .96, 0), (r * .96, -r * .05), (r * .4, r * .10), (r * .01, r * .13)], lados=48)
        anillo(mb, r * .95, r * .06, (0, 0, 0), seg=44)
        if umbo: esfera(mb, (r * .5, r * .5, r * .32), (0, 0, r * .18), sub=3)
        if emblema: emblema(r)
    coloca(nuevos(f), loc, rot)


def barril(mm, mh, r, h, loc, rot=(0, 0, 0)):
    def f():
        n = 14
        for i in range(n):
            a = 2 * PI * i / n; w = 2 * r * math.sin(PI / n) * .98
            bm = bmesh.new(); L = []
            for k in range(9):
                t = k / 8; rr = r * (.82 + .18 * math.sin(PI * t))
                L.append([bm.verts.new((rr * dr, s * w / 2 * rr / r, h * t)) for dr, s in ((1, -1), (1, 1), (.9, 1), (.9, -1))])
            for p, q in zip(L, L[1:]):
                for j in range(4): bm.faces.new((p[j], p[(j + 1) % 4], q[(j + 1) % 4], q[j]))
            bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); _obj(bm, mm, (0, 0, 0), (0, 0, a))
        for t in (.12, .3, .7, .88):
            anillo(mh, r * (.83 + .18 * math.sin(PI * t)), r * .045, (0, 0, h * t), esc=(1, 1, 1.9), seg=36, lados=8)
        torno(mm, [(r * .78, h * .94), (r * .78, h * .96)], lados=24); torno(mm, [(r * .78, h * .04), (r * .78, h * .06)], lados=24)
    coloca(nuevos(f), loc, rot)


# ── Materiales ───────────────────────────────────────────────────────────
def material(nombre, c1, c2, borde=None, rugoso=.85, metal=0., grieta=None, brasa=None, cubre=None, cuanto=.5, umbral=.55, sucio=(.05, .04, .03), relieve=.35, grano=16, veta=None, brillo=None, luz=1., banda=None):
    """c1/c2: colores; borde: arista gastada; grieta: densidad; brasa: color que arde
    dentro; cubre: lo que se posa encima (musgo, nieve, arena); veta: eje de fibra;
    brillo: color emisivo uniforme."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    def nd(t, **k):
        n = N.new('ShaderNode' + t)
        for a, b in k.items():
            if a.startswith('_'): n.inputs[a[1:].replace('_', ' ')].default_value = b
            else: setattr(n, a, b)
        return n
    def rgb(c): return (*c, 1) if len(c) == 3 else c
    def mez(a, b, f, modo='MIX'):
        n = nd('MixRGB'); n.blend_type = modo
        for i, v in ((0, f), (1, a), (2, b)):
            if hasattr(v, 'links'): L.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v if i == 0 else rgb(v)
        return n.outputs[0]
    def mat_(op, a, b=0., c=None, tope=False):
        n = nd('Math'); n.operation = op; n.use_clamp = tope
        for i, v in enumerate((a, b) if c is None else (a, b, c)):
            if hasattr(v, 'links'): L.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    def paso(v, a, b):
        n = nd('MapRange'); n.interpolation_type = 'SMOOTHSTEP'; L.new(v, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    geo = nd('NewGeometry'); pos = geo.outputs['Position']
    if veta:
        mp = nd('Mapping'); L.new(nd('TexCoord').outputs['Generated'], mp.inputs[0])
        mp.inputs['Scale'].default_value = tuple(1.2 if e == veta else 14 for e in 'xyz'); vec = mp.outputs[0]
    else: vec = pos
    def ruido(s, det=5, w=0.):
        n = nd('TexNoise'); L.new(vec if veta and s > 3 else pos, n.inputs['Vector']); n.inputs['Scale'].default_value = s if not (veta and s > 3) else s * .16; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = .6; n.inputs['Distortion'].default_value = w; return n.outputs[0]
    g, f = ruido(5, 4, .4), ruido(grano, 7)
    col = mez(c1, c2, paso(g, .35, .68)); col = mez(col, mez(col, (0, 0, 0), .45), mat_('MULTIPLY', paso(f, .5, .75), .55)); col = mez(col, mez(col, (1, 1, 1), .22), mat_('MULTIPLY', paso(f, .48, .25), .6))
    if banda:
        w = nd('TexWave'); w.bands_direction = 'Z'; L.new(pos, w.inputs[0]); w.inputs['Scale'].default_value = banda[1]; w.inputs['Distortion'].default_value = 3; col = mez(col, banda[0], mat_('MULTIPLY', w.outputs[1], .5))
    alt = mat_('ADD', mat_('MULTIPLY', f, .7), mat_('MULTIPLY', ruido(grano * 4, 4), .3))
    emi = (0, 0, 0)
    if brasa: brasa = tuple(c ** 1.4 for c in brasa); luz = min(luz, 1.)
    if grieta:
        d = nd('VectorMath'); d.operation = 'ADD'; L.new(pos, d.inputs[0]); nn = nd('TexNoise'); L.new(pos, nn.inputs['Vector']); nn.inputs['Scale'].default_value = 9; s = nd('VectorMath'); s.operation = 'SCALE'; L.new(nn.outputs[1], s.inputs[0]); s.inputs['Scale'].default_value = .14; L.new(s.outputs[0], d.inputs[1])
        v = nd('TexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; L.new(d.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = grieta
        fino_ = paso(v.outputs[0], .055, .012); fino_ = mat_('MULTIPLY', fino_, paso(ruido(4, 2), .36, .52)); alt = mat_('SUBTRACT', alt, mat_('MULTIPLY', fino_, 1.6))
        col = mez(col, (.02, .017, .015), mat_('MULTIPLY', fino_, .85))
        if brasa:
            hal = mat_('MULTIPLY', paso(v.outputs[0], .11, .0), paso(ruido(4, 2), .46, .60)); emi = mez(emi, brasa, mat_('MULTIPLY', mat_('ADD', mat_('MULTIPLY', mat_('MULTIPLY', fino_, paso(ruido(3.2, 2), .44, .56)), 1.), mat_('MULTIPLY', hal, .14)), luz))
    if borde:
        col = mez(col, borde, mat_('MULTIPLY', paso(geo.outputs['Pointiness'], .515, .60), .85))
    ao = nd('AmbientOcclusion'); ao.samples = 12; ao.inputs['Distance'].default_value = .16; a = ao.outputs[1]
    col = mez(sucio, col, paso(a, .15, .8)); col = mez(mez(col, sucio, .55), col, paso(nd('SeparateXYZ').outputs[2], 0, .001)) if False else col
    sz = nd('SeparateXYZ'); L.new(pos, sz.inputs[0]); col = mez(col, mez(col, sucio, .6), paso(sz.outputs[2], .16, .0))
    rug = rugoso; met = metal
    if cubre:
        nz = nd('SeparateXYZ'); L.new(geo.outputs['Normal'], nz.inputs[0]); k = mat_('ADD', nz.outputs[2], mat_('MULTIPLY', mat_('SUBTRACT', ruido(7, 5), .5), 1.7)); k = paso(k, 1.0 - cuanto - .05, 1.0 - cuanto + .16); k = mat_('MULTIPLY', k, paso(a, .1, .5)) if umbral else k
        c = mez(cubre, mez(cubre, (0, 0, 0), .5), paso(ruido(38, 4), .42, .72)); col = mez(col, c, k); rug = mat_('ADD', mat_('MULTIPLY', k, .95 - rugoso), rugoso); met = mat_('MULTIPLY', mat_('SUBTRACT', 1, k), metal); alt = mat_('ADD', alt, mat_('MULTIPLY', k, .5))
        if grieta and brasa: emi = mez(emi, (0, 0, 0), k)
    if metal: rug = mat_('ADD', rug, mat_('MULTIPLY', mat_('SUBTRACT', f, .5), .5), tope=True)
    if brillo:
        brillo = tuple((c / max(brillo)) ** 1.7 * max(brillo) for c in brillo); luz = min(luz, 1.1)
        emi = mez(brillo, mez(brillo, (1, 1, 1), .16), paso(ruido(6, 3), .5, .8)); emi = mez((0, 0, 0), emi, luz)
    orm = nd('CombineColor'); orm.inputs[0].default_value = 1
    for i, v in ((1, rug), (2, met)):
        if hasattr(v, 'links'): L.new(v, orm.inputs[i])
        else: orm.inputs[i].default_value = v
    bump = nd('Bump'); bump.inputs['Strength'].default_value = relieve; bump.inputs['Distance'].default_value = .012; L.new(alt, bump.inputs['Height'])
    em = nd('Emission'); df = nd('BsdfDiffuse'); L.new(bump.outputs[0], df.inputs['Normal']); out = nd('OutputMaterial')
    if not hasattr(emi, 'links'): e = nd('RGB'); e.outputs[0].default_value = rgb(emi); emi = e.outputs[0]
    m['luce'] = bool(brasa or brillo)
    m['_'] = 1
    SAL[m.name] = {'color': col, 'orm': orm.outputs[0], 'emi': emi, 'em': em, 'df': df, 'out': out}
    return m


SAL = {}


def _conecta(que):
    for m in bpy.data.materials:
        s = SAL.get(m.name)
        if not s: continue
        L = m.node_tree.links
        if que == 'normal': L.new(s['df'].outputs[0], s['out'].inputs[0])
        else: L.new(s[que], s['em'].inputs[0]); L.new(s['em'].outputs[0], s['out'].inputs[0])


def hornea(nombre, salida, tris=9000, tam=1024, foto=None):
    """Malla ligera + texturas horneadas + trozos sueltos, a un .glb."""
    t0 = time.time(); S = bpy.context.scene; vl = bpy.context.view_layer
    piezas = [o for o in S.objects if o.type == 'MESH']
    luce = any(m and m.get('luce') for o in piezas for m in o.data.materials)
    vl.update()
    for o in piezas:
        o.data.transform(o.matrix_world); o.matrix_world = Matrix(); o.data.update()
    grupos = {}
    for o in piezas: grupos.setdefault(o['trozo'], []).append(o)
    total = sum(len(p.vertices) - 2 for o in piezas for p in o.data.polygons)
    img = {k: bpy.data.images.new(f'{nombre}-{k}', tam, tam, alpha=False, is_data=k != 'color' and k != 'emi') for k in ('color', 'orm', 'normal', 'emi')}
    bajos = []
    for g, os_ in sorted(grupos.items()):
        cop = []
        for o in os_:
            c = o.copy(); c.data = o.data.copy(); S.collection.objects.link(c)
            t = sum(len(p.vertices) - 2 for p in c.data.polygons)
            # Las piezas pequeñas conservan proporcionalmente más caras: son las que dan la silueta.
            k = min(1, tris / total * (1.6 if t < 1500 else 1))
            if k < .98:
                m = c.modifiers.new('d', 'DECIMATE'); m.ratio = max(k, min(1, 24 / t)); aplica(c)
            c.data.materials.clear(); cop.append(c)
        bpy.ops.object.select_all(action='DESELECT')
        for c in cop: c.select_set(True)
        vl.objects.active = cop[0]
        if len(cop) > 1: bpy.ops.object.join()
        b = vl.objects.active; at = b.data.attributes.new('trozo', 'INT', 'FACE'); at.data.foreach_set('value', [len(bajos)] * len(b.data.polygons)); bajos.append(b)
    bpy.ops.object.select_all(action='DESELECT')
    for b in bajos: b.select_set(True)
    vl.objects.active = bajos[0]
    if len(bajos) > 1: bpy.ops.object.join()
    bajo = vl.objects.active; mt = bpy.data.materials.new('tmp'); mt.use_nodes = True; bajo.data.materials.append(mt); mt.node_tree.nodes.active = mt.node_tree.nodes.new('ShaderNodeTexImage')
    for f in bajo.data.polygons: f.material_index = 0
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.003, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    for f in bajo.data.polygons: f.use_smooth = True
    bpy.ops.object.select_all(action='DESELECT')
    for o in piezas: o.select_set(True)
    if len(piezas) > 1: vl.objects.active = piezas[0]; bpy.ops.object.join(); piezas = [vl.objects.active]
    bajo.select_set(True); vl.objects.active = bajo
    print('  malla', round(time.time() - t0, 1), flush=True)
    for que in ('color', 'orm', 'normal') + (('emi',) if luce else ()):
        _conecta(que)
        mt.node_tree.nodes.active.image = img[que]
        S.cycles.samples = 16 if que == 'color' else 4
        bpy.ops.object.bake(type='NORMAL' if que == 'normal' else 'EMIT', use_selected_to_active=True, cage_extrusion=.012, max_ray_distance=.03, margin=6)
        print('  horno', que, round(time.time() - t0, 1), flush=True)
    fin = bpy.data.materials.new(nombre); fin.use_nodes = True; N, L = fin.node_tree.nodes, fin.node_tree.links; pb = N['Principled BSDF']
    def ti(k):
        n = N.new('ShaderNodeTexImage'); n.image = img[k]; img[k].pack(); return n
    L.new(ti('color').outputs[0], pb.inputs['Base Color']); s = N.new('ShaderNodeSeparateColor'); L.new(ti('orm').outputs[0], s.inputs[0]); L.new(s.outputs[1], pb.inputs['Roughness']); L.new(s.outputs[2], pb.inputs['Metallic'])
    nm = N.new('ShaderNodeNormalMap'); L.new(ti('normal').outputs[0], nm.inputs[1]); L.new(nm.outputs[0], pb.inputs['Normal'])
    if luce: L.new(ti('emi').outputs[0], pb.inputs['Emission Color']); pb.inputs['Emission Strength'].default_value = 1
    for o in piezas: bpy.data.objects.remove(o)
    if len(bajos) > 1:
        g = [a.value for a in bajo.data.attributes['trozo'].data]
        while len(bajo.data.materials) < len(bajos): bajo.data.materials.append(bpy.data.materials.new('t'))
        bajo.data.polygons.foreach_set('material_index', g)
        bpy.ops.object.select_all(action='DESELECT'); bajo.select_set(True); vl.objects.active = bajo
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    hechos = [o for o in S.objects if o.type == 'MESH']
    for i, o in enumerate(hechos):
        o.name = f'trozo-{i}'; o.data.attributes.remove(o.data.attributes['trozo']); o.data.materials.clear(); o.data.materials.append(fin)
        for f in o.data.polygons: f.material_index = 0
        c = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices); o.data.transform(Matrix.Translation(-c)); o.location = c
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(salida, nombre + '.glb'), export_format='GLB', export_image_format='JPEG', export_image_quality=94, export_yup=True, export_apply=True, export_tangents=False)
    print('HECHO', nombre, 'alto', total, 'bajo', sum(len(p.vertices) - 2 for o in hechos for p in o.data.polygons), 'trozos', len(hechos))
    if foto: retrata(nombre, foto)


def retrata(nombre, carpeta):
    S = bpy.context.scene
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .12, .17, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    def sol(e, rot, c):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = .05; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; S.collection.objects.link(o)
    sol(4, (.8, .25, .7), (1, .93, .8)); sol(1.5, (1.1, 0, -2.3), (.55, .7, 1))
    bpy.ops.mesh.primitive_plane_add(size=.84, location=(0, 0, 0)); p = bpy.context.object; m = bpy.data.materials.new('suelo'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.12, .11, .10, 1); p.data.materials.append(m)
    c = bpy.data.cameras.new('c'); c.lens = 58; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (.55, -1.85, 1.35); o.rotation_euler = (Vector((0, 0, .27)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    S.render.resolution_x = S.render.resolution_y = 420; S.cycles.samples = 24; S.cycles.use_denoising = False; S.view_settings.view_transform = 'AgX'; S.render.image_settings.file_format = 'JPEG'; S.render.filepath = os.path.join(carpeta, nombre + '.jpg'); bpy.ops.render.render(write_still=True)
