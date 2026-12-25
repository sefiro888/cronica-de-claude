"""Emblemas 3D de los modos de juego: retratos con fondo transparente.

blender -b -P emblemas.py -- <carpeta de salida> <nombre|todos> [lado] [muestras]
«todos» son los seis de los modos; `alba` y `grillete` son los sigilos de esos
dos pueblos (public/assets/factions/sigil-*.webp).
Comparten las piezas del taller de obstáculos; aquí no se hornea nada: se
fotografía la malla densa con luz de estudio.
"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'obstaculos'))
import bpy, bmesh, taller
from taller import *
from mathutils import Vector, Euler

salida, que = sys.argv[sys.argv.index('--') + 1:][:2]
extra = sys.argv[sys.argv.index('--') + 3:]
LADO = int(extra[0]) if extra else 420
MUESTRAS = int(extra[1]) if len(extra) > 1 else 48


def pbr(nombre, c, rug=.3, metal=1., rasp=.25, borde=None, emi=None, fuerza=0, trans=0., grano=22, sucio=None):
    """Metal o piedra de estudio: brillo variable, aristas pulidas y mugre en los huecos."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']
    geo = N.new('ShaderNodeNewGeometry')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = grano; n.inputs['Detail'].default_value = 8
    L.new(geo.outputs['Position'], n.inputs['Vector'])
    def mapa(v, a, z, p, q):
        k = N.new('ShaderNodeMapRange'); L.new(v, k.inputs[0])
        for i, x in enumerate((a, z, p, q)): k.inputs[i + 1].default_value = x
        return k.outputs[0]
    def mez(a, z, f):
        k = N.new('ShaderNodeMixRGB')
        for i, v in ((0, f), (1, a), (2, z)):
            if hasattr(v, 'links'): L.new(v, k.inputs[i])
            else: k.inputs[i].default_value = v if i == 0 else (*v, 1)
        return k.outputs[0]
    col = mez(c, tuple(x * .55 for x in c), mapa(n.outputs[0], .42, .68, 0, 1))
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .09; ao.samples = 8
    col = mez(sucio or tuple(x * .10 for x in c), col, mapa(ao.outputs[1], .25, .85, 0, 1))
    if borde: col = mez(col, borde, mapa(geo.outputs['Pointiness'], .51, .57, 0, .9))
    L.new(col, b.inputs['Base Color'])
    L.new(mapa(n.outputs[0], .3, .7, max(.03, rug - .12), rug + .16), b.inputs['Roughness'])
    b.inputs['Metallic'].default_value = metal
    if trans: b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = 1.55
    if emi: b.inputs['Emission Color'].default_value = (*emi, 1); b.inputs['Emission Strength'].default_value = fuerza
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = rasp; bu.inputs['Distance'].default_value = .006
    L.new(n.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m


def oro(): return pbr('oro', (.95, .58, .17), .24, borde=(1, .85, .50), sucio=(.12, .05, .01))
def acero(): return pbr('acero', (.62, .66, .72), .22, borde=(.95, .97, 1), sucio=(.05, .06, .08), rasp=.12)
def oscuro(): return pbr('oscuro', (.075, .085, .115), .36, borde=(.42, .46, .55), rasp=.4)
def piedra(): return pbr('piedra', (.085, .085, .105), .8, 0., 1.2, borde=(.42, .38, .34), grano=9, sucio=(.03, .03, .035))
def gema(c=(.03, .22, 1.), f=2.2):
    """Cristal que arde por dentro: el centro profundo y los cantos claros."""
    m = pbr('gema' + str(c), tuple(x * .5 for x in c), .07, 0., .04)
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    g = N.new('ShaderNodeNewGeometry'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 7; n.inputs['Detail'].default_value = 5; n.inputs['Distortion'].default_value = 1.4; L.new(g.outputs['Position'], n.inputs[0])
    # Cada faceta recibe su propia intensidad según hacia dónde mira.
    do = N.new('ShaderNodeVectorMath'); do.operation = 'DOT_PRODUCT'; L.new(g.outputs['Normal'], do.inputs[0]); do.inputs[1].default_value = (-.62, -.30, .72)
    fa = N.new('ShaderNodeMath'); fa.operation = 'MULTIPLY_ADD'; L.new(do.outputs['Value'], fa.inputs[0]); fa.inputs[1].default_value = .42; L.new(lw.outputs['Facing'], fa.inputs[2])
    su = N.new('ShaderNodeMath'); su.operation = 'MULTIPLY_ADD'; L.new(n.outputs[0], su.inputs[0]); su.inputs[1].default_value = .62; L.new(fa.outputs[0], su.inputs[2])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    claro = tuple(x + (1 - x) * .62 for x in c)
    e[0].position = .38; e[0].color = (*(x * .16 for x in c), 1); e[1].position = 1.; e[1].color = (*claro, 1); k = e.new(.68); k.color = (*(x * .85 for x in c), 1)
    L.new(su.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = min(1.5, .5 + f * .3)
    return m
def cuero(c=(.20, .035, .03)): return pbr('cuero' + str(c), c, .55, 0., .9, borde=tuple(min(1, x * 2.4 + .05) for x in c), grano=40)
def papel(): return pbr('papel', (.58, .44, .25), .85, 0., .4, borde=(1, .93, .75), sucio=(.30, .18, .07))


def filigrana(m, r, z, n, loc=(0, 0, 0), rot=(0, 0, 0), g=.010):
    """Volutas repetidas alrededor de un aro."""
    M = Euler(rot).to_matrix()
    for i in range(n):
        a = 2 * PI * i / n
        pts = []
        for k in range(14):
            t = k / 13; w = t * 4.2; q = .075 * (1 - t * .78)
            pts.append((r + q * math.cos(w) - .03, .10 * t - .05 + q * math.sin(w) * .6, z))
        o = tubo(m, pts, [g * (1 - .5 * k / 13) for k in range(14)], lados=8, suave=3)
        o.rotation_euler = (M @ Euler((0, 0, a)).to_matrix()).to_euler(); o.location = loc


def gemas(m, engaste, r, n, z, tam=.045, loc=(0, 0, 0), rot=(0, 0, 0)):
    M = Euler(rot).to_matrix()
    for i in range(n):
        a = 2 * PI * i / n
        p = Vector(loc) + M @ Vector((r * math.cos(a), r * math.sin(a), z))
        o = esfera(m, (tam, tam, tam * .8), p, rot, sub=2)
        for f in o.data.polygons: f.use_smooth = False
        anillo(engaste, tam * .56, tam * .16, p, rot, seg=18, lados=8)


def escaramuza():
    """Dos espadas cruzadas sobre un escudo con el cristal del Nexo."""
    A, O, D, G = acero(), oro(), oscuro(), gema()
    F = (PI / 2, 0, 0)
    torno(D, [(.01, .17), (.22, .15), (.44, .09), (.60, .02), (.62, -.03), (.30, .05), (.01, .08)], rot=F, lados=96)
    anillo(O, .60, .052, rot=F, seg=96, lados=16); anillo(O, .505, .018, (0, -.055, 0), F, seg=96); anillo(O, .27, .026, (0, -.135, 0), F, seg=72, lados=12)
    for i in range(12):
        # Rayos y puntas de lanza grabados alrededor del centro.
        a = 2 * PI * i / 12; k = Vector((math.cos(a), 0, math.sin(a))); q = Vector((-math.sin(a), 0, math.cos(a)))
        def y(r): return -(.165 - (r - .22) * .30)
        for s in (-1, 1): tubo(O, [k * .30 + Vector((0, y(.30), 0)), k * .385 + q * .040 * s + Vector((0, y(.385), 0)), k * .47 + Vector((0, y(.47) + .005, 0))], [.005, .011, .004], lados=8)
        esfera(O, (.022,) * 3, k * .385 + Vector((0, y(.385) - .004, 0)), sub=2)
    gemas(gema((1., .14, .05), 1.2), O, .60, 8, .05, .06, rot=F)
    for i in range(16):
        a = 2 * PI * (i + .5) / 16; remaches(O, [(.555 * math.cos(a), -.045, .555 * math.sin(a))], .016, F)
    for s in (-1, 1):
        def f():
            l = 1.72; w = .085
            bm = bmesh.new(); S = []
            for z, k in ((.40, 1), (.62, .80), (1.0, .86), (1.42, .80), (1.60, .56)):
                S.append([bm.verts.new(p) for p in ((-w * k, 0, z), (-w * k * .34, -.026, z), (-w * k * .16, -.012, z), (w * k * .16, -.012, z), (w * k * .34, -.026, z), (w * k, 0, z), (w * k * .3, .026, z), (-w * k * .3, .026, z))])
            t = bm.verts.new((0, 0, l))
            for p, q in zip(S, S[1:]):
                for j in range(8): bm.faces.new((p[j], p[(j + 1) % 8], q[(j + 1) % 8], q[j]))
            for j in range(8): bm.faces.new((S[-1][j], S[-1][(j + 1) % 8], t))
            bm.faces.new(S[0][::-1]); o = taller._obj(bm, A)
            for p in o.data.polygons: p.use_smooth = False
            tubo(O, [(-.30, 0, .47), (-.22, 0, .385), (0, -.01, .36), (.22, 0, .385), (.30, 0, .47)], [.018, .036, .046, .036, .018], lados=14)
            for k in (-1, 1): esfera(O, (.075,) * 3, (.305 * k, 0, .485), sub=3)
            tubo(cuero(), [(0, 0, .06), (.0, 0, .34)], .034, lados=16)
            for k in range(8): anillo(O, .036, .006, (0, 0, .08 + k * .033), (.25, 0, 0), seg=20, lados=6)
            torno(O, [(.01, -.075), (.05, -.06), (.066, 0), (.05, .05), (.03, .07)], lados=24)
            g = esfera(gema((1., .14, .05), 1.6), (.075, .05, .075), (0, -.055, .37), sub=2)
            for p in g.data.polygons: p.use_smooth = False
        coloca(nuevos(f), (-.62 * s, -.20 - .05 * (s > 0), -.66), (0, .76 * s, 0))
    c = cristal(G, .125, .46, (0, -.24, -.24)); cristal(G, .06, .20, (.13, -.20, -.19), (0, .5, 0)); cristal(G, .055, .18, (-.12, -.20, -.18), (0, -.55, 0))


def torre():
    P, O, D, G = piedra(), oro(), oscuro(), gema((.10, .85, .85), 2.6)
    fuego = gema((1., .30, .03), 5.)
    z = -.80
    for k, (r, h) in enumerate(((.52, .42), (.40, .42), (.29, .40), (.19, .34))):
        n = max(10, int(r * 46))
        for f in range(max(3, int(h / .075))):
            zz = z + (f + .5) * h / max(3, int(h / .075)); hh = h / max(3, int(h / .075))
            for i in range(n):
                a = 2 * PI * (i + .5 * (f % 2)) / n
                if -PI / 2 - .16 < math.atan2(math.sin(a), math.cos(a)) < -PI / 2 + .16 and k < 3 and .28 < (zz - z) / h < .80: continue
                caja(P, (2 * PI * r / n * .95, .10, hh * .93), (r * math.cos(a), r * math.sin(a), zz), (0, 0, a + PI / 2), bisel=.010)
        torno(D, [(r * .93, z), (r * .93, z + h)], lados=48)
        if k < 3:
            bm = bmesh.new(); q = [bm.verts.new((x * r, 0, y * h)) for x, y in ((-.17, .28), (.17, .28), (.17, .60), (.13, .74), (0, .86), (-.13, .74), (-.17, .60))]; bm.faces.new(q); taller._obj(bm, fuego, (0, -r * .99, z))
            for x in (-.055, .055): tubo(D, [(x * r, -r * 1.0, z + h * .30), (x * r, -r * 1.0, z + h * .80)], .006, lados=6, suave=1)
            tubo(D, [(-.16 * r, -r * 1.0, z + h * .55), (.16 * r, -r * 1.0, z + h * .55)], .006, lados=6, suave=1)
            tubo(O, [(-r * .17, -r - .05, z + h * .30), (-r * .17, -r - .05, z + h * .62), (0, -r - .06, z + h * .86), (r * .17, -r - .05, z + h * .62), (r * .17, -r - .05, z + h * .30)], .014, lados=10)
        z += h
        torno(P, [(r * .9, z - .02), (r * 1.17, z + .02), (r * 1.20, z + .06), (r * .8, z + .065)], lados=64)
        anillo(O, r * 1.19, .016, (0, 0, z + .025), seg=72)
        m = max(9, int(r * 30))
        for i in range(m):
            a = 2 * PI * i / m + .1; caja(P, (.055, .07, .085), (r * 1.10 * math.cos(a), r * 1.10 * math.sin(a), z + .10), (0, 0, a + PI / 2), bisel=.010)
        z += .06
    for i in range(7):
        a = 2 * PI * i / 7 + .2; tubo(O, [(.17 * math.cos(a), .17 * math.sin(a), z), (.21 * math.cos(a), .21 * math.sin(a), z + .16), (.10 * math.cos(a), .10 * math.sin(a), z + .34)], [.022, .017, .004], lados=8)
    cristal(G, .105, .46, (0, 0, z + .02))
    for s in (-1, 1):
        tubo(D, [(s * .60, -.30, -.80), (s * .60, -.30, .06)], .012); o = tela(cuero((.42, .03, .03)), .24, .50, (s * .60 + s * .13, -.30, .03), ondas=2, vuelo=.05)
        esfera(O, (.05,) * 3, (s * .60, -.30, .08), sub=3)
    torno(P, [(.66, -.92), (.70, -.86), (.62, -.79), (.01, -.79)], lados=48)


def liga():
    """La Copa del Nexo."""
    O, D, G = oro(), oscuro(), gema()
    torno(D, [(.40, -.95), (.42, -.90), (.40, -.70), (.36, -.66), (.01, -.66)], lados=8); anillo(O, .405, .020, (0, 0, -.90), seg=64); anillo(O, .37, .022, (0, 0, -.68), seg=64)
    torno(O, [(.30, -.66), (.31, -.62), (.20, -.55), (.09, -.46), (.065, -.36), (.075, -.30), (.13, -.26), (.13, -.21), (.07, -.17), (.09, -.10), (.24, -.02), (.40, .14), (.49, .36), (.52, .62), (.56, .70), (.53, .72), (.48, .62), (.45, .36), (.35, .16), (.10, .02), (.01, .01)], lados=112, tapa=False)
    torno(O, [(.33, .055), (.415, .15), (.425, .17), (.335, .08)], lados=112, ondas=18, hondo=.03, tapa=False)
    for z, r, g in ((.40, .508, .017), (.60, .528, .017), (-.235, .135, .026)): anillo(O, r, g, (0, 0, z), seg=96, lados=12)
    for i in range(18):
        a = 2 * PI * i / 18; o = tubo(O, [(.41 * math.cos(a), .41 * math.sin(a), .14), (.505 * math.cos(a + .10), .505 * math.sin(a + .10), .27), (.512 * math.cos(a), .512 * math.sin(a), .385)], [.006, .020, .005], lados=8)
    gemas(gema((1., .14, .05), 1.3), O, .515, 12, .50, .075)
    for s in (-1, 1):
        tubo(O, [(s * .52, 0, .56), (s * .70, 0, .68), (s * .86, 0, .56), (s * .84, 0, .32), (s * .66, 0, .14), (s * .46, 0, .10), (s * .38, 0, .10)], [.022, .034, .042, .042, .036, .028, .018], lados=16)
        tubo(O, [(s * .70, 0, .67), (s * .74, 0, .80), (s * .86, 0, .84), (s * .90, 0, .76), (s * .84, 0, .73)], [.026, .024, .020, .014, .008], lados=12)
        esfera(gema((1., .14, .05), 1.6), (.06,) * 3, (s * .87, -.035, .44), sub=2)
    cristal(G, .20, .74, (0, 0, .44)); cristal(G, .11, .40, (.20, .02, .46), (0, .42, 0)); cristal(G, .10, .36, (-.20, .0, .46), (0, -.45, 0)); cristal(G, .08, .28, (.05, -.22, .48), (.45, .1, 0))
    def laurel():
        for s in (-1, 1):
            tubo(O, [(s * .02, -.42, -.80), (s * .18, -.42, -.84), (s * .33, -.32, -.80)], .010)
    laurel()
    esfera(G, (.13, .05, .15), (0, -.385, -.79), sub=2)


def aprender():
    """Un grimorio abierto del que sale el cristal."""
    O, C, P, G = oro(), cuero((.012, .022, .11)), papel(), gema((1., .42, .03), 3.2)
    for s in (-1, 1):
        def f():
            caja(C, (.86, 1.10, .045), (s * .45, 0, 0), bisel=.018)
            for y in (-1, 1):
                caja(O, (.17, .17, .060), (s * .82, y * .49, 0), bisel=.02); caja(O, (.62, .022, .054), (s * .44, y * .535, 0), bisel=.006)
            caja(O, (.022, .84, .054), (s * .875, 0, 0), bisel=.006)
            for h in range(13):
                bm = bmesh.new(); nx = 22; V = []; e = h / 12
                for i in range(nx + 1):
                    u = i / nx; x = u * (.80 - .02 * e); z = .035 + .012 * h * (1 - .45 * u) + (.16 + .06 * e) * math.sin(min(1, u * 1.9) * PI) * (1 - u) * .85
                    V.append([bm.verts.new((s * x, y, z + .004 * math.sin(y * 9 + h))) for y in [-.51 + 1.02 * j / 10 for j in range(11)]])
                for a, b in zip(V, V[1:]):
                    for j in range(10): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
                taller._obj(bm, P)
            tinta = pbr('tinta', (.16, .07, .03), .8, 0.)
            for l in range(9):
                y = .36 - l * .085
                if s > 0 and 2 < l < 7: continue
                tubo(tinta, [(s * (.16 + .58 * k / 9), y, .200 + .20 * math.sin(min(1, (.20 + .74 * k / 9) * 1.9) * PI) * (1 - (.20 + .74 * k / 9)) * .95 - .05 * (.2 + .74 * k / 9)) for k in range(10 if l % 3 else 7)], .0055, lados=5, suave=2)
            if s > 0:
                for r in (.17, .125): anillo(O, r, .007, (.46, 0, .245), (0, .20, 0), seg=48, lados=6)
                for i in range(6):
                    a = PI * i / 3; tubo(O, [(.46 + .12 * math.cos(a), .12 * math.sin(a), .245), (.46 + .12 * math.cos(a + 2.094), .12 * math.sin(a + 2.094), .245)], .005, lados=5, suave=2)
        coloca(nuevos(f), (0, 0, -.52), (0, -s * .16, 0))
    tubo(C, [(0, -.55, -.54), (0, .55, -.54)], .055, lados=16)
    tubo(cuero((.45, .03, .03)), [(.03, .45, -.30), (.05, 0, -.28), (.06, -.50, -.33), (.08, -.68, -.52), (.05, -.76, -.70)], .022, plano=.25)
    cristal(G, .16, .62, (0, .05, .06))
    for k, (r, i) in enumerate(((.42, .35), (.52, -.30))):
        anillo(O, r, .012, (0, .05, .36), (i, .22 * (1 - 2 * k), 0), seg=96, lados=10)
        for j in range(8):
            a = 2 * PI * j / 8; p = Euler((i, .22 * (1 - 2 * k), 0)).to_matrix() @ Vector((r * math.cos(a), r * math.sin(a), 0)); esfera(G if j % 2 else O, (.045,) * 3, p + Vector((0, .05, .36)), sub=2)


def atlas():
    """Esfera armilar con el mundo del Nexo dentro."""
    O, D, G = oro(), oscuro(), gema()
    mar = pbr('mar', (.006, .05, .16), .12, .2, .1); tierra = pbr('tierra', (.10, .16, .04), .8, 0., 1.4, borde=(.50, .38, .18), grano=12)
    esfera(mar, (.80,) * 3, (0, 0, .18), sub=5)
    t = esfera(tierra, (.80,) * 3, (0, 0, .18), sub=6)
    for v in t.data.vertices:
        n = v.co.normalized(); h = noise.fractal(n * 1.7 + Vector((3.1, 7.2, 1.4)), 1, 2, 6)
        v.co = n * (.40 + max(-.03, h * .085 - .010) + max(0, h - .35) * .10)
    for r, g, rot in ((.60, .030, (PI / 2, 0, .0)), (.56, .020, (.42, .1, 0)), (.53, .017, (-.55, .45, 0)), (.565, .016, (PI / 2, 0, 1.15))):
        o = anillo(O, r, g, (0, 0, .18), rot, seg=120, lados=12)
        if r == .60:
            for i in range(48):
                a = 2 * PI * i / 48; k = .05 if i % 4 == 0 else .026
                tubo(O, [((r - .02) * math.cos(a), -.02, .18 + (r - .02) * math.sin(a)), ((r - .02 - k) * math.cos(a), -.02, .18 + (r - .02 - k) * math.sin(a))], .005, lados=5, suave=1)
    anillo(O, .72, .045, (0, 0, .10), (.0, 0, 0), (1, 1, .55), seg=128, lados=14)
    gemas(gema((1., .14, .05), 1.3), O, .745, 16, .10, .060)
    tubo(O, [(0, 0, -.62), (0, 0, .98)], .014); torno(O, [(.01, .95), (.045, .90), (.055, .85), (.02, .80)], lados=24); cristal(G, .06, .22, (0, 0, .93))
    for i in range(4):
        a = PI / 2 * i + PI / 4
        tubo(O, [(.71 * math.cos(a), .71 * math.sin(a), .09), (.66 * math.cos(a), .66 * math.sin(a), -.24), (.30 * math.cos(a), .30 * math.sin(a), -.52), (.12 * math.cos(a), .12 * math.sin(a), -.60)], [.022, .034, .036, .028], lados=14)
    torno(O, [(.44, -.95), (.46, -.90), (.40, -.84), (.24, -.80), (.10, -.70), (.08, -.62), (.13, -.57), (.10, -.52), (.01, -.50)], lados=80); torno(D, [(.50, -1.0), (.52, -.96), (.48, -.93), (.01, -.93)], lados=8)


def coleccion():
    """Cofre entreabierto con cartas y luz dentro."""
    O, W, G = oro(), pbr('roble', (.085, .030, .012), .45, 0., 1.6, borde=(.36, .17, .07), grano=14), gema()
    luz_ = gema((1., .66, .20), 5.)
    for i in range(5): caja(W, (1.36, .82, .118), (0, 0, -.80 + i * .122), bisel=.012)
    caja(luz_, (1.20, .66, .02), (0, 0, -.235))
    for x in (-.62, 0, .62): caja(O, (.10, .86, .66), (x, 0, -.555), bisel=.016)
    caja(O, (1.42, .87, .055), (0, 0, -.235), bisel=.014); caja(O, (1.42, .87, .055), (0, 0, -.865), bisel=.014)
    for x in (-.62, .62):
        for z in (-.78, -.66, -.54, -.42, -.32): remaches(O, [(x, -.44, z)], .018, (PI / 2, 0, 0))
    def tapa():
        for i in range(11):
            a = PI * (i + .5) / 11; caja(W, (1.36, .125, .06), (0, .42 * math.cos(a) , .42 * math.sin(a) * .80), (a * 1.0 + PI / 2, 0, 0), bisel=.010)
        for x in (-.62, 0, .62):
            tubo(O, [(x, .445 * math.cos(PI * k / 10), .445 * math.sin(PI * k / 10) * .80) for k in range(11)], .038, lados=8, plano=1.3)
        caja(O, (1.42, .06, .055), (0, -.43, 0), bisel=.014); caja(O, (1.42, .06, .055), (0, .43, 0), bisel=.014)
    coloca(nuevos(tapa), (0, .16, .06), (-.95, 0, 0))
    caja(O, (.22, .06, .26), (0, -.44, -.37), bisel=.03); g = esfera(G, (.13, .08, .15), (0, -.475, -.36), sub=2)
    for p in g.data.polygons: p.use_smooth = False
    for i, (x, a, c) in enumerate(((-.36, -.34, (.30, .015, .01)), (-.13, -.12, (.01, .06, .32)), (.12, .10, (.015, .17, .03)), (.36, .33, (.15, .02, .28)))):
        def f():
            caja(oscuro(), (.40, .022, .60), (0, 0, .30), bisel=.018); caja(O, (.37, .030, .57), (0, 0, .30), bisel=.016); caja(pbr('c' + str(i), c, .3, .3, .3, borde=tuple(min(1, x * 1.6) for x in c), emi=c, fuerza=.12), (.33, .038, .53), (0, 0, .30), bisel=.012)
            anillo(O, .10, .010, (0, -.024, .30), (PI / 2, 0, 0), seg=40); cristal(gema(tuple(min(1, x * 3.2) for x in c), 2.4), .045, .17, (0, -.028, .215))
        coloca(nuevos(f), (x, -.10 + .05 * i, -.14 - abs(x) * .18), (.14, a, 0))


def pua(mat, a, r0, r1, w, g, y=0., cola=.05):
    """Rayo de sección en rombo que sale del centro con ángulo `a`."""
    k = Vector((math.cos(a), 0, math.sin(a))); q = Vector((-math.sin(a), 0, math.cos(a))); f = Vector((0, 1, 0))
    c = Vector((0, y, 0)); bm = bmesh.new()
    izq, der, del_, det, pico, fin = (bm.verts.new(c + v) for v in (k * r0 - q * w, k * r0 + q * w, k * r0 - f * g, k * r0 + f * g, k * r1, k * (r0 - cola)))
    for cara in ((izq, del_, pico), (del_, der, pico), (der, det, pico), (det, izq, pico), (del_, izq, fin), (der, del_, fin), (det, der, fin), (izq, det, fin)): bm.faces.new(cara)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = taller._obj(bm, mat)
    for p in o.data.polygons: p.use_smooth = False
    return o


def alba():
    """Sigilo de los Campeones del Alba: el sol que asoma, con la estrella de los pueblos dentro."""
    # Los rayos son planos: en metal puro reflejaban el cielo azul del estudio y salían grises.
    O, C = oro(), pbr('oroclaro', (1., .60, .16), .30, .35, .10, borde=(1, .92, .62), sucio=(.55, .22, .03), emi=(1., .48, .10), fuerza=.16)
    N, L = pbr('noche', (.010, .035, .16), .22, .35, .25, borde=(.10, .26, .80), sucio=(.004, .010, .05)), gema((1., .52, .10), 7.)
    F = (PI / 2, 0, 0)
    torno(N, [(.01, .02), (.30, .02), (.40, .0), (.42, -.04), (.2, -.05), (.01, -.05)], rot=F, lados=96)
    anillo(O, .455, .062, rot=F, seg=96, lados=16); anillo(C, .355, .017, (0, -.035, 0), F, seg=96)
    anillo(L, .525, .026, (0, .015, 0), F, seg=96)
    for i in range(16):
        a = PI / 2 + 2 * PI * i / 16
        pua(C, a, .565, (1., .74, .86, .74)[i % 4], (.085, .050, .068, .050)[i % 4], (.070, .040, .055, .040)[i % 4])
        esfera(L if i % 4 == 0 else C, (.028,) * 3, (.455 * math.cos(a), -.062, .455 * math.sin(a)), sub=2)
        if i % 2: esfera(C, (.011,) * 3, (.285 * math.cos(a), -.024, .285 * math.sin(a)), sub=2)
    for i in range(8):
        a = PI / 2 + 2 * PI * i / 8
        pua(C, a, .095, (.335, .20, .27, .20)[i % 4], (.066, .040, .056, .040)[i % 4], (.085, .050, .072, .050)[i % 4], -.05, .095)
    anillo(O, .112, .020, (0, -.135, 0), F, seg=40)
    g = esfera(L, (.098, .07, .098), (0, -.13, 0), sub=2)
    for p in g.data.polygons: p.use_smooth = False


def grillete():
    """Sigilo de los Proscritos: un grillete abierto de un tirón, con la rotura todavía al rojo."""
    H = pbr('hierro', (.20, .205, .225), .34, 1., 1.0, borde=(.80, .82, .90), sucio=(.15, .045, .014), grano=17)
    Q = pbr('oxido', (.34, .13, .045), .50, .8, 1.2, borde=(.85, .46, .20), sucio=(.07, .02, .006), grano=26)
    B = gema((1., .13, .02), 8.); F = (PI / 2, 0, 0); arco = 2 * PI * .80
    def brasa(R1, r, esc, largo):
        # El alma del hierro, aún al rojo, sobresale un poco por los dos cortes.
        for a in (0., largo):
            o = anillo(B, R1, r, (0, 0, 0), (0, 0, 0), esc, seg=6, lados=10, arco=.11); o.rotation_euler = (0, 0, a - .055)
            for j in range(5):
                k = a + (.05 if a else -.05); s = 1 if a else -1
                cristal(B, r * .42, r * 2.1, (R1 * math.cos(k) + (j % 2 - .5) * r * .5, R1 * math.sin(k), (j - 2) * r * esc[2] * .38), (-PI / 2 * s, 0, k), lados=5)
    def aro():
        anillo(H, .46, .056, esc=(1, 1, 3.1), seg=84, lados=20, arco=arco)
        for z in (-.150, .150): anillo(H, .475, .036, (0, 0, z), seg=84, lados=12, arco=arco)
        anillo(Q, .497, .026, esc=(1, 1, 2.2), seg=84, lados=12, arco=arco)
        for i in range(8):
            a = arco * (i + .5) / 8; esfera(H, (.032,) * 3, (.525 * math.cos(a), .525 * math.sin(a), 0), sub=3)
        brasa(.46, .046, (1, 1, 3.), arco)
    coloca(nuevos(aro), (-.16, 0, .24), (PI / 2 - .30, 0, -.42)); aro_ = -PI * .30
    def eslabon(p, giro, canto, roto=False):
        def f():
            largo = 2 * PI * (.70 if roto else 1)
            anillo(H, .125, .040, esc=(1, 1.42, 1), seg=48, lados=14, arco=largo)
            if roto:
                for a in (0., largo):
                    for j in range(4): cristal(B, .024, .085, (.125 * math.cos(a) + (j % 2 - .5) * .03, .178 * math.sin(a), (j - 1.5) * .018), (PI / 2 * (-1 if a else 1), 0, a), lados=5)
        def g(): coloca(nuevos(f), (0, 0, 0), (PI / 2, 0, canto))
        coloca(nuevos(g), p, (0, giro, 0))
    eslabon((.20, -.02, -.33), -.62, .35); eslabon((.36, -.02, -.50), -.86, 1.35); eslabon((.555, -.02, -.625), -1.12, .30); eslabon((.77, -.02, -.70), -1.30, 1.30); eslabon((.985, -.04, -.745), -1.45, .25, True)
    eslabon((-.42, -.02, -.32), .55, -.35); eslabon((-.55, -.02, -.52), .42, -1.30); eslabon((-.65, -.04, -.74), .30, -.25, True)


def foto(nombre):
    S = bpy.context.scene
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    # Cielo de estudio: el metal necesita algo que reflejar.
    g = N.new('ShaderNodeTexGradient'); g.gradient_type = 'EASING'; mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, PI / 2, 0); mp.inputs['Location'].default_value = (.5, 0, 0); mp.inputs['Scale'].default_value = (.5, .5, .5)
    L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], g.inputs[0])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = (.03, .035, .06, 1); e[1].color = (.55, .66, .90, 1); k = r.color_ramp.elements.new(.52); k.color = (.16, .13, .15, 1)
    L.new(g.outputs[0], r.inputs[0]); L.new(r.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = .42
    def area(loc, tam, e, c, mira=(0, 0, .05)):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.color = c; l.size = tam; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(mira) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    area((-2.6, -3.0, 3.2), 1.6, 185, (1, .84, .62)); area((3.0, -1.2, 1.2), 1.2, 80, (.42, .62, 1)); area((1.2, 3.0, 2.2), 2.0, 330, (1, .66, .32)); area((-2.8, 2.2, .4), 1.4, 190, (.30, .52, 1)); area((0, -3.4, -1.0), 2.4, 14, (1, .7, .45))
    c = bpy.data.cameras.new('c'); c.lens = 80; o = bpy.data.objects.new('c', c); S.collection.objects.link(o)
    o.location = {'aprender': (0.5, -4.6, 3.1), 'coleccion': (-1.7, -5.2, 1.9), 'torre': (0, -6.4, 1.2), 'escaramuza': (0, -6.6, .2), 'alba': (0, -6.6, .3), 'grillete': (0, -6.6, .5)}.get(nombre, (0, -6.3, 1.5)); o.rotation_euler = (Vector((0, 0, .06)) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    # Encuadre: que toda la pieza quepa con un margen fijo.
    bpy.context.view_layer.update(); inv = o.matrix_world.inverted(); mx = 0
    lim = [9, -9, 9, -9]
    for ob in S.objects:
        if ob.type != 'MESH': continue
        for v in ob.bound_box:
            p = inv @ (ob.matrix_world @ Vector(v)); x, y = p.x / -p.z, p.y / -p.z; lim = [min(lim[0], x), max(lim[1], x), min(lim[2], y), max(lim[3], y)]
    an = max(lim[1] - lim[0], lim[3] - lim[2]) * 1.04; c.sensor_width = 36; c.lens = 36 / an; c.shift_x = (lim[0] + lim[1]) / 2 / an; c.shift_y = (lim[2] + lim[3]) / 2 / an
    S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = LADO; S.cycles.samples = MUESTRAS
    S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = .1
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = os.path.join(os.path.abspath(salida), nombre + '.png'); bpy.ops.render.render(write_still=True)


for n in (['escaramuza', 'torre', 'liga', 'aprender', 'atlas', 'coleccion'] if que == 'todos' else que.split(',')):
    limpia(); taller.R.seed(7); taller.SAL.clear(); globals()[n](); foto(n); print('HECHO', n, flush=True)
