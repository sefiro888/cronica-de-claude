"""Piezas de orfebrería para la interfaz, modeladas y fotografiadas en Blender.

blender -b -P tools/interfaz/piezas.py -- <pieza> <carpeta> [ancho px] [muestras]
Piezas: marco (hueco 2:3), cuadrado (hueco 1:1), panel (marco elástico de nueve
trozos), medallon, separador, peana. Salen en PNG con fondo transparente.
Usa los materiales y las herramientas de tools/intro/templo.py.
"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, '..', 'intro'))
from templo import *
import templo

def rizo(m, x, z, a, r, vueltas=1.35, giro=1, g=.030, y=-.07, cola=.0):
    """Voluta: espiral que adelgaza hacia dentro y nace de una cola recta."""
    c = bpy.data.curves.new('rizo', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1.; c.bevel_resolution = 5; c.materials.append(m); P = []
    ex, ez = math.cos(a), math.sin(a); nx, nz = -ez * giro, ex * giro
    for i in range(6): t = i / 6; P.append((x + ex * cola * t, z + ez * cola * t, .35 + .65 * t))
    x0, z0 = x + ex * cola, z + ez * cola; cx, cz = x0 + nx * r, z0 + nz * r; a0 = math.atan2(z0 - cz, x0 - cx); n = int(26 * vueltas)
    for i in range(n + 1): t = i / n; b = a0 + giro * t * vueltas * 2 * PI; q = r * (1 - .80 * t ** .85); P.append((cx + q * math.cos(b), cz + q * math.sin(b), 1 - .62 * t))
    s = c.splines.new('NURBS'); s.points.add(len(P) - 1); s.use_endpoint_u = True; s.order_u = 4
    for p, (px, pz, w) in zip(s.points, P): p.co = (px, y - .015 * w, pz, 1); p.radius = g * w
    o = bpy.data.objects.new('rizo', c); bpy.context.scene.collection.objects.link(o)
    b = bpy.data.objects.new('bola', remache(m)); bpy.context.scene.collection.objects.link(b); b.location = (P[-1][0], y - .02, P[-1][1]); b.scale = (g * 1.15,) * 3; return o
def hoja(m, x, z, a, l, w, y=-.07):
    """Hoja de acanto sencilla: lengüeta con nervio hundido."""
    bm = bmesh.new(); n = 12; F = []
    for i in range(n + 1): t = i / n; k = w * (math.sin(PI * min(1, t * 1.02)) ** .8) * (1 - .35 * t); h = .055 * math.sin(PI * t) + .02; F.append([bm.verts.new((l * t, -h * .3, -k)), bm.verts.new((l * t, -h, -k * .5)), bm.verts.new((l * t, -h * .45, 0)), bm.verts.new((l * t, -h, k * .5)), bm.verts.new((l * t, -h * .3, k))])
    for A, B in zip(F, F[1:]):
        for j in range(4): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(bm, 'hoja', m, True); o.location = (x, y, z); o.rotation_euler = (0, -a, 0); return o
def cerco(nombre, m, x0, z0, x1, z1, perfil):
    """Moldura cerrada con inglete de verdad en las cuatro esquinas."""
    bm = bmesh.new(); A = []
    for x, z, sx, sz in ((x0, z0, -1, -1), (x0, z1, -1, 1), (x1, z1, 1, 1), (x1, z0, 1, -1)): A.append([bm.verts.new((x + sx * u, -v, z + sz * u)) for u, v in perfil])
    n = len(perfil)
    for i in range(4):
        P, Q = A[i], A[(i + 1) % 4]
        for j in range(n): bm.faces.new((P[j], P[(j + 1) % n], Q[(j + 1) % n], Q[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, nombre, m)
def rueda_frente(m, x, z, perfil, y=0, lados=96): o = torno('r', m, perfil, lados); o.rotation_euler = (PI / 2, 0, 0); o.location = (x, y, z); return o
def bola(m, x, z, r, y=-.06): o = bpy.data.objects.new('b', remache(m)); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); o.scale = (r,) * 3; return o
def gema(m, x, z, r, h, a=0, y=-.1, s=1): o = obj(malla_cristal(r, h, s, 6), 'gema', m); o.location = (x, y, z); o.rotation_euler = (0, a, 0); return o
def joya(c=(.35, .66, 1.)):
    m = mat('joya', c, 0., .03, trans=.85, ior=1.7, coat=1.); k = Nudos(m); k.en(k.b, 'Emission Color', (*c, 1)); lw = k.n('ShaderNodeLayerWeight'); k.en(lw, 'Blend', .35); k.en(k.b, 'Emission Strength', k.mat('MULTIPLY', k.mat('SUBTRACT', 1., lw.outputs['Facing']), 1.1)); return m

def luces(cx, cz, t):
    luz('AREA', (cx - t * 1.1, -t * 1.5, cz + t * 1.3), (1., .86, .66), 62 * t * t, t * .9, mira=(cx, 0, cz)); luz('AREA', (cx + t * 1.5, -t * .8, cz + t * .2), (.62, .76, 1.), 34 * t * t, t * .7, mira=(cx, 0, cz)); luz('AREA', (cx, -t * 1.6, cz - t * 1.4), (1., .62, .32), 22 * t * t, t, mira=(cx, 0, cz))
    luz('AREA', (cx - t * .2, -t * 2.6, cz + t * .1), (1., .95, .88), 12 * t * t, t * 2.4, mira=(cx, 0, cz))
def foto(cx, cz, ancho, alto, px, nombre, persp=None):
    S = bpy.context.scene; W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; k = Nudos(type('M', (), {'node_tree': W.node_tree})()); b = W.node_tree.nodes['Background']
    c = k.n('ShaderNodeTexCoord'); s = k.n('ShaderNodeSeparateXYZ'); k.L.new(c.outputs['Generated'], s.inputs[0]); k.L.new(k.mez(k.rango(k.mat('SINE', k.mat('MULTIPLY', s.outputs[2], 9.)), -1, 1, 0, 1), (.02, .025, .04), (.46, .40, .32)), b.inputs[0]); b.inputs[1].default_value = .8
    d = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', d); S.collection.objects.link(o); S.camera = o
    if persp: o.location, m = Vector(persp[0]), Vector(persp[1]); d.lens = persp[2]; o.rotation_euler = (m - o.location).to_track_quat('-Z', 'Y').to_euler()
    else: d.type = 'ORTHO'; d.ortho_scale = max(ancho, alto); o.location = (cx, -9, cz); o.rotation_euler = (PI / 2, 0, 0)
    P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
    for x in P.devices: x.use = x.type == 'OPTIX'
    r = S.render; r.engine = 'CYCLES'; y = S.cycles; y.device = 'GPU'; y.samples = int(arg[3]) if len(arg) > 3 else 160; y.use_denoising = True; y.denoiser = 'OPTIX'; y.caustics_reflective = False; y.caustics_refractive = False; r.film_transparent = True; S.view_settings.view_transform = 'Khronos PBR Neutral'
    r.resolution_x = px; r.resolution_y = round(px * alto / ancho); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = os.path.join(SALIDA, nombre + '.png'); bpy.ops.render.render(write_still=True)
PX = lambda d: int(arg[2]) if len(arg) > 2 else d

def esquina(mo, x, z, sx, sz, e=1.):
    """Remate de esquina: roseta, dos volutas que siguen los lados y hojas."""
    ax, az = (0 if sx < 0 else PI), (-PI / 2 if sz > 0 else PI / 2)
    for a, g in ((ax, (1 if sz > 0 else -1) * (1 if sx < 0 else -1)), (az, (-1 if sz > 0 else 1) * (1 if sx < 0 else -1))):
        rizo(mo, x, z, a, .085 * e, 1.4, g, .023 * e, -.10, .24 * e); rizo(mo, x, z, a, .050 * e, 1.2, -g, .015 * e, -.09, .40 * e); hoja(mo, x, z, a, .34 * e, .055 * e, -.09)
    hoja(mo, x, z, math.atan2(sz, sx), .24 * e, .075 * e, -.10); rueda_frente(mo, x, z, [(.001, .0), (.10 * e, .0), (.10 * e, .035), (.082 * e, .06), (.066 * e, .035), (.001, .03)], -.09)

def marco(H=3, nombre='marco'):
    """Marco de la ilustración. Hueco: x ±1, z 0…H. El remate alto y el bajo llevan engaste vacío."""
    mo, mn = oro('oro', (1., .62, .27), .17, True, .07), piedra('ob', (.016, .017, .024)); mj = joya()
    cerco('canto', mo, -1, 0, 1, H, [(0, -.08), (0, .05), (.012, .075), (.032, .075), (.044, .045), (.044, -.08)]); cerco('canal', mn, -1, 0, 1, H, [(.044, -.08), (.044, .03), (.090, .022), (.128, .03), (.128, -.08)]); cerco('fuera', mo, -1, 0, 1, H, [(.128, -.08), (.128, .05), (.142, .095), (.168, .108), (.190, .080), (.200, .03), (.200, -.08)])
    for i in range(H * 9): [bola(mo, s * 1.086, .15 + i * (H - .3) / (H * 9 - 1), .0125, -.03) for s in (-1, 1)]
    for i in range(17): [bola(mo, -.86 + i * 1.72 / 16, z, .0125, -.03) for z in (-.086, H + .086)]
    for sx in (-1, 1):
        for sz in (-1, 1): esquina(mo, sx * 1.10, H / 2 + sz * (H / 2 + .10), sx, sz, 1.0); gema(mj, sx * 1.10, H / 2 + sz * (H / 2 + .10), .042, .13, sx * sz * PI / 4, -.17, 3)
    for s in (-1, 1): # remate de arriba
        a = 0 if s > 0 else PI; rizo(mo, s * .22, H + .17, a, .12, 1.5, s, .030, -.10, .14); rizo(mo, s * .26, H + .16, a, .062, 1.3, -s, .018, -.08, .42); hoja(mo, s * .20, H + .19, a + s * .30, .42, .08, -.10); hoja(mo, s * .15, H + .33, a + s * 1.0, .24, .06, -.09)
        rizo(mo, s * .15, -.15, a, .075, 1.4, -s, .021, -.10, .12); hoja(mo, s * .13, -.16, a - s * .22, .32, .06, -.09)
    rueda_frente(mo, 0, H + .24, [(.17, .0), (.17, .07), (.195, .12), (.225, .12), (.25, .06), (.25, .0)], -.06); rueda_frente(mn, 0, H + .24, [(.001, .0), (.175, .0), (.175, .02), (.001, .02)], -.06)
    for i in range(14): b = 2 * PI * i / 14; bola(mo, .235 * math.cos(b), H + .24 + .235 * math.sin(b), .017, -.17)
    hoja(mo, 0, H + .44, PI / 2, .20, .06, -.10); rueda_frente(mo, 0, -.19, [(.085, .0), (.085, .05), (.10, .085), (.12, .05), (.12, .0)], -.06); rueda_frente(mn, 0, -.19, [(.001, .0), (.09, .0), (.09, .02), (.001, .02)], -.06); hoja(mo, 0, -.28, -PI / 2, .13, .045, -.09)
    luces(0, H / 2 + .05, 3.2); foto(0, H / 2 + .11, 2.72, H + 1.14, PX(1000), nombre)
def cuadrado(): marco(2, 'cuadrado')
def panel():
    """Marco elástico: en CSS va como border-image; los lados son rectos para poder estirarse."""
    mo = oro('oro', (1., .62, .27), .16, True, .06); q = 1.5
    cerco('a', mo, -q, -q, q, q, [(0, -.03), (0, .02), (.010, .034), (.026, .034), (.036, .02), (.036, -.03)]); cerco('b', mo, -q + .075, -q + .075, q - .075, q - .075, [(0, -.03), (0, .008), (.008, .014), (.014, .008), (.014, -.03)])
    for sx in (-1, 1):
        for sz in (-1, 1): esquina(mo, sx * q, sz * q, sx, sz, .80); gema(joya((1., .74, .36)), sx * q, sz * q, .034, .11, sx * sz * PI / 4, -.17, 3)
    luces(0, 0, 3.); foto(0, 0, 3.44, 3.44, PX(900), 'panel')
def medallon():
    """Disco de obsidiana con aro de oro para cifras y botones."""
    mo, mn = oro('oro', (1., .62, .27), .17, True, .07), piedra('ob', (.014, .016, .024)); mj = joya((1., .80, .46))
    rueda_frente(mn, 0, 0, [(.001, .015), (.55, .03), (.80, .07), (.80, 0), (.001, 0)], 0, 128); rueda_frente(mo, 0, 0, [(.78, .0), (.78, .08), (.80, .125), (.84, .14), (.875, .11), (.875, .08), (.905, .08), (.905, .10), (.93, .115), (.955, .09), (.955, .0)], 0, 160); rueda_frente(mo, 0, 0, [(.700, .05), (.700, .066), (.712, .072), (.724, .066), (.724, .05)], 0, 128)
    for i in range(36): b = 2 * PI * i / 36; bola(mo, .89 * math.cos(b), .89 * math.sin(b), .017, -.085)
    for i in range(4):
        b = PI / 2 * i; hoja(mo, .84 * math.cos(b), .84 * math.sin(b), b, .24, .085, -.09); gema(mj, .945 * math.cos(b), .945 * math.sin(b), .045, .15, PI / 2 - b, -.15, 5)
        for s in (-1, 1): rizo(mo, .945 * math.cos(b + s * .05), .945 * math.sin(b + s * .05), b + s * PI / 2, .045, 1.2, -s, .017, -.08, .10)
    luces(0, 0, 2.); foto(0, 0, 2.3, 2.3, PX(420), 'medallon')
def separador():
    """Filete con joya central."""
    mo = oro('oro', (1., .62, .27), .16, True, .06)
    for s in (-1, 1):
        a = 0 if s > 0 else PI; hoja(mo, s * .13, 0, a, .52, .055, -.05); rizo(mo, s * .16, .02, a, .06, 1.4, s, .017, -.06, .30); rizo(mo, s * .16, -.02, a, .06, 1.4, -s, .017, -.06, .30); rizo(mo, s * .5, .0, a, .034, 1.2, s, .011, -.05, .42)
        bm = bmesh.new(); V = [bm.verts.new(v) for v in ((s * .5, -.03, .012), (s * .5, -.03, -.012), (s * 3.3, -.03, 0))]; bm.faces.new(V if s < 0 else V[::-1]); o = obj(bm, 'hilo', mo); o.modifiers.new('g', 'SOLIDIFY').thickness = .02
    gema(joya((1., .74, .36)), 0, 0, .085, .26, 0, -.12, 9); luces(0, 0, 1.6); foto(0, 0, 6.8, .46, PX(1200), 'separador')
def peana():
    """Estrado de obsidiana con runas, visto un poco desde arriba."""
    mo, mn, mm = oro('oro', (1., .62, .27), .2, True, .08), piedra('ob', (.020, .022, .030)), marmol(); mr = mat('luz', (0, 0, 0), 0, 1, (.82, .90, 1.), 3.2)
    for r, z in ((2.7, .20), (2.2, .40)): torno('g', mn, [(.01, z - .2), (r, z - .2), (r, z - .04), (r - .035, z), (.01, z)], 160); torno('f', mo, [(r - .01, z - .10), (r + .03, z - .10), (r + .03, z - .05), (r - .01, z - .05)], 200)
    torno('s', mm, [(.01, .40), (2.12, .40), (2.12, .404), (.01, .404)], 128)
    for r, w in ((1.95, .035), (1.40, .035)): torno('a', mr, [(r, .404), (r + w, .404), (r + w, .410), (r, .410)], 160)
    q = random.Random(11)
    for i in range(26): a = 2 * PI * i / 26; o = glifo(q, mr, None); o.location = (1.69 * math.cos(a), 1.69 * math.sin(a), .40); o.rotation_euler = (0, 0, a - PI / 2); o.scale = (.20, .20, .1)
    luz('AREA', (-4, -4, 5), (1., .84, .62), 420, 2., mira=(0, 0, 0)); luz('AREA', (4.5, 1, 3), (.55, .72, 1.), 300, 2., mira=(0, 0, .3)); luz('AREA', (0, 4, 3), (.7, .8, 1.), 260, 3., mira=(0, 0, .3))
    for l in bpy.context.scene.objects:
        if l.type == 'LIGHT': l.visible_glossy = False # la obsidiana es un espejo
    foto(0, 0, 6.2, 2.3, PX(1100), 'peana', ((0, -9.2, 2.6), (0, 0, .02), 50))

if __name__ == '__main__': vacia(); {'marco': marco, 'cuadrado': cuadrado, 'panel': panel, 'medallon': medallon, 'separador': separador, 'peana': peana}[PLANO]()
