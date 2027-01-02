"""El Templo del Nexo: decorado 3D de la presentación (Blender 5.1, Cycles).

blender -b -P templo.py -- <plano> <salida> [desde hasta] [escala %] [muestras] [paso]

Todo es rígido: cristal, metal, piedra y cartas. Las ilustraciones son las de
las cartas, puestas como vidrieras encendidas; nadie se deforma. Las cámaras y
las luces se escriben como funciones del tiempo (segundos dentro del plano).
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Euler, noise

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
ARTE = os.path.join(RAIZ, 'public', 'assets', 'cards', 'art-full')
FPS = 30
PI = math.pi
arg = sys.argv[sys.argv.index('--') + 1:]
PLANO, SALIDA = arg[0], arg[1]
os.makedirs(SALIDA, exist_ok=True)
rnd = random.Random(28)

# Una ilustración por pueblo, en orden de color para que el corro parezca un arcoíris.
PORTALES = ['aliento-de-la-montana-despierta', 'el-que-vuelve-de-la-pila', 'la-salida-que-se-abre', 'grulla-del-tercer-amanecer', 'ensamblaje-a-la-tercera-chispa',
            'grieta-de-la-forja', 'sentencia-de-luz-y-arena', 'murcielago-del-ocaso-ofrendado', 'la-cupula-de-la-tercera-guardia', 'amanecer-en-la-herida-del-cielo',
            'hoguera-que-no-se-apaga', 'corona-demasiado-pesada', 'torre-del-ingenio-torcido', 'santuario-de-la-savia-antigua', 'el-cielo-antes-del-silencio',
            'nube-de-las-tres-esporas', 'oszar-el-que-abrio-sin-permiso', 'puente-de-raices-y-aurora', 'ren-y-el-muro-de-agua', 'la-ola-que-devuelve-el-juramento', 'licantropos-soberano-del-eclipse',
            'corsarios-observatorio-de-las-rocas', 'el-contraataque-del-invierno', 'medusa-de-nieve-estelar', 'titan-de-los-tres-caminos', 'medusa-del-vacio-entre-portales', 'genios-palacio-flotante',
            'ultima-savia-robada', 'elefante-de-la-senda-hundida', 'picas-a-traves-de-la-niebla']
N = len(PORTALES)
# La sala crece con los pueblos: con treinta portales en el radio de veintiocho, los marcos se montaban sobre los pilares.
R_SALA = 19.0 * N / 28

# ── utilidades de tiempo ────────────────────────────────────────────────────
def lim(x, a=0., b=1.): return max(a, min(b, x))
def ss(a, b, x): x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x)
def ss5(a, b, x): x = lim((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10)
def lerp(a, b, t): return a + (b - a) * t
def vlerp(a, b, t): return Vector(a).lerp(Vector(b), t)
def golpe(t, sube=.05, cae=3.): return 0. if t < 0 else (t / sube if t < sube else math.exp(-(t - sube) * cae))
def ruido(t, s): return noise.noise(Vector((t, s * 7.3, s * 1.7)))

# ── materiales ──────────────────────────────────────────────────────────────
def mat(nombre, base=(.8, .8, .8), metal=0., rug=.5, emi=None, f=0., trans=0., ior=1.45, coat=0.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .04
    if emi: b.inputs['Emission Color'].default_value = (*emi, 1); b.inputs['Emission Strength'].default_value = f
    return m

class Nudos:
    def __init__(s, m): s.N, s.L = m.node_tree.nodes, m.node_tree.links; s.b = s.N.get('Principled BSDF')
    def n(s, tipo, **k):
        x = s.N.new(tipo)
        for a, v in k.items():
            if hasattr(x, a): setattr(x, a, v)
            else: s.en(x, a.replace('_', ' '), v)
        return x
    def en(s, x, i, v):
        p = x.inputs[i]
        if hasattr(v, 'links'): s.L.new(v, p)
        else: p.default_value = v
        return x
    def mat(s, op, a, b=0., c=None):
        x = s.N.new('ShaderNodeMath'); x.operation = op; s.en(x, 0, a); s.en(x, 1, b)
        if c is not None: s.en(x, 2, c)
        return x.outputs[0]
    def rango(s, v, a, b, c, d):
        x = s.N.new('ShaderNodeMapRange'); s.en(x, 0, v)
        for i, k in enumerate((a, b, c, d)): s.en(x, i + 1, k)
        return x.outputs[0]
    def mez(s, f, a, b):
        x = s.N.new('ShaderNodeMix'); x.data_type = 'RGBA'; s.en(x, 0, f); s.en(x, 6, a if hasattr(a, 'links') else (*a, 1)); s.en(x, 7, b if hasattr(b, 'links') else (*b, 1)); return x.outputs[2]
    def ruido(s, esc, det=6, dist=0., coord='Object'):
        c = s.n('ShaderNodeTexCoord'); x = s.n('ShaderNodeTexNoise'); s.en(x, 'Vector', c.outputs[coord]); s.en(x, 'Scale', esc); s.en(x, 'Detail', det); s.en(x, 'Distortion', dist); return x.outputs[0]
    def bump(s, h, fuerza, dist=.01):
        x = s.n('ShaderNodeBump'); s.en(x, 'Strength', fuerza); s.en(x, 'Distance', dist); s.en(x, 'Height', h); s.L.new(x.outputs[0], s.b.inputs['Normal'])

def oro(nombre='oro', c=(1., .59, .27), rug=.20, mugre=True, var=.10):
    m = mat(nombre, c, 1., rug); k = Nudos(m)
    r = k.ruido(9., 8); k.en(k.b, 'Roughness', k.rango(r, .3, .7, max(.05, rug - var), rug + var * 1.2))
    if mugre:
        ao = k.n('ShaderNodeAmbientOcclusion'); ao.samples = 4; k.en(ao, 'Distance', .10)
        k.en(k.b, 'Base Color', k.mez(k.rango(ao.outputs[1], .25, .8, 0, 1), tuple(x * .16 for x in c), c))
    k.bump(k.ruido(60., 6), .12, .004); return m

def marfil():
    """Letra del título: cara de luz, de marfil a azul de hielo, y canto de acero oscuro que recoge el Nexo."""
    m = mat('letra', (.16, .22, .34), .95, .22); k = Nudos(m); g = k.n('ShaderNodeNewGeometry'); s = k.n('ShaderNodeSeparateXYZ'); k.L.new(g.outputs['Normal'], s.inputs[0])
    cara = k.rango(k.mat('ABSOLUTE', s.outputs[1]), .90, .995, 0, 1); c = k.n('ShaderNodeTexCoord'); y = k.n('ShaderNodeSeparateXYZ'); k.L.new(c.outputs['Generated'], y.inputs[0])
    k.en(k.b, 'Metallic', k.rango(cara, 0, 1, .95, 0)); k.en(k.b, 'Base Color', k.mez(cara, (.16, .22, .34), (.30, .30, .32)))
    k.en(k.b, 'Emission Color', k.mez(k.rango(y.outputs[1], .12, .72, 0, 1), (.36, .60, 1.), (1., .95, .86))); k.en(k.b, 'Emission Strength', k.rango(cara, 0, 1, .02, .78)); return m

def marmol():
    """Obsidiana pulida: casi espejo, con mate a rachas para que el reflejo respire."""
    m = mat('marmol', (.010, .011, .016), 0., .12, coat=.0); k = Nudos(m); k.en(k.b, 'IOR', 1.75)
    r = k.ruido(.55, 9, .6); k.en(k.b, 'Roughness', k.rango(r, .35, .68, .035, .26))
    v = k.ruido(1.1, 12, 2.4); k.en(k.b, 'Base Color', k.mez(k.rango(v, .53, .60, 0, 1), (.008, .009, .014), (.030, .032, .045)))
    k.bump(k.ruido(2.2, 4), .05, .02); return m

def piedra(nombre='piedra', c=(.060, .062, .075)):
    m = mat(nombre, c, 0., .55); k = Nudos(m)
    r = k.ruido(3.2, 12, .3); k.en(k.b, 'Base Color', k.mez(k.rango(r, .32, .7, 0, 1), tuple(x * .45 for x in c), tuple(x * 1.7 for x in c)))
    k.en(k.b, 'Roughness', k.rango(r, .3, .7, .32, .72)); k.bump(k.ruido(7., 12), .55, .03); return m

ONDA = {}  # nodos «Value» que manda cada plano: radio de la onda del suelo, brillo de runas…
def valor(k, nombre, v0):
    x = k.n('ShaderNodeValue'); x.outputs[0].default_value = v0; ONDA.setdefault(nombre, []).append(x); return x.outputs[0]

def veta(nombre='veta', c=(.25, .62, 1.), calor=(1., .72, .34)):
    """Incrustación de oro que se enciende cuando le pasa la onda por encima."""
    m = mat(nombre, (1., .66, .26), 1., .24); k = Nudos(m)
    g = k.n('ShaderNodeNewGeometry'); d = k.n('ShaderNodeVectorMath', operation='LENGTH'); k.L.new(g.outputs['Position'], d.inputs[0]); dist = d.outputs['Value']
    r = valor(k, 'onda', -5.); base = valor(k, 'runas', 0.)
    dentro = k.mat('LESS_THAN', dist, r); frente = k.mat('SUBTRACT', r, dist)
    cola = k.mat('MULTIPLY', dentro, k.mat('POWER', 2.718, k.mat('MULTIPLY', frente, -.55)))
    fuerza = k.mat('ADD', k.mat('MULTIPLY', cola, 26.), k.mat('MULTIPLY', k.mat('ADD', k.mat('MULTIPLY', dentro, .55), .0), base))
    k.en(k.b, 'Emission Color', k.mez(k.rango(frente, 0, 2.2, 0, 1), (.8, .93, 1.), c)); k.en(k.b, 'Emission Strength', k.mat('MULTIPLY', fuerza, valor(k, 'suelo', 1.))); return m

def runa():
    """Runas del anillo: se encienden a la vez con «runas»."""
    m = mat('runa', (1., .74, .34), 1., .2); k = Nudos(m); k.en(k.b, 'Emission Color', (.30, .68, 1., 1)); k.en(k.b, 'Emission Strength', k.mat('MULTIPLY', valor(k, 'runas', 0.), 5.)); return m

# ── piezas ──────────────────────────────────────────────────────────────────
def obj(bm, nombre, m, suave=False, col=None):
    me = bpy.data.meshes.new(nombre); bm.normal_update(); bm.to_mesh(me); bm.free()
    if m: me.materials.append(m)
    o = bpy.data.objects.new(nombre, me); (col or bpy.context.scene.collection).objects.link(o)
    if suave:
        for p in me.polygons: p.use_smooth = True
    return o
def bisel(o, a, seg=2):
    b = o.modifiers.new('b', 'BEVEL'); b.width = a; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6; b.harden_normals = False; return o

def torno(nombre, m, perfil, lados=128, col=None, suave=True):
    """Revolución de un perfil cerrado [(r, z)…]."""
    bm = bmesh.new(); aros = []
    for i in range(lados):
        a = 2 * PI * i / lados; aros.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in perfil])
    n = len(perfil)
    for i in range(lados):
        A, B = aros[i], aros[(i + 1) % lados]
        for j in range(n): bm.faces.new((A[j], B[j], B[(j + 1) % n], A[(j + 1) % n]))
    o = obj(bm, nombre, m, False, col)
    if suave: # aristas vivas entre caras del perfil, curvas suaves a lo largo del aro
        for p in o.data.polygons: p.use_smooth = True
        o.modifiers.new('e', 'EDGE_SPLIT').split_angle = .5
    return o

def caja(nombre, m, t, loc, rot=(0, 0, 0), b=.02, col=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.); bmesh.ops.scale(bm, vec=t, verts=bm.verts)
    o = obj(bm, nombre, m, False, col); o.location = loc; o.rotation_euler = rot
    return bisel(o, b) if b else o

def malla_cristal(r, h, semilla, lados=6, delgado=1.):
    """Bipirámide tallada a mano: anillos desiguales para que cada faceta brille distinto."""
    q = random.Random(semilla); bm = bmesh.new()
    alto = [(-.52 * h, 0.), (-.20 * h, .92), (.16 * h, 1.), (.30 * h, .80), (.50 * h, 0.)]
    vs = [bm.verts.new((q.uniform(-.04, .04) * r, q.uniform(-.04, .04) * r, alto[0][0]))]
    for z, k in alto[1:4]:
        g = q.uniform(-.12, .12)
        for i in range(lados):
            a = 2 * PI * i / lados + g + q.uniform(-.10, .10); rr = r * k * q.uniform(.86, 1.08); vs.append(bm.verts.new((rr * math.cos(a) * delgado, rr * math.sin(a), z + q.uniform(-.05, .05) * h)))
    vs.append(bm.verts.new((q.uniform(-.06, .06) * r, q.uniform(-.06, .06) * r, alto[4][0])))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.dissolve_limit(bm, angle_limit=.09, verts=bm.verts, edges=bm.edges); return bm

def mat_cristal():
    m = mat('cristal', (.50, .78, 1.), 0., .012, trans=1., ior=1.46); k = Nudos(m)
    k.en(k.b, 'Emission Color', (.10, .38, 1., 1)); lw = k.n('ShaderNodeLayerWeight'); k.en(lw, 'Blend', .22)
    k.en(k.b, 'Emission Strength', k.mat('MULTIPLY', k.mat('MULTIPLY', lw.outputs['Facing'], valor(k, 'cristal', 0.)), .55)); k.bump(k.ruido(5., 3), .04, .02); return m
def mat_nucleo():
    m = bpy.data.materials.new('nucleo'); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); k = Nudos(m)
    # Azul hondo con fisuras claras: vetas de Voronoi quebradas por un ruido fino.
    c = k.n('ShaderNodeTexCoord'); r = k.ruido(3.4, 9, .8); w = k.n('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); k.L.new(r.node.outputs[1], w.inputs[0]); w.inputs[1].default_value = (.34,) * 3; k.L.new(c.outputs['Object'], w.inputs[2])
    vo = k.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); k.L.new(w.outputs[0], vo.inputs['Vector']); vo.inputs['Scale'].default_value = 5.5; fis = k.mat('POWER', k.rango(vo.outputs['Distance'], 0, .16, 1, 0), 3.); e = k.n('ShaderNodeEmission')
    k.en(e, 'Color', k.mez(k.mat('ADD', k.mat('MULTIPLY', fis, .85), k.rango(r, .5, .8, 0, .35)), (.010, .12, .95), (.42, .80, 1.)))
    k.en(e, 'Strength', k.mat('MULTIPLY', k.mat('ADD', k.mat('MULTIPLY', fis, 1.9), k.mat('MULTIPLY', k.mat('POWER', k.rango(r, .25, .75, .1, 1.2), 2.), .55)), valor(k, 'cristal', 0.))); s = k.n('ShaderNodeOutputMaterial'); k.L.new(e.outputs[0], s.inputs[0]); return m

def glifo(q, m, col):
    """Runa inventada: tres a cinco trazos sobre una retícula pequeña."""
    P = [(x * .5 - .5, y * .5 - .75) for x in range(3) for y in range(4)]; bm = bmesh.new(); usados = [q.choice(P)]
    for _ in range(q.randint(3, 5)):
        a = q.choice(usados); b = q.choice([p for p in P if .3 < math.dist(a, p) < 1.2]); usados.append(b)
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); nx, ny = -dy / L * .075, dx / L * .075; ex, ey = dx / L * .06, dy / L * .06
        pts = [(a[0] - ex + nx, a[1] - ey + ny), (b[0] + ex + nx, b[1] + ey + ny), (b[0] + ex - nx, b[1] + ey - ny), (a[0] - ex - nx, a[1] - ey - ny)]
        v = [bm.verts.new((x, y, 0)) for x, y in pts] + [bm.verts.new((x * .96, y * .96, .11)) for x, y in pts]
        bm.faces.new(v[4:]); [bm.faces.new((v[i], v[(i + 1) % 4], v[4 + (i + 1) % 4], v[4 + i])) for i in range(4)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, 'glifo', m, False, col)

def aro_runas(R, ancho, grueso, n, semilla, mo, mr, mp, nombre):
    """Aro macizo con filetes, canal de piedra y runas en relieve por fuera y por las caras."""
    padre = bpy.data.objects.new(nombre, None); bpy.context.scene.collection.objects.link(padre); q = random.Random(semilla)
    a, g = ancho / 2, grueso / 2
    perfil = [(R + g, -a), (R + g, -a * .74), (R + g * .72, -a * .66), (R + g * .72, a * .66), (R + g, a * .74), (R + g, a), (R + g * .4, a * 1.12), (R - g * .4, a * 1.12), (R - g, a), (R - g, -a), (R - g * .4, -a * 1.12), (R + g * .4, -a * 1.12)]
    o = torno(nombre + 'm', mo, perfil, 220); bisel(o, grueso * .06); o.parent = padre
    c = torno(nombre + 'c', mp, [(R + g * .74, -a * .66), (R + g * .74, a * .66), (R + g * .60, a * .66), (R + g * .60, -a * .66)], 220); c.parent = padre
    for i in range(n):
        t = 2 * PI * i / n; s = ancho * .36; o = glifo(q, mr, None); o.scale = (s, s, s * .8); o.parent = padre
        o.location = ((R + g * .72) * math.cos(t), (R + g * .72) * math.sin(t), 0); o.rotation_euler = (PI / 2, 0, t + PI / 2)
        if i % 4 == 0:
            for z in (-1, 1): r_ = bpy.data.objects.new('rem', remache(mo)); bpy.context.scene.collection.objects.link(r_); r_.parent = padre; r_.location = ((R + g) * math.cos(t + PI / n), (R + g) * math.sin(t + PI / n), z * a * .87); r_.scale = (grueso * .22,) * 3
    return padre
_rem = {}
def remache(m):
    if m.name not in _rem:
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1.); me = bpy.data.meshes.new('rem'); bm.to_mesh(me); bm.free(); me.materials.append(m)
        for p in me.polygons: p.use_smooth = True
        _rem[m.name] = me
    return _rem[m.name]

def aguja(w, h, n=14):
    """Contorno de un arco apuntado de ancho w y alto h, de la base izquierda a la derecha."""
    s = h - w * .86; P = [(-w / 2, 0), (-w / 2, s)]; R = w; f = math.acos(.5)
    P += [(w / 2 - R * math.cos(f * i / n), s + R * math.sin(f * i / n)) for i in range(1, n + 1)]
    return P + [(-x, z) for x, z in reversed(P[:-1])]

def barre(nombre, m, camino, perfil, col=None):
    """Lleva un perfil (fuera, frente) por un camino plano (x, z); inglete en las esquinas."""
    bm = bmesh.new(); aros = []
    for i, (x, z) in enumerate(camino):
        a = camino[max(0, i - 1)]; b = camino[min(len(camino) - 1, i + 1)]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1; nx, nz = -dz / L, dx / L
        aros.append([bm.verts.new((x + nx * u, -v, z + nz * u)) for u, v in perfil])
    n = len(perfil)
    for A, B in zip(aros, aros[1:]):
        for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
    bm.faces.new(aros[0]); bm.faces.new(aros[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(bm, nombre, m, True, col); o.modifiers.new('e', 'EDGE_SPLIT').split_angle = .55; return o

def vidriera(nombre, w, h, m, col=None):
    P = aguja(w, h); bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); f = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in P])
    for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.z / h)
    f.normal_update()
    if f.normal.y > 0: f.normal_flip()
    return obj(bm, nombre, m, False, col)

def imagen(ruta, seq=None):
    im = bpy.data.images.load(ruta, check_existing=True)
    if seq: im.source = 'SEQUENCE'
    return im
def mat_portal(i, ruta, seq=0):
    """Ilustración encendida. Dormida es un cristal negro que apenas se adivina."""
    m = bpy.data.materials.new(f'portal{i}'); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); k = Nudos(m)
    t = k.n('ShaderNodeTexImage'); t.image = imagen(ruta, seq); t.extension = 'EXTEND'
    if seq: t.image_user.frame_duration = seq; t.image_user.use_auto_refresh = True; t.image_user.use_cyclic = True; t.image_user.frame_start = 1
    v = k.n('ShaderNodeValue'); v.name = 'fuerza'; v.outputs[0].default_value = 0.
    e = k.n('ShaderNodeEmission'); k.en(e, 'Color', t.outputs[0]); k.en(e, 'Strength', v.outputs[0]); g = k.n('ShaderNodeBsdfGlossy'); k.en(g, 'Color', (.05, .05, .06, 1)); k.en(g, 'Roughness', .12)
    s = k.n('ShaderNodeAddShader'); k.L.new(e.outputs[0], s.inputs[0]); k.L.new(g.outputs[0], s.inputs[1]); o = k.n('ShaderNodeOutputMaterial'); k.L.new(s.outputs[0], o.inputs[0]); return m, v

def luz(tipo, loc, c, w, r=.3, rot=None, mira=None, nombre='luz'):
    l = bpy.data.lights.new(nombre, tipo); l.color = c; l.energy = w
    if tipo in ('POINT', 'SPOT'): l.shadow_soft_size = r
    if tipo == 'AREA': l.size = r
    o = bpy.data.objects.new(nombre, l); bpy.context.scene.collection.objects.link(o); o.location = loc
    if mira is not None: o.rotation_euler = (Vector(mira) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    elif rot: o.rotation_euler = rot
    return o

def halo(nombre, loc, t, c, fuerza, rot=(PI / 2, 0, 0), forma='bola'):
    """Bruma luminosa barata: un plano transparente que suma luz."""
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5, calc_uvs=True); m = bpy.data.materials.new(nombre); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); k = Nudos(m)
    c_ = k.n('ShaderNodeTexCoord'); s = k.n('ShaderNodeSeparateXYZ'); k.L.new(c_.outputs['Generated'], s.inputs[0]); x, y = s.outputs[0], s.outputs[1]
    dx = k.mat('MULTIPLY', k.mat('SUBTRACT', x, .5), 2.); dy = k.mat('MULTIPLY', k.mat('SUBTRACT', y, .5), 2.)
    if forma == 'bola': f = k.mat('POWER', k.mat('MAXIMUM', k.mat('SUBTRACT', 1., k.mat('SQRT', k.mat('ADD', k.mat('MULTIPLY', dx, dx), k.mat('MULTIPLY', dy, dy)))), 0.), 2.4)
    elif forma == 'rayo': f = k.mat('MULTIPLY', k.mat('POWER', k.mat('MAXIMUM', k.mat('SUBTRACT', 1., k.mat('ABSOLUTE', dx)), 0.), 2.2), k.mat('POWER', y, 1.3))
    else: f = k.mat('MULTIPLY', k.mat('MULTIPLY', k.mat('SUBTRACT', 1., k.mat('MULTIPLY', dx, dx)), k.mat('POWER', k.mat('SUBTRACT', 1., y), 2.2)), k.rango(k.ruido(2.6, 5, .8, 'Generated'), .35, .75, .2, 1.4))
    v = k.n('ShaderNodeValue'); v.outputs[0].default_value = fuerza; e = k.n('ShaderNodeEmission'); k.en(e, 'Color', (*c, 1)); k.en(e, 'Strength', k.mat('MULTIPLY', f, v.outputs[0])); tr = k.n('ShaderNodeBsdfTransparent'); a = k.n('ShaderNodeAddShader'); k.L.new(e.outputs[0], a.inputs[0]); k.L.new(tr.outputs[0], a.inputs[1]); o_ = k.n('ShaderNodeOutputMaterial'); k.L.new(a.outputs[0], o_.inputs[0])
    o = obj(bm, nombre, m); o.scale = (*t, 1); o.location = loc; o.rotation_euler = rot; o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; o.visible_transmission = False; return o, v

# ── decorado ────────────────────────────────────────────────────────────────
class Templo: pass
def templo(portales=True, cristal=True, vivos={}):
    T = Templo(); T.oro = oro(); T.marmol = marmol(); T.piedra = piedra(); T.veta = veta(); T.runa = runa(); T.negra = piedra('negra', (.020, .021, .028)); S = bpy.context.scene
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=128, radius=34); obj(bm, 'suelo', T.marmol)
    # Incrustaciones del suelo: aros, radios hacia cada portal y una estrella.
    for r, w in ((4.35, .10), (4.62, .035), (7.4, .05), (7.62, .13), (12.0, .05), (12.3, .05), (15.6, .12), (15.95, .04)): torno('aro', T.veta, [(r, .0), (r + w, .0), (r + w, .012), (r, .012)], 256)
    for i in range(N):
        a = 2 * PI * i / N; L0, L1 = (4.7, 15.6) if i % 2 == 0 else (7.8, 15.6); c = Vector((math.cos(a), math.sin(a), 0))
        caja('radio', T.veta, (L1 - L0, .05 if i % 2 else .09, .012), c * (L0 + L1) / 2 + Vector((0, 0, .006)), (0, 0, a), 0)
        for d in (-1, 1):
            p = c * 12.15; q_ = Vector((math.cos(a + d * PI / N), math.sin(a + d * PI / N), 0)) * 7.55; m_ = (p + q_) / 2; v = p - q_; caja('rombo', T.veta, (v.length, .035, .012), m_ + Vector((0, 0, .006)), (0, 0, math.atan2(v.y, v.x)), 0)
    # Estrado de tres gradas con filo de oro.
    for r, z in ((4.1, .22), (3.4, .44), (2.7, .66)):
        torno('grada', T.negra, [(0.01, z - .22), (r, z - .22), (r, z - .03), (r - .03, z), (0.01, z)], 160); torno('filo', T.oro, [(r - .02, z - .075), (r + .022, z - .075), (r + .022, z - .035), (r - .02, z - .035)], 200)
    for r, w in ((2.15, .07), (2.28, .025), (1.25, .05)): torno('aro', T.veta, [(r, .66), (r + w, .66), (r + w, .674), (r, .674)], 200)
    q = random.Random(5)
    for i in range(N):
        a = 2 * PI * i / N; o = glifo(q, T.veta, None); o.location = (1.72 * math.cos(a), 1.72 * math.sin(a), .66); o.rotation_euler = (0, 0, a - PI / 2); o.scale = (.20, .20, .12)
    T.z = 3.05
    if cristal:
        mc, mn = mat_cristal(), mat_nucleo(); T.cristal = bpy.data.objects.new('cristal', None); S.collection.objects.link(T.cristal); T.cristal.location = (0, 0, T.z)
        o = obj(malla_cristal(.72, 2.9, 4), 'gema', mc); o.parent = T.cristal; bisel(o, .012, 2); n = obj(malla_cristal(.34, 1.75, 9), 'nucleo', mn); n.parent = T.cristal; T.nucleo = n
        T.trozos = []
        for i in range(16):
            r = .09 + .13 * q.random(); o = obj(malla_cristal(r, r * q.uniform(3, 5), 40 + i, 5), 'trozo', mc); bisel(o, .004, 1); n = obj(malla_cristal(r * .42, r * 2., 80 + i, 5), 'nucleo', mn); n.parent = o
            T.trozos.append((o, q.uniform(0, 2 * PI), q.uniform(1.0, 1.75), q.uniform(-1.3, 1.3), q.uniform(-1, 1), Vector((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-1, 1))).normalized()))
        T.aros = [aro_runas(2.35, .34, .17, 44, 1, T.oro, T.runa, T.negra, 'aroA'), aro_runas(1.92, .24, .13, 36, 2, T.oro, T.runa, T.negra, 'aroB'), aro_runas(1.55, .17, .10, 30, 3, T.oro, T.runa, T.negra, 'aroC')]
        for a in T.aros: a.location = (0, 0, T.z)
        T.luzc = luz('POINT', (0, 0, T.z), (.42, .70, 1.), 0, .55, nombre='luzc')
    T.portal = []
    if portales:
        C = bpy.data.collections.new('arco'); w, h = 3.05, 4.95; A = aguja(w, h)
        barre('marco', T.negra, A, [(.0, -.30), (.0, .10), (.10, .24), (.34, .30), (.46, .22), (.52, -.30)], C); barre('filete', T.oro, A, [(-.03, -.02), (-.03, .13), (.035, .17), (.075, .12), (.075, -.02)], C); barre('filete2', T.oro, A, [(.36, .27), (.38, .33), (.43, .33), (.45, .25)], C)
        for s in (-1, 1): caja('zocalo', T.negra, (.80, .95, .55), (s * (w / 2 + .27), -.05, .275), b=.04, col=C); caja('zoc2', T.oro, (.84, .99, .05), (s * (w / 2 + .27), -.05, .53), b=.01, col=C)
        o = obj(malla_cristal(.17, .62, 77), 'clave', mat('clave', (.5, .8, 1.), 0., .05, (.2, .55, 1.), 1.2), False, C); o.location = (0, -.38, h + .28)
        K = bpy.data.collections.new('pilar')
        for x, y, r in ((0, 0, .26), (-.27, .05, .12), (.27, .05, .12), (0, -.27, .12)): torno('fuste', T.negra, [(.01, 0), (r, 0), (r, 10.5), (.01, 10.5)], 24, K).location = (x, y, 0)
        for z, r in ((.0, .55), (.45, .46), (6.1, .44), (10.3, .50)): torno('toro', T.oro if z > 5 else T.negra, [(.01, z), (r, z), (r + .05, z + .09), (r, z + .2), (.01, z + .2)], 32, K)
        # Nervios que se cierran hacia el óculo.
        for u in (0,): barre('nervio', T.negra, [(x * (R_SALA - 4.4) / 14.6, z) for x, z in ((0, 10.4), (.4, 12.6), (1.8, 15.2), (4.6, 17.4), (8.6, 18.9), (14.6, 19.6))], [(-.16, -.16), (-.16, .16), (.16, .16), (.16, -.16)], K).rotation_euler = (0, 0, -PI / 2)
        for i, nombre in enumerate(PORTALES):
            a = 2 * PI * i / N; c = Vector((math.cos(a), math.sin(a), 0))
            for col, r, d in ((C, R_SALA, 0), (K, R_SALA - .35, PI / N)):
                e = bpy.data.objects.new('inst', None); e.instance_type = 'COLLECTION'; e.instance_collection = col; S.collection.objects.link(e); b = a + d; e.location = Vector((math.cos(b), math.sin(b), 0)) * r; e.rotation_euler = (0, 0, b - PI / 2)
            m, v = mat_portal(i, *(vivos.get(nombre) or (os.path.join(ARTE, nombre + '.webp'),))); o = vidriera('vid', w, h, m); o.location = c * (R_SALA + .12); o.rotation_euler = (0, 0, a - PI / 2); T.portal.append((a, v, o))
        bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=64, radius1=R_SALA + .5, radius2=R_SALA + .5, depth=24); o = obj(bm, 'muro', T.negra); o.location = (0, 0, 12)
        for f in o.data.polygons: f.flip()
        # Candilejas escondidas: rozan los pilares de abajo arriba y dejan ver la bóveda.
        for nm, c, r, z, w in (('candil', (1., .56, .24), R_SALA - 1.05, .06, .16), ('cielo', (.26, .46, 1.), 6.5, 17.2, .8)):
            m = mat(nm, (0, 0, 0), 0, 1, c, 1.); k = Nudos(m); k.en(k.b, 'Emission Strength', k.mat('MULTIPLY', valor(k, nm, .25), 190. if nm == 'candil' else 70.)); o = torno(nm, m, [(r, z), (r + w, z), (r + w, z + .02), (r, z + .02)], 96); o.visible_camera = False; o.visible_glossy = False
        torno('oculo', T.oro, [(3.8, 19.2), (4.3, 19.2), (4.3, 19.7), (3.8, 19.7)], 64)
    S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.010, .014, .028, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = 1.; return T

def brasas(n, caja_, seg, c=(1., .55, .20), f=30., tam=(.006, .020), vel=(0, 0, .35), semilla=3):
    m = mat('brasa' + str(semilla), (0, 0, 0), 0, 1, c, f); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); q = random.Random(semilla); (x0, x1), (y0, y1), (z0, z1) = caja_
    for i in range(n):
        o = bpy.data.objects.new('brasa', me); bpy.context.scene.collection.objects.link(o); s = q.uniform(*tam) * (1.7 if q.random() < .1 else 1); o.scale = (s,) * 3; p = Vector((q.uniform(x0, x1), q.uniform(y0, y1), q.uniform(z0, z1))); v = Vector(vel) + Vector((q.uniform(-.16, .16), q.uniform(-.16, .16), q.uniform(-.12, .22)))
        o.location = p; o.keyframe_insert('location', frame=1); o.location = p + v * seg; o.keyframe_insert('location', frame=int(seg * FPS) + 1); o.visible_shadow = False

# ── animación y salida ──────────────────────────────────────────────────────
def anima(seg, *pistas):
    """Cada pista es (objeto, propiedad, función del tiempo). Una clave por fotograma."""
    n = int(round(seg * FPS))
    for o, prop, f in pistas:
        for i in range(-1, n + 2):
            v = f(i / FPS)
            if prop == 'valor': o.outputs[0].default_value = v; o.outputs[0].keyframe_insert('default_value', frame=i + 1)
            else: setattr(o, prop, v); o.keyframe_insert(prop, frame=i + 1)
def anima_onda(seg, nombre, f):
    for x in ONDA.get(nombre, []): anima(seg, (x, 'valor', f))

def camara(seg, pos, mira, foco=35., diaf=2.8, a_foco=None, alabeo=None, pulso=.012, sacude=None):
    """Cámara con pulso de mano: posición y mirada en función del tiempo."""
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; c.sensor_width = 36; c.dof.use_dof = True; c.clip_start = .02; c.dof.aperture_blades = 7; n = int(round(seg * FPS)); F = lambda v, t: v(t) if callable(v) else v
    for i in range(-1, n + 2):
        t = i / FPS; k = pulso + (sacude(t) if sacude else 0); p = Vector(F(pos, t)); m = Vector(F(mira, t)); d = (m - p).length; r = lambda s: ruido(t * (1.1 if not sacude or sacude(t) < .01 else 9), s)
        o.location = p + Vector((r(1), r(2), r(3))) * k; q = (m + Vector((r(4), r(5), r(6))) * k * d * .12 - o.location).to_track_quat('-Z', 'Y'); e = q.to_euler()
        if alabeo: e.rotate_axis('Z', F(alabeo, t))
        o.rotation_mode = 'QUATERNION'; q = e.to_quaternion()
        if i > -1 and q.dot(ult) < 0: q.negate()
        ult = q.copy(); o.rotation_quaternion = q; o.keyframe_insert('location', frame=i + 1); o.keyframe_insert('rotation_quaternion', frame=i + 1)
        c.lens = F(foco, t); c.keyframe_insert('lens', frame=i + 1); c.dof.focus_distance = F(a_foco, t) if a_foco is not None else d; c.dof.keyframe_insert('focus_distance', frame=i + 1); c.dof.aperture_fstop = F(diaf, t); c.dof.keyframe_insert('aperture_fstop', frame=i + 1)
    return o

def rueda(seg):
    S = bpy.context.scene; n = int(round(seg * FPS)); a = int(arg[2]) if len(arg) > 2 else 0; b = int(arg[3]) if len(arg) > 3 else n - 1; esc = int(arg[4]) if len(arg) > 4 else 100; mu = int(arg[5]) if len(arg) > 5 else 48; paso = int(arg[6]) if len(arg) > 6 else 1
    P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
    for d in P.devices: d.use = d.type == 'OPTIX'
    r = S.render; r.engine = 'CYCLES'; c = S.cycles; c.device = 'GPU'; c.samples = mu; c.use_adaptive_sampling = True; c.adaptive_threshold = .045; c.use_denoising = True; c.denoiser = 'OPTIX'; c.max_bounces = 8; c.transmission_bounces = 7; c.glossy_bounces = 4; c.diffuse_bounces = 2; c.transparent_max_bounces = 16; c.sample_clamp_indirect = 6.; c.caustics_reflective = False; c.caustics_refractive = False
    r.use_persistent_data = True; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.fps = FPS; r.resolution_x = 1920; r.resolution_y = 1080; r.resolution_percentage = esc; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '8'; r.image_settings.compression = 20; r.image_settings.color_mode = 'RGB'
    S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = 0.
    S.frame_start = a + 1; S.frame_end = b + 1; S.frame_step = paso; r.use_overwrite = False; r.use_placeholder = False; r.filepath = os.path.join(SALIDA, '#####'); bpy.ops.render.render(animation=True)

def vacia():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'

if __name__ == '__main__':
    sys.path.insert(0, AQUI); sys.modules['templo'] = sys.modules['__main__']
    import planos; vacia(); planos.PLANOS[PLANO]()
