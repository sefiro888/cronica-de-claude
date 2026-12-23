"""Lo que cada facción deja en el suelo: despojos de la Horda, puerta enana y brotes de micelio.

blender -b --python tools/obstaculos/marcas.py -- <salida> <fotos> <id,id…|todas>
Luego: node tools/obstaculos/ligero.mjs <salida>   (los deja en public/assets/obstacles)

Los despojos se leen a 55 píxeles por casilla: pocas piezas, grandes y con silueta.
Cuando hay una ficha encima el juego guarda el montón, así que pueden tener alto.
"""
import sys, os, time, math, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import taller
from disenos import *
from taller import _obj

R = taller.R


def cuero(): return M('cuero', (.20, .10, .05), (.10, .05, .025), (.36, .22, .12), .82, relieve=.5, grano=34)
def rojo(): return M('escudo-r', (.34, .035, .02), (.16, .03, .02), (.46, .38, .30), .66, metal=.25, grieta=6, relieve=.4)
def acero(): return M('acero', (.46, .46, .48), (.24, .24, .26), (.92, .90, .85), .40, metal=.5, cubre=(.22, .07, .025), cuanto=.22, relieve=.25)
def ascua(): return M('ascua', (.03, .016, .012), (.05, .022, .016), None, .9, grieta=13, brasa=(1, .32, .03), luz=1., relieve=.5)


def rescoldo(n=9, r=.20, c=(0, 0)):
    """Brasas entre los restos: es lo que huele un orco a distancia."""
    a = ascua()
    for i in range(n):
        k = U(.035, .075); t = U(0, 6.28); d = r * math.sqrt(U(0, 1))
        roca(a, (k, k * U(.7, 1), k * .62), (c[0] + math.cos(t) * d, c[1] + math.sin(t) * d, .012), vox=.008, fuerza=.004)


def monedas(n=9, c=(0, 0), r=.14):
    o = oro()
    for i in range(n):
        t = U(0, 6.28); d = r * U(.2, 1)
        torno(o, [(.004, 0), (.021, 0), (.023, .003), (.021, .006), (.004, .006)], (c[0] + math.cos(t) * d, c[1] + math.sin(t) * d, .006 + U(0, .012)), (U(-.35, .35), U(-.35, .35), 0), lados=16)


def hacha(l, loc, rot):
    """Hacha de la Horda: mango vendado y hoja de media luna mellada."""
    f, w, c = acero(), madera((.17, .095, .05), (.085, .045, .024), 'z'), cuero()
    def pieza():
        tubo(w, [(0, 0, 0), (.006, 0, l * .5), (0, 0, l)], l * .030, lados=10, ruido=.12)
        for k in range(4): anillo(c, l * .034, l * .010, (0, 0, l * (.10 + k * .045)), (0, 0, k), seg=14, lados=6)
        bm = taller.bmesh.new(); n = 15; A, B = [], []
        for i in range(n):
            t = i / (n - 1) * 2 - 1; x = l * (.30 + .06 * math.cos(t * 1.5)) * (1 - .16 * t * t) * (U(.93, 1) if i % 3 else U(.84, .93)); z = l * .84 + t * l * .27
            A.append(bm.verts.new((x, 0, z)))
            zi = l * .84 + t * l * .115 * (1 + .25 * t * t); B.append((bm.verts.new((l * .02, -l * .022, zi)), bm.verts.new((l * .02, l * .022, zi))))
        for i in range(n - 1):
            bm.faces.new((A[i], A[i + 1], B[i + 1][0], B[i][0])); bm.faces.new((A[i + 1], A[i], B[i][1], B[i + 1][1])); bm.faces.new((B[i][0], B[i + 1][0], B[i + 1][1], B[i][1]))
        bm.faces.new((A[0], B[0][0], B[0][1])); bm.faces.new((A[-1], B[-1][1], B[-1][0])); _obj(bm, f, nombre='filo')
        cristal(f, l * .035, l * .20, (-l * .02, 0, l * .84), (0, -PI / 2, 0), 4); caja(f, (l * .085, l * .075, l * .17), (0, 0, l * .84), bisel=l * .012)
    coloca(nuevos(pieza), loc, rot)


def yelmo(s, loc, rot):
    f, h, c = acero(), osea(), hierro(.45)
    def pieza():
        o = torno(f, [(.50, -.10), (.51, .10), (.47, .34), (.33, .56), (.14, .67), (.02, .70), (.02, .66), (.14, .62), (.30, .51), (.43, .31), (.47, .10), (.46, -.10)], lados=40, tapa=False)
        resta(o, caja(f, (.62, .5, .13), (0, -.42, .12), bisel=.02)); anillo(c, .505, .035, (0, 0, -.07), seg=36); caja(c, (.07, .05, .52), (0, -.50, .12), (.12, 0, 0), .015)
        remaches(c, [(math.cos(a) * .52, math.sin(a) * .52, .02) for a in (i * PI / 5 for i in range(10))], .03)
        for s_ in (-1, 1): tubo(h, [(s_ * .42, 0, .26), (s_ * .72, 0, .32), (s_ * .92, -.05, .58), (s_ * .86, -.10, .92)], [.13, .11, .07, .010], lados=14, ruido=.14)
    coloca(nuevos(pieza), loc, rot, s)


def monton(n=9, r=.25, alto=.10):
    """Tierra removida y cascotes: levanta los restos y los separa de la losa."""
    t = M('tierra', (.050, .032, .026), (.026, .018, .016), (.15, .10, .075), .95, grieta=7, brasa=(1, .30, .03), luz=.9, relieve=.7)
    roca(t, (r * 1.75, r * 1.5, alto * 1.7), (0, .03, .005), vox=.014, fuerza=.022)
    for i in range(n):
        a = 2 * PI * i / n + U(-.3, .3); k = U(.07, .13)
        roca(t, (k, k * U(.7, 1), k * .7), (math.cos(a) * r * U(1.0, 1.3), math.sin(a) * r * U(.9, 1.2) + .02, .02), vox=.012, fuerza=.008)


def rojo_pano(): return pano((.50, .040, .024))


def despojos_1():
    """El escudo partido, el hacha que lo partió y el cráneo de su dueño."""
    f, r, h = hierro(.35), rojo(), osea()
    trozo(0); monton(); rescoldo(12, .30, (.02, -.06))
    trozo(1); escudo(r, f, .27, (-.10, .02, .19), (.86, -.16, .3)); trozo(2); hacha(.62, (.17, .16, .02), (.16, .30, -.25))
    trozo(3); calavera(h, .235, (.17, -.15, .135), (.10, .12, .32), True); trozo(4); hueso(h, (-.37, -.20, .035), (-.08, -.30, .045), .027); hueso(h, (-.26, -.33, .032), (-.12, -.16, .075), .024); trozo(5); monedas(9, (.02, -.29))


def despojos_2():
    """Yelmo cornudo sobre los restos, con la espada clavada y el costillar."""
    f, h, a, g = hierro(.35), osea(), acero(), oro()
    trozo(0); monton(); rescoldo(12, .30, (0, -.06))
    trozo(1); yelmo(.30, (.09, -.02, .155), (.16, -.14, .30)); trozo(2)
    espada(a, g, .66, (-.17, .14, .60), (PI - .16, -.20, .5)); trozo(3)
    for k in (-.12, -.04, .04, .12): tubo(h, [(-.25 + k, -.32, .03), (-.29 + k, -.27, .19 - abs(k) * .5), (-.27 + k, -.15, .23 - abs(k) * .6), (-.24 + k, -.07, .14)], [.021, .020, .016, .007], lados=12, ruido=.15)
    tubo(h, [(-.41, -.325, .035), (-.26, -.335, .045), (-.08, -.32, .035)], .026, lados=12, ruido=.3)
    trozo(4); hueso(h, (.13, -.33, .032), (.36, -.22, .035), .026); lanza(madera((.17, .095, .05), (.085, .045, .024), 'z'), a, .40, (.30, .12, .02), (.10, .42, 0), .2); trozo(5); monedas(9, (.10, -.28))


def despojos_3():
    """El estandarte roto de un ejército que ya no está, sobre sus calaveras."""
    f, h, w = hierro(.35), osea(), madera((.17, .095, .05), (.085, .045, .024), 'z')
    trozo(0); monton(); rescoldo(12, .30, (0, -.06))
    trozo(1); tubo(w, [(.04, .14, .02), (.01, .13, .32), (-.05, .115, .66)], .021, lados=10, ruido=.15); tubo(w, [(-.21, .10, .565), (.14, .115, .62)], .015, lados=8, ruido=.15); cristal(f, .030, .13, (-.05, .115, .65), (-.03, -.2, 0), 4)
    tela(rojo_pano(), .31, .36, (-.03, .085, .60), (0, .16, .04), 3, .025, .8)
    trozo(2); calavera(h, .225, (.12, -.13, .13), (.08, .1, .30), True); calavera(h, .185, (-.16, -.14, .105), (.12, -.15, -.35)); trozo(3); calavera(h, .165, (-.02, -.27, .075), (.25, .3, .1))
    trozo(4); hueso(h, (-.38, -.22, .032), (-.17, -.33, .035), .025); escudo(M('escudo-m', (.12, .095, .075), (.06, .045, .035), (.4, .35, .3), .6, metal=.4), f, .125, (.29, .03, .11), (.95, .45, 0)); trozo(5); monedas(9, (.16, -.30))


def puerta_enana():
    """Marco de sillares con runas y dos hojas de bronce. El juego gira cada hoja."""
    p = M('piedra-enana', (.23, .22, .21), (.13, .125, .125), (.44, .42, .39), .85, grieta=4, relieve=.45); b, o, l, f = bronce(), oro(), luz((1, .52, .10), 1.4, 'runa-e'), hierro(.15)
    trozo(0)
    for s in (-1, 1):
        for k in range(4): bloque(p, (.155 - .008 * k, .20 - .008 * k, .145), (s * .405, 0, .072 + k * .143), (0, 0, U(-.03, .03)), 2, vox=.010, hondo=.2)
        caja(p, (.19, .245, .05), (s * .405, 0, .025), bisel=.012); caja(o, (.165, .212, .018), (s * .405, 0, .435), bisel=.004)
        for k, z in enumerate((.15, .235, .32)): caja(l, (.012, .006, .055), (s * .405, -.104, z), bisel=.002); caja(l, (.040, .006, .012), (s * .405, -.104, z + (.018 if k % 2 else -.018)), (0, .6 * (1 if k % 2 else -1), 0), .002)
    for i, x in enumerate((-.34, -.17, 0, .17, .34)): bloque(p, (.175, .215, .135 + (.045 if i == 2 else 0)), (x, 0, .635 + (.018 if i == 2 else 0)), (0, (i - 2) * .04, 0), 2, vox=.010, hondo=.2)
    engranaje(o, .062, .02, (0, -.118, .655), (PI / 2, 0, 0), 10, 5)
    for s, t in ((-1, 1), (1, 2)):
        trozo(t); caja(b, (.315, .052, .555), (s * .162, 0, .285), bisel=.008)
        for z in (.10, .285, .47): caja(f, (.312, .066, .030), (s * .162, 0, z), bisel=.005); remaches(o, [(s * x, -.036, z) for x in (.05, .13, .21, .29)], .010, (PI / 2, 0, 0))
        for z in (.19, .38): caja(o, (.20, .060, .012), (s * .162, 0, z + .045), bisel=.003); caja(o, (.20, .060, .012), (s * .162, 0, z - .045), bisel=.003); cristal(l, .018, .045, (s * .162, -.030, z - .022), (0, 0, 0), 4)
        anillo(f, .032, .007, (s * .045, -.046, .285), (PI / 2, 0, 0), seg=20, lados=8)


def brote():
    """Setas de las que salen los hilos: chicas, luminosas y torcidas."""
    mt = M('sombrero', (.44, .20, .06), (.26, .10, .03), (.86, .60, .26), .5, relieve=.3); mp = M('pie', (.62, .54, .38), (.42, .34, .22), (.86, .80, .62), .7, relieve=.3); l = luz((1, .70, .18), 1.3, 'lamina')
    for i, (x, y, r, h, a, b) in enumerate(((0, .02, .085, .20, .02, -.03), (-.11, -.05, .058, .125, -.03, -.01), (.105, -.06, .062, .10, .03, -.02), (.05, .12, .045, .13, .01, .03), (-.08, .10, .036, .075, -.02, .02))): trozo(i); seta(mt, mp, r, h, (x, y, 0), (a, b), l)
    trozo(5); [esfera(l, (.013,) * 3, (math.cos(t) * d, math.sin(t) * d, .008), sub=2) for t, d in ((U(0, 6.28), U(.10, .20)) for _ in range(9))]


MARCAS = {'despojos-1': (despojos_1, 9000, 1024), 'despojos-2': (despojos_2, 9000, 1024), 'despojos-3': (despojos_3, 9000, 1024), 'puerta-enana': (puerta_enana, 8000, 1024), 'brote-micelio': (brote, 4000, 512)}

if __name__ == '__main__':
    sal, fot, ids = sys.argv[sys.argv.index('--') + 1:][:3]
    os.makedirs(sal, exist_ok=True); os.makedirs(fot, exist_ok=True)
    for k in (list(MARCAS) if ids == 'todas' else ids.split(',')):
        t = time.time(); f, tris, tam = MARCAS[k]
        try:
            taller.limpia(); taller.SAL.clear(); taller.R.seed(sum(ord(c) * (j + 7) for j, c in enumerate(k))); taller.trozo(0)
            f(); taller.hornea(k, sal, tris, tam, fot); print('TIEMPO', k, round(time.time() - t, 1))
        except Exception:
            print('FALLO', k); traceback.print_exc()
