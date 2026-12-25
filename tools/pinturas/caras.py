"""Cara de cada comandante a 256 px, para selectores y listas.

Parte de la lámina completa (el cuadrado de la carta corta varias cabezas).
Cada entrada es: centro x, centro y y ancho del recorte, en fracciones.
Uso, desde la raíz: python tools/pinturas/caras.py
"""
import os

from PIL import Image

CARAS = {
    'borran-yunque-vivo': (.50, .19, .48), 'sialu-lengua-de-hielo': (.52, .30, .6), 'marnak-raiz-profunda': (.5, .33, .6),
    'veyra-espada-consagrada': (.56, .29, .52), 'oren-el-tercer-luto': (.5, .31, .55), 'zeph-sin-orilla': (.5, .30, .5),
    'khaeris-la-balanza': (.46, .24, .72), 'hildr-la-que-elige': (.60, .22, .56), 'indrayani-la-rueda': (.52, .19, .62),
    'xiwangmu-la-reina-madre': (.5, .21, .58), 'nemesis-la-que-mide': (.48, .19, .56), 'itzpapalotl-mariposa-obsidiana': (.47, .24, .72),
    'vaelith-la-guardabestias': (.40, .17, .54), 'kessra-paciente-cero': (.5, .20, .58), 'nerith-voz-de-la-resaca': (.5, .22, .62),
    'torvald-maestro-del-yunque': (.42, .21, .56), 'bromuro-el-afortunado': (.42, .33, .66), 'farnesio-duque-de-parma': (.36, .17, .5),
    'vainamoinen-el-cantor-eterno': (.36, .23, .54), 'turia-la-madre-de-la-manada': (.74, .14, .52),
    'ysolde-la-que-reune-pueblos': (.30, .20, .6), 'el-hombre-de-las-mil-marcas': (.74, .16, .52),
    'kaela-corazon-caldera': (.59, .29, .42), 'oriel-custodio-septima-runa': (.55, .19, .40), 'verdania-guardiana-raices': (.47, .30, .39),
    'asterin-protector-luz': (.50, .33, .36), 'malachar-reidor-sombra': (.46, .24, .38), 'nyxaris-heraldo-vacio': (.55, .23, .42),
    'ghorak-el-que-cuenta-cascos': (.42, .17, .6), 'marek-el-sin-puerto': (.58, .17, .6), 'lumino-voz-de-la-red': (.40, .25, .7),
    'ghorza-memoria-de-la-pila': (.5, .31, .40),
    'maera-la-del-farol': (.55, .13, .42), 'saira-flecha-del-ocaso': (.56, .13, .40),
    'brottor-guardian-del-umbral': (.40, .20, .56), 'sairon-explorador-del-horizonte': (.5, .16, .5), 'dhorak-rey-del-umbral-de-arena': (.52, .16, .62),
    'nebet-cartografa-de-las-dunas': (.45, .28, .54), 'eldrik-herrero-de-la-escarcha': (.57, .28, .52), 'viren-barquero-de-la-rueda': (.46, .24, .5),
    'shen-luo-maestro-de-las-esclusas': (.43, .31, .5), 'melanto-alfarero-de-los-juramentos': (.42, .29, .5), 'tecuan-guardian-del-eclipse': (.36, .29, .56),
    'odran-pastor-de-grifos': (.50, .31, .46), 'morbel-sepulturero-del-pantano': (.50, .24, .7), 'brum-piloto-de-arrecifes': (.42, .31, .62),
    'yrsa-sopladora-de-vidrio': (.66, .30, .62), 'pizca-jefa-de-evacuacion': (.56, .42, .5), 'ines-de-lujan-maestra-de-puentes': (.59, .39, .5),
    'ailikki-zurcidora-de-auroras': (.36, .36, .42), 'velo-mensajera-de-las-esporas': (.64, .36, .56), 'sigrun-escucha-de-las-vetas': (.55, .29, .54),
    'ardea-trazadora-del-laberinto': (.55, .20, .6), 'kirr-vigia-del-risco': (.57, .20, .56), 'beltran-custodio-de-los-nombres': (.42, .23, .5),
    'nara-cerrajera-del-motin': (.46, .48, .5),
}
CARTAS = 'public/assets/cards'
os.makedirs('public/assets/commanders', exist_ok=True)
for nombre, (x, y, w) in CARAS.items():
    lamina = f'{CARTAS}/art-full/{nombre}.webp'
    im = Image.open(lamina if os.path.exists(lamina) else f'{CARTAS}/art/{nombre}.webp').convert('RGB')
    lado = w * im.width
    izq = min(max(0, x * im.width - lado / 2), im.width - lado)
    alto = min(max(0, y * im.height - lado / 2), im.height - lado)
    im.crop((int(izq), int(alto), int(izq + lado), int(alto + lado))).resize((256, 256), Image.LANCZOS).save(
        f'public/assets/commanders/{nombre}-cara.webp', quality=84, method=6)
