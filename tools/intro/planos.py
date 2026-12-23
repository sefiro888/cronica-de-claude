"""Planos 3D de la presentación. Cada función monta su escena y la rueda.
Las duraciones salen de la música: 100 pulsos por minuto, compás de 2,4 s."""
import glob, os
from templo import *

CINE = os.environ.get('CINE', os.path.join(os.path.dirname(os.path.abspath(SALIDA))))
def rot(o): return (o, 'rotation_euler')
def mira_camara(o):
    c = o.constraints.new('TRACK_TO'); c.target = bpy.context.scene.camera; c.track_axis = 'TRACK_Z'; c.up_axis = 'UP_Y'
def latido(t, T=1.2): x = t % T; return math.exp(-x * 7) + .6 * math.exp(-abs(x - .24) * 11)

def anillos(T, seg, giro, v=1.):
    """Los tres aros giran a su aire; «giro(t)» es el ángulo acumulado."""
    base = ((1.18, .22), (.62, -.86), (1.52, .95))
    for a, (x, y), k in zip(T.aros, base, (1., -1.35, 1.8)):
        anima(seg, (a, 'rotation_euler', lambda t, x=x, y=y, k=k: Euler((x + .30 * math.sin(giro(t) * .31 * k), y + .26 * math.cos(giro(t) * .23 * k), giro(t) * .55 * k))))
def trozos(T, seg, dist, giro):
    for o, a, r, z, w, eje in T.trozos:
        anima(seg, (o, 'location', lambda t, a=a, r=r, z=z, w=w: Vector((math.cos(a + giro(t) * .35 * (1 + .3 * w)) * r * dist(t), math.sin(a + giro(t) * .35 * (1 + .3 * w)) * r * dist(t), T.z + z * (.55 + .45 * dist(t)) + .05 * math.sin(t * 2 + a)))),
              (o, 'rotation_euler', lambda t, a=a, w=w, eje=eje: Euler((eje.x * .5 + giro(t) * .25 * w, eje.y * .5, a + giro(t) * .4))))

def aro():
    """1 · Detalle del aro: una luz recorre el oro y despierta las runas."""
    seg = 2.4; T = templo(portales=False); g = lambda t: 1.2 + t * .22
    for a in T.aros[1:]: a.hide_render = True
    A = T.aros[0]; anima(seg, (A, 'rotation_euler', lambda t: Euler((.16, .10, .3 + t * .075)))); trozos(T, seg, lambda t: 1.9, g)
    camara(seg, lambda t: vlerp((3.30, -2.05, T.z + .30), (3.62, -1.50, T.z + .52), t / seg), lambda t: vlerp((1.95, -.35, T.z - .02), (2.10, -.05, T.z + .02), t / seg), 48, .8, a_foco=lambda t: lerp(1.55, 1.62, t / seg))
    k = luz('AREA', (0, 0, 0), (1., .74, .46), 520, .5, nombre='barrido'); anima(seg, (k, 'location', lambda t: Vector((4.4, lerp(4.6, -3.2, ss(-.2, 2.3, t)), T.z + 1.5))))
    c = k.constraints.new('TRACK_TO'); c.target = A; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'; luz('AREA', (-2, 5, T.z + 3), (.35, .55, 1.), 260, 2., mira=(2.3, 0, T.z))
    anima_onda(seg, 'runas', lambda t: .02 + 1.1 * ss(1.1, 2.2, t)); anima_onda(seg, 'cristal', lambda t: .25 + .5 * latido(t)); anima(seg, (T.luzc.data, 'energy', lambda t: 10 + 40 * latido(t)))
    brasas(90, ((1.5, 4.5), (-2, 3), (T.z - 1.2, T.z + 1.)), seg, tam=(.003, .009)); rueda(seg)

def faceta():
    """2 · El cristal por dentro, con el pulso de un corazón."""
    seg = 2.4; T = templo(portales=False); g = lambda t: 2.4 + t * .3; anillos(T, seg, g); trozos(T, seg, lambda t: 1.7 - .06 * t, g)
    anima(seg, (T.cristal, 'rotation_euler', lambda t: Euler((.03, .02, .4 + t * .16))))
    camara(seg, lambda t: vlerp((2.5, -3.0, T.z - .75), (1.9, -3.1, T.z + .35), ss(-.3, 2.7, t)), lambda t: vlerp((.05, 0, T.z - .30), (.0, 0, T.z + .12), t / seg), 58, .8, a_foco=lambda t: 3.25)
    luz('AREA', (-3, 2.5, T.z + 2.4), (.55, .75, 1.), 420, 1.2, mira=(0, 0, T.z)); luz('AREA', (3.6, 1.2, T.z - 1.2), (1., .62, .30), 220, .7, mira=(0, 0, T.z))
    anima_onda(seg, 'runas', lambda t: 1.1); anima_onda(seg, 'cristal', lambda t: .55 + 1.7 * latido(t) + .8 * ss(1.2, 2.4, t)); anima(seg, (T.luzc.data, 'energy', lambda t: 60 + 220 * latido(t)))
    brasas(70, ((-1.5, 2), (-2, 1.5), (T.z - 1.4, T.z + 1.2)), seg, (.45, .75, 1.), 24, (.003, .008)); rueda(seg)

def despertar():
    """3 · Los fragmentos se juntan, los aros aceleran y el Nexo prende en 3,6 s."""
    seg = 4.8; T = templo(); I = 3.6; g = lambda t: 3 + .5 * t + (.9 * max(0, t - .8) ** 2 if t < I else .9 * 2.8 ** 2 + 5.0 * (1 - math.exp(-(t - I) * 1.2)))
    anillos(T, seg, g); trozos(T, seg, lambda t: lerp(2.5, 1.05, ss(0, I - .1, t)) if t < I else 1.05 + 1.5 * (1 - math.exp(-(t - I) * 2.6)), g); anima(seg, (T.cristal, 'rotation_euler', lambda t: Euler((.03, .02, g(t) * .3))))
    camara(seg, lambda t: Vector((math.cos(-2.05 + .16 * t) * lerp(7.6, 6.0, ss(0, 4.8, t)), math.sin(-2.05 + .16 * t) * lerp(7.6, 6.0, ss(0, 4.8, t)), lerp(.95, 1.7, ss(0, 4.8, t)))), (0, 0, T.z - .05), 30, 1.6, sacude=lambda t: .02 * ss(2.4, I, t) + .10 * golpe(t - I, .03, 3.))
    f = lambda t: .5 + 1.4 * latido(t) * (t < 2.4) + 3.2 * ss(1.6, I, t) + 34 * golpe(t - I, .04, 4.5) + 3 * (t > I)
    anima_onda(seg, 'cristal', f); anima_onda(seg, 'runas', lambda t: 1. + 3 * ss(1.4, I, t) + 6 * golpe(t - I, .04, 2.5)); anima_onda(seg, 'onda', lambda t: -5 if t < I else 1 + 13 * (t - I)); anima(seg, (T.luzc.data, 'energy', lambda t: 260 * f(t)))
    luz('AREA', (6, 5, 7), (1., .66, .36), 700, 2., mira=(0, 0, T.z)); luz('AREA', (-7, 3, 5), (.35, .5, 1.), 420, 3., mira=(0, 0, T.z)); h, v = halo('halo', (0, 0, T.z), (9, 9), (.22, .50, 1.), .1); mira_camara(h); anima(seg, (v, 'valor', lambda t: .035 * f(t)))
    brasas(220, ((-6, 6), (-6, 6), (.2, 6)), seg, tam=(.005, .016)); rueda(seg)

def sala():
    """4 · La onda corre por el suelo y despiertan los veintiocho mundos."""
    seg = 4.8; T = templo(); g = lambda t: 30 + 1.1 * t; anillos(T, seg, g); trozos(T, seg, lambda t: 1.9 + .1 * t, g); anima(seg, (T.cristal, 'rotation_euler', lambda t: Euler((.03, .02, g(t) * .3))))
    camara(seg, lambda t: vlerp((-.6, -6.2, 1.15), (2.2, -15.2, 4.2), ss5(-.35, 5.2, t)), lambda t: vlerp((0, 0, 3.3), (0, 2.5, 4.9), ss(0, 4.8, t)), lambda t: lerp(20, 21, t / seg), 4., sacude=lambda t: .06 * golpe(t, .02, 2.2))
    f = lambda t: 5 + 16 * math.exp(-t * 2.6); anima_onda(seg, 'cristal', f); anima_onda(seg, 'runas', lambda t: 4.); anima_onda(seg, 'onda', lambda t: 2 + 11.5 * t); anima_onda(seg, 'candil', lambda t: .1 + 1.1 * ss(1.1, 3., t)); anima_onda(seg, 'cielo', lambda t: .2 + 1. * ss(.6, 3., t)); anima(seg, (T.luzc.data, 'energy', lambda t: 420 * f(t)))
    for a, v, o in T.portal:
        d = abs((a - PI / 2 + PI) % (2 * PI) - PI) / PI; t0 = .95 + 1.75 * d; anima(seg, (v, 'valor', lambda t, t0=t0: .02 + 1.75 * ss(t0, t0 + .5, t) + 5 * golpe(t - t0 - .1, .12, 5.)))
    h, v = halo('halo', (0, 0, T.z), (12, 12), (.25, .52, 1.), .3); mira_camara(h); anima(seg, (v, 'valor', lambda t: .05 * f(t))); halo('bruma', (0, 13.5, 2.6), (40, 6.4), (.42, .34, .40), .10, forma='bruma'); halo('rayo', (0, .1, 11.8), (5.6, 16), (.45, .62, 1.), .22, forma='rayo')
    luz('SPOT', (0, 0, 19), (.5, .68, 1.), 9000, 1.2, mira=(0, 0, 0)).data.spot_size = .5; brasas(260, ((-9, 9), (-14, 9), (.2, 9)), seg, tam=(.006, .018)); rueda(seg)

def umbral():
    """5 · Embestida de cámara contra un portal. UMBRAL = nombre de la ilustración."""
    nombre = os.environ['UMBRAL']; vivos = {}; d = sorted(glob.glob(os.path.join(CINE, 'vivo', nombre, '*.jpg')))
    if d: vivos[nombre] = (d[0], len(d))
    seg = .8; T = templo(vivos=vivos); i = PORTALES.index(nombre); a = 2 * PI * i / 28; c = Vector((math.cos(a), math.sin(a), 0)); l = Vector((-math.sin(a), math.cos(a), 0)); s = 1 if i % 2 else -1; g = lambda t: 40 + 1.1 * t; anillos(T, seg, g); trozos(T, seg, lambda t: 2.2, g)
    camara(seg, lambda t: c * lerp(9.6, R_SALA - 1.75, max(0, t / seg) ** 2.1) + l * s * lerp(2.6, 0, ss(0, .75, t)) + Vector((0, 0, lerp(1.35, 2.62, ss(0, .8, t)))), lambda t: c * R_SALA + Vector((0, 0, 2.62)), 26, 5., alabeo=lambda t: s * .16 * (1 - ss(0, .75, t)), pulso=.004)
    for b, v, o in T.portal: v.outputs[0].default_value = 1.6 if abs(b - a) > .01 else 1.25
    anima_onda(seg, 'cristal', lambda t: 6.); anima_onda(seg, 'runas', lambda t: 4.); anima_onda(seg, 'onda', lambda t: 30.); [anima_onda(seg, n_, lambda t: .8) for n_ in ('candil', 'cielo')]; T.luzc.data.energy = 2600; brasas(160, ((min(0, c.x * 19), max(1, c.x * 19)), (min(0, c.y * 19), max(1, c.y * 19)), (.2, 6)), seg, tam=(.006, .016)); rueda(seg)

# ── cartas ──────────────────────────────────────────────────────────────────
CW, CH = 2.0, 2.0 * 835 / 559
def contorno(w, h, r, n=8):
    P = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, PI / 2), (-w / 2 + r, -h / 2 + r, PI), (w / 2 - r, -h / 2 + r, 1.5 * PI)): P += [(cx + r * math.cos(a0 + PI / 2 * i / n), cy + r * math.sin(a0 + PI / 2 * i / n)) for i in range(n + 1)]
    return P
_carta = {}
def malla_carta(cara, dorso, canto):
    clave = cara.name
    if clave in _carta: return _carta[clave]
    P = contorno(CW, CH, .10); bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); g = .022
    A = [bm.verts.new((x, y, g)) for x, y in P]; B = [bm.verts.new((x, y, -g)) for x, y in P]; f = bm.faces.new(A); f.material_index = 0; b = bm.faces.new(B[::-1]); b.material_index = 1
    for i in range(len(P)): q = bm.faces.new((B[i], B[(i + 1) % len(P)], A[(i + 1) % len(P)], A[i])); q.material_index = 2
    for l in f.loops: l[uv].uv = (l.vert.co.x / CW + .5, l.vert.co.y / CH + .5)
    for l in b.loops: l[uv].uv = (.5 - l.vert.co.x / CW, l.vert.co.y / CH + .5)
    me = bpy.data.meshes.new('carta'); bm.normal_update(); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in (cara, dorso, canto)]; _carta[clave] = me; return me
def mat_cara(ruta, luzp=.30, lamina=True):
    """Papel barnizado: relieve sacado de la propia carta y un velo irisado muy leve."""
    m = mat('cara-' + os.path.basename(ruta), rug=.34, coat=1.); k = Nudos(m); t = k.n('ShaderNodeTexImage'); t.image = imagen(ruta); t.extension = 'EXTEND'; k.en(k.b, 'Base Color', t.outputs[0]); k.en(k.b, 'Emission Color', t.outputs[0]); k.en(k.b, 'Emission Strength', luzp); k.b.inputs['Metallic'].default_value = .25
    if lamina: k.b.inputs['Thin Film Thickness'].default_value = 380.; k.b.inputs['Thin Film IOR'].default_value = 1.35
    g = k.n('ShaderNodeRGBToBW'); k.L.new(t.outputs[0], g.inputs[0]); k.bump(g.outputs[0], .25, .012); return m
def cartas(que='cartas'):
    R = sorted(glob.glob(os.path.join(CINE, que, '*.png'))); dorso = mat_cara(os.path.join(CINE, 'dorso.png'), .16); canto = oro('canto', rug=.3, mugre=False); return {os.path.basename(r)[:-4]: malla_carta(mat_cara(r), dorso, canto) for r in R}
def pon(me, nombre='carta'):
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); return o

def sobre():
    """6 · El sobre sellado, el desgarro de luz y las cinco cartas."""
    seg = 4.8; T = templo(cristal=False); z0 = 2.75; I = 1.5; W, H = 2.3, 3.45; Y = .872; im = imagen(os.path.join(RAIZ, 'public', 'assets', 'interface', 'sobre-nexo-v1.webp'))
    m = mat('lamina', rug=.24, metal=.72, coat=.6); k = Nudos(m); t = k.n('ShaderNodeTexImage'); t.image = im; k.en(k.b, 'Base Color', k.mez(.12, t.outputs[0], (1, 1, 1))); g = k.n('ShaderNodeRGBToBW'); k.L.new(t.outputs[0], g.inputs[0]); k.en(k.b, 'Emission Color', t.outputs[0]); k.en(k.b, 'Emission Strength', .10)
    k.bump(k.mat('ADD', k.mat('MULTIPLY', g.outputs[0], .55), k.mat('MULTIPLY', k.ruido(3.2, 5, 1.2), .9)), .42, .05)
    def hoja(y0, y1, nombre):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); nx, ny = 48, max(3, int(80 * (y1 - y0)))
        def z(u, v): # colchón de aire: plano en los cierres, con pliegues que nacen de ellos
            e = min(1, max(0, min(v - .035, .965 - v) / .16)); e = e * e * (3 - 2 * e); return (.17 * (1 - abs(2 * u - 1) ** 3.2) + .012 * math.sin(u * 46 + 3 * math.sin(v * 9)) * (1 - e) ** .5 * min(1, 6 * min(v, 1 - v))) * (.12 + .88 * e) + .004
        for lado in (1, -1):
            V = [[bm.verts.new(((u / nx - .5) * W * (1 - .012 * math.sin(PI * (y0 + (y1 - y0) * v / ny))), ((y0 + (y1 - y0) * v / ny) - .5) * H, lado * z(u / nx, y0 + (y1 - y0) * v / ny))) for u in range(nx + 1)] for v in range(ny + 1)]
            for v in range(ny):
                for u in range(nx):
                    f = bm.faces.new((V[v][u], V[v][u + 1], V[v + 1][u + 1], V[v + 1][u]) if lado > 0 else (V[v][u], V[v + 1][u], V[v + 1][u + 1], V[v][u + 1]))
                    for l in f.loops: x = l.vert.co.x / W + .5; l[uv].uv = (x if lado > 0 else 1 - x, l.vert.co.y / H + .5)
        return obj(bm, nombre, m, True)
    P = bpy.data.objects.new('p', None); bpy.context.scene.collection.objects.link(P); cu, ti = hoja(0, Y, 'cuerpo'), hoja(Y, 1, 'tira'); cu.parent = P; ti.parent = P
    for txt, tam, y in (('CRÓNICAS', .26, -.395), ('DEL NEXO', .15, -.455)):
        c = bpy.data.curves.new(txt, 'FONT'); c.body = txt; c.font = bpy.data.fonts.load(os.path.join(CINE, 'cinzel700.ttf')); c.size = tam; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .006; c.bevel_depth = .003; c.space_character = 1.12; c.materials.append(oro('letra', rug=.2, mugre=False, var=.03)); o = bpy.data.objects.new(txt, c); bpy.context.scene.collection.objects.link(o); o.parent = P; o.location = (0, y * H + .30, .176)
    giro = lambda t: lerp(-.75, .10, ss(0, 1.35, t)) + .05 * math.sin(t * 1.4)
    tiembla = lambda t: .012 * ss(.7, I, t) * (t < I)
    anima(seg, (P, 'location', lambda t: Vector((ruido(t * 24, 1) * tiembla(t) * 2, 0, z0 + .06 * math.sin(t * 1.6) + ruido(t * 24, 2) * tiembla(t) * 2 - 6.5 * max(0, t - I - .35) ** 2))), (P, 'rotation_euler', lambda t: Euler((PI / 2 - .06 + .5 * max(0, t - I - .3), 0, giro(t)))))
    anima(seg, (ti, 'location', lambda t: Vector((0, 0, 0)) if t < I else Vector((1.9 * (t - I), 3.6 * (t - I) - 3.2 * (t - I) ** 2, 2.4 * (t - I)))), (ti, 'rotation_euler', lambda t: Euler((0, 0, 0)) if t < I else Euler((-5.5 * (t - I), 2.2 * (t - I), -3.4 * (t - I)))))
    C = cartas('heroes'); E = [C[n] for n in ('arcangel-del-veredicto', 'senor-osario', 'dragon-caldera', 'leviatan-abismal', 'serpiente-emplumada') if n in C] or list(C.values())[:5]
    for i, me in enumerate(E):
        u = i - 2; o = pon(me); orden = (2, 1, 3, 0, 4).index(i); t0 = I + .05 + .13 * orden; fin = Vector((u * 1.42, -2.3 - .32 * (2 - abs(u)), 2.80 - .08 * u * u)); o.scale = (.68,) * 3
        def pos(t, t0=t0, fin=fin, u=u):
            if t < t0: return Vector((0, 0, z0 - .25))
            s = 1 - (1 - lim((t - t0) / 1.25)) ** 3.4; a = Vector((0, 0, z0 - .25)); m1 = Vector((u * .15, 0, z0 + 3.9)); m2 = Vector((u * 1.3, -1.6, z0 + 3.4)); q_ = 1 - s; return a * q_ ** 3 + m1 * 3 * s * q_ * q_ + m2 * 3 * s * s * q_ + fin * s ** 3 + Vector((0, 0, .035 * math.sin(t * 1.7 + u)))
        def gir(t, t0=t0, u=u):
            s = 1 - (1 - lim((t - t0) / 1.35)) ** 3.; return Euler((PI / 2 - .04, 0, (1 - s) * (2 * PI + .8) * (1 if u >= 0 else -1) + s * (u * -.13 + .05 * math.sin(t * 1.1 + u))))
        anima(seg, (o, 'location', pos), (o, 'rotation_euler', gir), (o, 'hide_render', lambda t, t0=t0: t < t0 - .05))
    camara(seg, lambda t: vlerp((1.5, -7.6, 2.2), (0, -6.6, 2.75), ss(0, 1.4, t)) + Vector((0, -3.3, .25)) * ss(I, I + 1.1, t) + Vector((.5 * (t - 2.6), .30 * (t - 2.6), 0)) * (t > 2.6), lambda t: vlerp((0, 0, z0), (0, 0, 2.85), ss(I, 3, t)), 36, 2.4, a_foco=lambda t: lerp(6.8, 7.6, ss(I, 2.6, t)), sacude=lambda t: .03 * ss(.9, I, t) * (t < I) + .10 * golpe(t - I, .03, 3.5))
    L = luz('AREA', (0, 0, 0), (1., .86, .62), 0, .5, nombre='boca'); L.parent = P; L.location = (0, (Y - .5) * H - .25, 0); L.rotation_euler = (-PI / 2, 0, 0); fz = lambda t: 1500 * ss(.8, I, t) ** 3 + 26000 * golpe(t - I, .03, 1.7) * (t >= I); anima(seg, (L.data, 'energy', fz)); L2 = luz('POINT', (0, -.2, z0 + 1.4), (1., .80, .5), 0, .5); anima(seg, (L2.data, 'energy', lambda t: 7000 * golpe(t - I, .03, 1.5)))
    h, v = halo('rayos', (0, .25, z0 + 3.9), (3.4, 5.6), (1., .76, .42), 0, forma='rayo'); h.rotation_euler = (-PI / 2, 0, 0); anima(seg, (v, 'valor', lambda t: 5.5 * golpe(t - I, .05, 1.1))); h2, v2 = halo('fogonazo', (0, -.3, z0 + 1.3), (9, 6), (1., .74, .42), 0); mira_camara(h2); anima(seg, (v2, 'valor', lambda t: 9 * golpe(t - I, .03, 3.4) + .25 * ss(.8, I, t) * (t < I)))
    luz('AREA', (-4.6, -5, 5.2), (.62, .76, 1.), 620, 2.4, mira=(0, 0, 2.6)); luz('AREA', (5.5, -3.8, 4.4), (1., .72, .44), 760, 1.6, mira=(0, -1, 2.6)); luz('AREA', (0, 5.5, 5.5), (.45, .62, 1.), 900, 2., mira=(0, 0, 2.8))
    for b, vv, o in T.portal: vv.outputs[0].default_value = 1.15
    anima_onda(seg, 'onda', lambda t: 30.); [anima_onda(seg, n_, lambda t: .8) for n_ in ('candil', 'cielo')]; anima_onda(seg, 'runas', lambda t: 2.5 + 5 * golpe(t - I, .05, 2)); halo('bruma', (0, 13.5, 2.6), (40, 6.4), (.42, .34, .40), .10, forma='bruma')
    q = random.Random(8); mb = mat('chispa', (0, 0, 0), 0, 1, (1., .72, .32), 60)
    for i in range(240):
        o = pon(remache(mb), 'chispa'); s = q.uniform(.005, .017); o.scale = (s,) * 3; d = Vector((q.gauss(0, .55), q.gauss(-.25, .5), abs(q.gauss(.8, .5)))) * q.uniform(1.6, 6.5)
        anima(seg, (o, 'location', lambda t, d=d: Vector((0, 0, z0 + 1.25)) + d * (1 - math.exp(-max(0, t - I) * 1.7)) / 1.1 - Vector((0, 0, .55)) * max(0, t - I) ** 2), (o, 'hide_render', lambda t: t < I))
    rueda(seg)

def losa():
    """7 · Dos cartas caen sobre la obsidiana: peso, polvo y grietas de luz."""
    seg = 2.4; T = templo(cristal=False); C = cartas('heroes'); n1, n2 = 'dragon-caldera', 'kraken-del-abismo'; G = (.36, 1.44); z = .024; esc = .9
    def cae(o, t0, x, y, g, s):
        anima(seg, (o, 'location', lambda t: Vector((x + s * 1.6 * lim((t0 - t) / .36), y - 1.2 * lim((t0 - t) / .36), z + 6.2 * lim((t0 - t) / .36) ** 1.5 + .07 * math.exp(-max(0, t - t0) * 11) * abs(math.sin(max(0, t - t0) * 26)) * (t > t0)))),
              (o, 'rotation_euler', lambda t: Euler((-.9 * lim((t0 - t) / .36), s * .8 * lim((t0 - t) / .36) + .035 * math.exp(-max(0, t - t0) * 10) * math.sin(max(0, t - t0) * 40), g + s * 1.9 * lim((t0 - t) / .36)))))
    for nm, t0, x, y, g, s in ((n1, G[0], -1.06, 0, .10, -1), (n2, G[1], 1.10, .12, -.12, 1)): o = pon(C[nm]); o.scale = (esc,) * 3; o.location = (x, y - 24, z); cae(o, t0, x, y - 24, g, s)
    S0 = Vector((0, -24, 0))
    # Lejos del estrado para que solo mande el golpe: suelo limpio y luz rasante.
    camara(seg, lambda t: S0 + vlerp((-2.0, -3.3, 2.5), (-.35, -3.6, 3.5), ss(-.2, 2.6, t)), lambda t: S0 + vlerp((-.95, -.05, .1), (.10, .02, .0), ss(.7, 1.7, t)), 32, 2.2, sacude=lambda t: sum(.11 * golpe(t - x, .02, 6.) for x in G))
    luz('AREA', S0 + Vector((-4.2, 3.6, 2.0)), (1., .60, .28), 460, 1.2, mira=S0 + Vector((-.5, 0, 0))); luz('AREA', S0 + Vector((5, 2.8, 2.4)), (.38, .66, 1.), 520, 1.4, mira=S0 + Vector((.6, 0, 0))); luz('AREA', S0 + Vector((0, -5.5, 4.6)), (.9, .92, 1.), 330, 2.6, mira=S0)
    for l in bpy.context.scene.objects:
        if l.type == 'LIGHT': l.visible_glossy = l.location.y < -26 # el suelo es un espejo: no debe enseñar los focos
    q = random.Random(12)
    for (t0, x, c) in ((G[0], -1.06, (1., .42, .10)), (G[1], 1.10, (.20, .85, 1.))):
        m = mat('grieta', (0, 0, 0), 0, 1, c, 1.); e = m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; n = Nudos(m).n('ShaderNodeValue'); m.node_tree.links.new(n.outputs[0], e); anima(seg, (n, 'valor', lambda t, t0=t0: 0 if t < t0 else 5 + 46 * math.exp(-(t - t0) * 4.)))
        for j in range(15): # grietas en zigzag que crecen desde el canto de la carta
            a = 2 * PI * j / 15 + q.uniform(-.15, .15); p = Vector((x, -24, .004)) + Vector((math.cos(a) * .55, math.sin(a) * .95, 0)); bm = bmesh.new(); w = q.uniform(.012, .026); L = [p.copy()]
            for s in range(7): a += q.uniform(-.55, .55); p = p + Vector((math.cos(a), math.sin(a), 0)) * q.uniform(.14, .34); L.append(p.copy())
            for s, (A, B) in enumerate(zip(L, L[1:])): k0, k1 = w * (1 - s / 7), w * (1 - (s + 1) / 7); d = (B - A).normalized(); n_ = Vector((-d.y, d.x, 0)); bm.faces.new([bm.verts.new(v) for v in (A + n_ * k0, A - n_ * k0, B - n_ * k1 * .99, B + n_ * k1 * .99)])
            o = obj(bm, 'grieta', m); anima(seg, (o, 'hide_render', lambda t, t0=t0: t < t0))
        mb = mat('ch', (0, 0, 0), 0, 1, c, 70); mp = piedra('esq', (.03, .03, .04)); roca = [bpy.data.meshes.new('r') for _ in range(4)]
        for r_ in roca: b_ = malla_cristal(1, 2, q.random(), 5); b_.to_mesh(r_); b_.free(); r_.materials.append(mp)
        for i in range(130):
            br = i < 85; o = pon(remache(mb) if br else q.choice(roca), 'ch'); s = q.uniform(.004, .011) if br else q.uniform(.008, .034); o.scale = (s,) * 3; a = q.uniform(0, 2 * PI); v = q.uniform(1.2, 5.2) * (1 if br else .7); up = q.uniform(.5, 3.6) * (1 if br else .75); p0 = Vector((x + math.cos(a) * .8, -24 + math.sin(a) * 1.25, .03)); vv = Vector((math.cos(a) * v, math.sin(a) * v, up)); w_ = q.uniform(-12, 12)
            anima(seg, (o, 'location', lambda t, p0=p0, vv=vv, t0=t0: p0 + vv * (1 - math.exp(-max(0, t - t0) * 1.5)) / 1.5 + Vector((0, 0, -max(0, min(p0.z + vv.z * (1 - math.exp(-max(0, t - t0) * 1.5)) / 1.5, 4.2 * max(0, t - t0) ** 2)) + .01))), (o, 'hide_render', lambda t, t0=t0: t < t0), (o, 'rotation_euler', lambda t, w_=w_, t0=t0: Euler((w_ * max(0, t - t0), w_ * .7 * max(0, t - t0), 0))))
        l = luz('POINT', Vector((x, -24, .9)), c, 0, .4); l.visible_glossy = False; anima(seg, (l.data, 'energy', lambda t, t0=t0: 0 if t < t0 else 620 * math.exp(-(t - t0) * 5.) + 6)); h, v = halo('polvo', Vector((x, -23.6, .35)), (5.6, 1.9), tuple(.5 + .3 * z_ for z_ in c), 0); mira_camara(h); anima(seg, (v, 'valor', lambda t, t0=t0: 0 if t < t0 else .55 * math.exp(-(t - t0) * 2.6)), (h, 'scale', lambda t, t0=t0: Vector((3 + 3.6 * (1 - math.exp(-max(0, t - t0) * 3)), 1.2 + 1.3 * (1 - math.exp(-max(0, t - t0) * 3)), 1))))
    brasas(60, ((-3, 3), (-27, -22), (0, 2.5)), seg, tam=(.003, .009)); rueda(seg)

def vortice():
    """8 · Todas las cartas giran en torno al Nexo y la cámara cruza el remolino."""
    seg = 4.8; T = templo(); g = lambda t: 50 + 1.6 * t; anillos(T, seg, g); trozos(T, seg, lambda t: 2.2, g); C = list(cartas('cartas').values()); q = random.Random(3)
    ojo = lambda t: Vector((math.cos(-1.9 + .42 * t) * lerp(13.5, 6.4, ss(-.4, 5.4, t)), math.sin(-1.9 + .42 * t) * lerp(13.5, 6.4, ss(-.4, 5.4, t)), lerp(8.8, 2.3, ss5(-.4, 5.2, t))))
    for i in range(400):
        u = i / 400; r = 4.2 + 11.5 * q.random() ** .8; a = u * 2 * PI * 9 + q.uniform(-.3, .3); z = lerp(.8, 15.5, q.random() ** 1.15); w = 2.3 / (r ** .55)
        # Ninguna carta puede taparle la vista a la cámara: se quitan las que pasarían rozándola.
        if min((Vector((math.cos(a + w * s / 10) * r, math.sin(a + w * s / 10) * r, z)) - ojo(s / 10)).length for s in range(49)) < 2.3: continue
        o = pon(C[i % len(C)]); o.scale = (q.uniform(.34, .56),) * 3; b1, b2, b3 = q.uniform(-.5, .5), q.uniform(-.6, .6), q.uniform(0, 6.28); d = 1 if q.random() < .5 else 0
        anima(seg, (o, 'location', lambda t, r=r, a=a, z=z, w=w, b3=b3: Vector((math.cos(a + w * t) * r, math.sin(a + w * t) * r, z + .4 * math.sin(t * .9 + b3)))), (o, 'rotation_euler', lambda t, a=a, w=w, b1=b1, b2=b2, b3=b3, d=d: Euler((PI / 2 + b1 + .25 * math.sin(t * 1.3 + b3), b2 * .5, a + w * t + (PI / 2 if d else -PI / 2) + b2 + .5 * math.sin(t * .8 + b3)))))
    camara(seg, ojo, lambda t: (0, 0, lerp(4.6, 3.2, t / seg)), lambda t: lerp(22, 27, t / seg), 2.8, alabeo=lambda t: -.16 + .05 * t)
    f = lambda t: 6 + 1.6 * t; anima_onda(seg, 'cristal', f); anima_onda(seg, 'runas', lambda t: 5.); anima_onda(seg, 'onda', lambda t: 30.); [anima_onda(seg, n_, lambda t: .8) for n_ in ('candil', 'cielo')]; anima(seg, (T.luzc.data, 'energy', lambda t: 900 * f(t))); h, v = halo('halo', (0, 0, T.z), (11, 11), (.25, .52, 1.), .3); mira_camara(h); anima(seg, (v, 'valor', lambda t: .05 * f(t)))
    for b, vv, o in T.portal: vv.outputs[0].default_value = 1.5
    luz('AREA', (7, -7, 11), (1., .74, .46), 3600, 4., mira=(0, 0, 4)); brasas(220, ((-10, 10), (-10, 10), (.5, 11)), seg, tam=(.006, .018)); rueda(seg)

def titulo():
    """9 · Contraluz, barrido de luz y nombre."""
    seg = 7.2; T = templo(); T.z = 5.35; T.cristal.location.z = T.z; T.luzc.location.z = T.z; [setattr(a.location, 'z', T.z) for a in T.aros]; g = lambda t: 60 + .55 * t; anillos(T, seg, g); trozos(T, seg, lambda t: 1.35 + 1.1 * math.exp(-t * 1.3), g); anima(seg, (T.cristal, 'rotation_euler', lambda t: Euler((.03, .02, g(t) * .35))))
    anima_onda(seg, 'suelo', lambda t: 1 - .80 * ss(.5, 2.2, t)); anima_onda(seg, 'candil', lambda t: .35 + .6 * ss(.4, 3, t)); anima_onda(seg, 'cielo', lambda t: .3 + .7 * ss(.4, 3, t)); mo = marfil(); ob = []
    for txt, tam, z, y, esp in (('CRÓNICAS', 1.72, 1.86, -4.2, 1.10), ('DEL NEXO', .84, .86, -4.4, 1.34)):
        c = bpy.data.curves.new(txt, 'FONT'); c.body = txt; c.font = bpy.data.fonts.load(os.path.join(CINE, 'cinzel700.ttf')); c.size = tam; c.align_x = 'CENTER'; c.extrude = tam * .085; c.bevel_depth = tam * .024; c.bevel_resolution = 5; c.space_character = esp; c.resolution_u = 24; c.materials.append(mo); o = bpy.data.objects.new(txt, c); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (PI / 2, 0, 0); o.location = (0, y, z); ob.append(o)
    for s in (-1, 1): caja('raya', mo, (1.75, .05, .035), (s * 3.55, -4.4, 1.13), b=.012); o = obj(malla_cristal(.075, .30, 7), 'rombo', T.trozos[0][0].data.materials[0]); o.location = (s * 2.60, -4.4, 1.13)
    camara(seg, lambda t: vlerp((-1.1, -12.6, 1.9), (0, -15.4, 3.0), 1 - math.exp(-t * .75)), lambda t: vlerp((0, -3, 2.9), (0, -2, 3.45), 1 - math.exp(-t * .8)), 36, .38, a_foco=lambda t: lerp(8.6, 11.0, 1 - math.exp(-t * .75)), sacude=lambda t: .08 * golpe(t, .02, 3.) + .07 * golpe(t - 2.6, .02, 4.))
    f = lambda t: 5 + 22 * golpe(t, .03, 2.6) + 14 * golpe(t - 2.6, .03, 2.6); anima_onda(seg, 'cristal', f); anima_onda(seg, 'runas', lambda t: 4. + 5 * golpe(t - 2.6, .03, 2)); anima_onda(seg, 'onda', lambda t: 2 + 13 * t); anima(seg, (T.luzc.data, 'energy', lambda t: 640 * f(t)))
    h, v = halo('halo', (0, .3, T.z), (15, 13), (.25, .52, 1.), .3); mira_camara(h); anima(seg, (v, 'valor', lambda t: .05 * f(t)))
    for b, vv, o in T.portal: anima(seg, (vv, 'valor', lambda t: .40 + .42 * ss(.2, 2.6, t)))
    k = luz('AREA', (0, 0, 0), (1., .93, .82), 0, 1.3, nombre='barrido'); anima(seg, (k, 'location', lambda t: Vector((lerp(-9.5, 2.2, ss(.15, 2.6, t)), -10.5, 4.4))), (k.data, 'energy', lambda t: 760 * ss(.1, .7, t))); c = k.constraints.new('TRACK_TO'); c.target = ob[0]; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    k2 = luz('AREA', (8.5, -7.5, 5.2), (.5, .70, 1.), 0, 2.2, mira=(1, -4.2, 2)); anima(seg, (k2.data, 'energy', lambda t: 420 * ss(1.4, 2.8, t))); luz('AREA', (0, -7.5, .25), (1., .78, .58), 16, 3.5, mira=(0, -4.2, 2.2)); luz('AREA', (-4, -12, 5.5), (1., .94, .86), 105, 3., mira=(0, -4.2, 1.6)); halo('bruma', (0, 13.5, 2.6), (40, 6.4), (.42, .34, .40), .08, forma='bruma'); brasas(300, ((-8, 8), (-13, 4), (.1, 8)), seg, tam=(.005, .017)); rueda(seg)

PLANOS = {f.__name__: f for f in (aro, faceta, despertar, sala, umbral, sobre, losa, vortice, titulo)}
