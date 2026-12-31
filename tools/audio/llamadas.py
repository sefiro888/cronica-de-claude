"""G40 · la llamada de cada comandante: tres, cuatro o cinco notas suyas.

Suena al presentarse y al usar su poder, así que tiene que reconocerse en dos
segundos: cada una junta un instrumento de su pueblo y un dibujo de notas que
no comparte con nadie. Los instrumentos son modelos físicos sencillos (cuerda
pulsada, tubo, campana, garganta), no osciladores pelados, y no se usa ninguna
grabación ajena.

    python tools/audio/llamadas.py <carpeta de salida> [id…]   # escribe WAV

Para pasarlas a Ogg: `blender -b -P tools/audio/a_ogg.py -- <carpeta WAV> <destino>`.
"""
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
rng = np.random.default_rng(20261224)


def seconds(t):
    return np.arange(int(SR * t)) / SR


def slow(n, hz):
    knots = max(4, int(n / SR * hz) + 2)
    return np.interp(np.linspace(0, knots - 1, n), np.arange(knots), rng.standard_normal(knots))


def band(x, low, high):
    return sosfilt(butter(2, [low, min(high, SR * .45)], btype='band', fs=SR, output='sos'), x)


def swell(n, attack, release):
    """Ataque y caída con curva de coseno: sin aristas que chasqueen."""
    env = np.ones(n)
    a, r = max(1, int(attack * SR)), max(1, int(release * SR))
    env[:a] = .5 - .5 * np.cos(np.linspace(0, np.pi, a))
    env[-r:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, r))
    return env


def blown(freq, dur, bright, attack, breath, vibrato=.004, scoop=.03, formant=(520, 1500)):
    """Tubo soplado: los armónicos altos solo aparecen cuando el aire empuja."""
    dur += .22
    t = seconds(dur)
    n = len(t)
    env = swell(n, attack, .24)
    late = np.clip((t - .28) / .35, 0, 1)
    f = freq * (1 - scoop * np.exp(-t / .035)) * (1 + vibrato * late * np.sin(2 * np.pi * 5.1 * t + 1) + .0012 * slow(n, 9))
    phase = 2 * np.pi * np.cumsum(f) / SR
    push = env * (.82 + .18 * np.exp(-t / .16))
    out = np.zeros(n)
    for k in range(1, 26):
        if freq * k > 9000:
            break
        weight = bright ** (k - 1) / k ** .35
        near = sum(np.exp(-((freq * k - c) / (c * .55)) ** 2) for c in formant)
        out += weight * (.55 + near) * push ** (1 + .34 * (k - 1)) * np.sin(k * phase + k * .7)
    air = band(rng.standard_normal(n), freq * 1.2, freq * 6) * env * (.5 + .5 * np.exp(-t / .06))
    return out / (np.abs(out).max() + 1e-9) + breath * air / (np.abs(air).max() + 1e-9)


def cuerno(f, d): return blown(f, d, .70, .06, .05, scoop=.045)
def trompeta(f, d): return blown(f, d, .80, .03, .03, scoop=.02, formant=(1100, 2300))
def trompa(f, d): return blown(f, d, .66, .11, .06, vibrato=.003, scoop=.06, formant=(320, 800))
def caracola(f, d): return blown(f, d, .42, .13, .16, vibrato=.007, scoop=.08, formant=(420, 900))
def flauta(f, d): return blown(f, d, .27, .055, .15, vibrato=.009, scoop=.015, formant=(900, 2200))
def ocarina(f, d): return blown(f, d, .13, .03, .12, vibrato=.006, scoop=.05, formant=(700, 1500))


def plucked(freq, dur, damp, position, tail):
    """Cuerda pulsada: un pellizco que da vueltas por la cuerda y se apaga."""
    n = int(SR * (dur + tail))
    period = SR / freq
    size = int(period)
    burst = rng.uniform(-1, 1, size)
    # Yema del dedo, no púa: sin redondear el pellizco la cuerda araña.
    finger = np.hanning(max(5, min(15, size // 6)))
    burst = np.convolve(burst, finger / finger.sum(), mode='same')
    comb = max(1, int(size * position))
    burst = burst - np.roll(burst, comb)
    x = np.zeros(n)
    x[:size] = burst
    # Retardo fraccionario para que afine de verdad, no al múltiplo de muestra más cercano.
    frac = period - .5 - size
    loss = .5 ** (1 / (freq * damp))
    a = np.zeros(size + 3)
    a[0] = 1
    low = (1 - max(0., frac)) if frac >= 0 else 1
    a[size] -= loss * .5 * low
    a[size + 1] -= loss * .5
    a[size + 2] -= loss * .5 * (1 - low)
    y = lfilter([1], a, x)
    y *= swell(n, .0015, tail * .7)
    y = sosfilt(butter(1, 3600, fs=SR, output='sos'), y)
    body = band(y, 150, 420) * .6 + y
    return body / (np.abs(body).max() + 1e-9)


def laud(f, d): return plucked(f, d, .34, .19, .9)
def arpa(f, d): return plucked(f, d, .62, .42, 1.3)
def kantele(f, d): return plucked(f, d, 1.05, .11, 1.9)


def struck(freq, dur, parts, attack=.002):
    t = seconds(dur)
    out = np.zeros(len(t))
    for ratio, gain, life in parts:
        for beat in (-.0009, .0011):
            out += gain * np.exp(-t / life) * np.sin(2 * np.pi * freq * ratio * (1 + beat) * t + ratio)
    out *= swell(len(t), attack, .1)
    return out / (np.abs(out).max() + 1e-9)


def campana(f, d): return struck(f, d + 2.0, [(.5, .5, 1.5), (1, 1, 1.0), (1.19, .55, .8), (1.5, .35, .6), (2, .6, .55), (2.74, .22, .3), (4.1, .1, .16)])
def cristal(f, d): return struck(f, d + 1.7, [(1, 1, .95), (2.001, .28, .5), (3.98, .1, .2)], .035)
def cuenco(f, d): return struck(f, d + 2.4, [(1, 1, 1.9), (2.71, .5, 1.1), (5.15, .2, .5), (8.2, .07, .25)], .02)
def marimba(f, d): return struck(f, d + .7, [(1, 1, .34), (3.93, .22, .09), (9.2, .05, .03)])
def yunque(f, d):
    ring = struck(f * 4, .85, [(1, 1, .2), (2.32, .5, .13), (3.89, .24, .07), (5.3, .1, .04)], .001)
    hit = band(rng.standard_normal(len(ring)), 700, 3000) * np.exp(-seconds(.85)[:len(ring)] / .012)
    return ring * .75 + .5 * hit / (np.abs(hit).max() + 1e-9)


def tambor(f, d):
    t = seconds(1.0)
    drop = f * (1 + .7 * np.exp(-t / .03))
    phase = 2 * np.pi * np.cumsum(drop) / SR
    skin = sum(g * np.exp(-t / life) * np.sin(phase * r) for r, g, life in [(1, 1, .3), (1.59, .5, .15), (2.14, .3, .1), (2.65, .16, .07)])
    slap = band(rng.standard_normal(len(t)), 180, 1800) * np.exp(-t / .022)
    out = (skin + .5 * slap / (np.abs(slap).max() + 1e-9)) * swell(len(t), .001, .1)
    return out / (np.abs(out).max() + 1e-9)


def coro(freq, dur, vowel=((560, 90, 1), (980, 110, .6), (2500, 180, .16))):
    dur += .35
    t = seconds(dur)
    n = len(t)
    out = np.zeros(n)
    for voice in range(7):
        f = freq * (1 + .006 * (voice - 3) / 3 + .002 * slow(n, 5) + .004 * np.sin(2 * np.pi * (4.6 + voice * .13) * t + voice))
        phase = np.cumsum(f) / SR + voice * .37
        saw = phase % 1
        pulse = np.where(saw < .6, np.sin(np.pi * saw / .6) ** 2, 0)
        out += np.diff(pulse, prepend=0)
    voiced = np.zeros(n)
    for centre, width, gain in vowel:
        r = np.exp(-np.pi * width / SR)
        y = lfilter([1 - r], [1, -2 * r * np.cos(2 * np.pi * centre / SR), r * r], out)
        voiced += gain * y / (np.sqrt(np.mean(y ** 2)) + 1e-9)
    voiced *= swell(n, .13, .36)
    return voiced / (np.abs(voiced).max() + 1e-9)


def chelo(freq, dur):
    dur += .25
    t = seconds(dur)
    n = len(t)
    f = freq * (1 + .0055 * np.clip((t - .18) / .3, 0, 1) * np.sin(2 * np.pi * 5.4 * t) + .001 * slow(n, 12))
    phase = 2 * np.pi * np.cumsum(f) / SR
    raw = sum(np.sin(k * phase) / k ** 1.25 for k in range(1, 22) if freq * k < 6500)
    wood = raw * .5 + band(raw, 180, 330) + .7 * band(raw, 420, 800) + .35 * band(raw, 1800, 2600)
    bow = band(rng.standard_normal(n), 1200, 4200) * (.3 + .7 * np.exp(-t / .05))
    out = (wood / (np.abs(wood).max() + 1e-9) + .035 * bow / (np.abs(bow).max() + 1e-9)) * swell(n, .075, .26)
    return out / (np.abs(out).max() + 1e-9)


def hall(x, wet, length):
    n = int(SR * length)
    tail = rng.standard_normal(n) * np.exp(-np.linspace(0, 6.9, n))
    tail[:int(.012 * SR)] = 0
    tail = sosfilt(butter(2, [160, 4200], btype='band', fs=SR, output='sos'), tail)
    full = np.concatenate([x, np.zeros(n)])
    echo = fftconvolve(full, tail)[:len(full)]
    return full / (np.abs(full).max() + 1e-9) + wet * echo / (np.abs(echo).max() + 1e-9)


# id: (nota base MIDI, segundos por tiempo, capas). Cada capa: instrumento, volumen,
# octavas y notas «semitono:tiempos»; «-» calla. El dibujo es lo que se recuerda.
LLAMADAS = {
    'genios-la-guardiana-de-la-lampara': (60, .30, [(arpa, .9, 0, '0:.7 3:.4 1:.4 8:1.8'), (campana, .3, 1, '-:1.5 8:1.8')]),
    'genios-el-visir-del-trato': (55, .28, [(cuenco, .85, 0, '0:.4 6:.4 1:.8 9:1.8'), (arpa, .4, -1, '-:.8 1:.8 9:1.8')]),
    'licantropos-la-vieja-alfa': (43, .35, [(coro, .85, 0, '0:.7 -4:.35 2:.6 -7:1.5'), (tambor, .45, -1, '0:.7 -:.35 2:.6 -7:1.5')]),
    'licantropos-el-cazador-mordido': (50, .27, [(chelo, .9, 0, '0:.35 5:.35 -3:.6 2:1.7'), (flauta, .3, 1, '-:.7 -3:.6 2:1.7')]),
    'kaela-corazon-caldera': (50, .27, [(cuerno, 1, 0, '0:1 1:.5 7:1.5 12:3'), (tambor, .8, -1, '0:1 -:.5 0:1.5 0:3')]),
    'borran-yunque-vivo': (43, .30, [(yunque, .55, 1, '0:.75 0:.75 -:1 0:3'), (trompa, 1, 0, '-:1.5 1:1 -5:3')]),
    'oriel-custodio-septima-runa': (64, .30, [(cristal, 1, 0, '0:1 4:1 6:1 11:3'), (coro, .28, -1, '0:3 4:3')]),
    'sialu-lengua-de-hielo': (66, .26, [(cristal, .9, 1, '0:.5 -1:.5 -6:1 -5:3'), (flauta, .5, 0, '-:2 7:3')]),
    'verdania-guardiana-raices': (67, .29, [(flauta, 1, 0, '0:1 7:1 9:.5 4:3'), (arpa, .5, -1, '0:2 7:.5 4:3')]),
    'marnak-raiz-profunda': (41, .34, [(chelo, 1, 0, '0:1.5 -5:1 2:1 0:3'), (tambor, .6, -1, '0:1.5 -:1 0:1 0:3')]),
    'asterin-protector-luz': (60, .28, [(trompeta, .9, 0, '0:1 4:.5 7:.5 12:3'), (campana, .45, 0, '-:2 0:3')]),
    'veyra-espada-consagrada': (62, .19, [(trompeta, 1, 0, '7:.5 12:.5 11:.5 12:4'), (yunque, .22, 1, '-:1.5 0:3')]),
    'malachar-reidor-sombra': (57, .17, [(chelo, .9, 0, '7:.5 6:.5 3:.5 7:.5 6:.5 0:4'), (coro, .35, -1, '-:3 0:4')]),
    'oren-el-tercer-luto': (45, .55, [(campana, .8, 1, '0:1 -1:1 -4:2.5'), (coro, .4, 0, '0:1 -1:1 -4:2')]),
    'nyxaris-heraldo-vacio': (52, .34, [(coro, 1, 0, '0:1 6:1 4:1 10:2.5'), (cuenco, .4, -1, '0:4')]),
    'zeph-sin-orilla': (69, .42, [(cristal, .8, 0, '12:1 6:1 2:3'), (flauta, .45, 0, '12:1 6:1 2:2.5')]),
    'khaeris-la-balanza': (57, .24, [(laud, 1, 0, '0:.5 1:.5 4:1 1:1 0:3'), (tambor, .55, -2, '0:1 -:1 0:1 0:2')]),
    'hildr-la-que-elige': (53, .34, [(cuerno, .9, 0, '0:1 7:1 12:1 10:2.5'), (coro, .4, 0, '-:2 0:2.5')]),
    'indrayani-la-rueda': (56, .28, [(cuenco, .8, 0, '0:4'), (laud, .8, 0, '0:.5 5:.5 10:.5 5:.5 0:3')]),
    'xiwangmu-la-reina-madre': (69, .30, [(flauta, .85, 0, '12:1 9:.5 7:.5 2:3'), (arpa, .5, -1, '0:2 2:3')]),
    'nemesis-la-que-mide': (59, .30, [(arpa, 1, 0, '0:1 3:1 7:1 0:3'), (campana, .3, 0, '-:3 0:3')]),
    'itzpapalotl-mariposa-obsidiana': (55, .24, [(ocarina, .9, 1, '0:.5 0:.5 7:1 6:3'), (tambor, .85, -2, '0:.5 0:.5 0:1 0:.5 0:3')]),
    'vaelith-la-guardabestias': (55, .22, [(cuerno, 1, 0, '0:.5 7:1 7:.5 12:3.5')]),
    'kessra-paciente-cero': (50, .33, [(chelo, .9, 0, '0:1 1:1 6:1 2:2.5'), (campana, .28, 1, '-:3 3:2')]),
    'nerith-voz-de-la-resaca': (53, .36, [(caracola, 1, 0, '0:1.5 5:.5 3:1 -2:2.5'), (coro, .3, 0, '-:2 5:2.5')]),
    'torvald-maestro-del-yunque': (48, .26, [(yunque, .5, 1, '0:1 0:1 0:.5 0:3'), (trompa, 1, 0, '0:1 0:1 7:.5 5:3')]),
    'bromuro-el-afortunado': (67, .15, [(ocarina, 1, 0, '0:.7 12:.7 3:.7 9:.7 6:.7 13:3'), (yunque, .22, 0, '-:3.5 0:3')]),
    'farnesio-duque-de-parma': (57, .21, [(trompeta, 1, 0, '0:.5 0:.5 7:1 8:.5 7:3.5'), (tambor, .6, -1, '0:.5 0:.5 0:1 0:.5 0:3')]),
    'vainamoinen-el-cantor-eterno': (57, .24, [(kantele, 1, 0, '0:.5 3:.5 7:.5 10:.5 12:1 7:3.5')]),
    'ghorak-el-que-cuenta-cascos': (45, .25, [(tambor, 1, -1, '0:.5 0:.5 0:1 0:.5 0:3'), (cuerno, .8, 0, '0:1 -:1 -5:.5 0:3')]),
    'ghorza-memoria-de-la-pila': (41, .38, [(coro, 1, 0, '0:1 3:1 0:1 -2:2'), (tambor, .7, -1, '0:2 0:1 0:2')]),
    'marek-el-sin-puerto': (55, .24, [(chelo, 1, 0, '0:.5 3:.5 5:1 9:.5 7:3'), (tambor, .35, -2, '0:1 -:1 0:1')]),
    'maera-la-del-farol': (65, .34, [(campana, .6, 0, '7:2 7:3'), (flauta, .8, 0, '-:.5 7:.5 3:.5 5:.5 0:2.5')]),
    'lumino-voz-de-la-red': (64, .20, [(marimba, 1, 0, '0:1 4:.5 8:.5 12:1 8:.5 14:3'), (cristal, .35, 0, '-:3 2:3')]),
    'brottor-guardian-del-umbral': (41, .36, [(trompa, 1, 0, '0:1 7:1 5:.5 0:2.5'), (yunque, .35, 1, '-:2.5 0:2')]),
    'sairon-explorador-del-horizonte': (55, .23, [(cuerno, .95, 0, '0:.5 2:.5 7:1 9:3.5'), (tambor, .5, -2, '0:.33 0:.33 0:.67 0:.33 0:.33 0:3')]),
    'saira-flecha-del-ocaso': (64, .24, [(flauta, .9, 0, '9:1.5 7:.5 2:.5 0:3'), (arpa, .6, -1, '0:.5 7:1 2:1 0:3')]),
    'dhorak-rey-del-umbral-de-arena': (38, .38, [(trompa, 1, 0, '0:1 8:1 7:.5 0:2.5'), (tambor, .8, 0, '0:2 0:.5 0:2.5')]),
    'turia-la-madre-de-la-manada': (33, .55, [(trompa, 1, 0, '0:1 7:1 0:2.2'), (tambor, .9, 0, '0:1 0:1 0:2')]),
    'ysolde-la-que-reune-pueblos': (60, .24, [(trompeta, .7, 0, '0:.5 4:.5 7:.5 9:.5 12:3.5'), (coro, .5, 0, '-:2 0:3.5'), (campana, .3, 0, '-:2 0:3')]),
    'el-hombre-de-las-mil-marcas': (46, .34, [(chelo, 1, 0, '0:1 -1:1 3:.5 -4:2.5'), (yunque, .3, 0, '-:.5 0:.5 0:1 -:.5 0:2')]),
    # Segundos comandantes (25 de diciembre de 2026).
    'nebet-cartografa-de-las-dunas': (62, .26, [(laud, 1, 0, '7:.5 8:.5 4:1 5:.5 0:3'), (flauta, .35, 0, '-:3 7:2.5')]),
    'eldrik-herrero-de-la-escarcha': (46, .32, [(yunque, .5, 1, '0:.5 -:.5 0:.5 -:.5 0:2'), (cuerno, 1, 0, '-:1 0:1 3:1 -2:2.5')]),
    'viren-barquero-de-la-rueda': (52, .36, [(chelo, .95, 0, '0:1 2:.5 5:1.5 4:2'), (cuenco, .5, 0, '-:3 5:3')]),
    'shen-luo-maestro-de-las-esclusas': (74, .17, [(arpa, 1, 0, '12:.5 9:.5 7:.5 4:.5 2:.5 0:.5 -3:3.5'), (flauta, .55, -1, '-:3 4:3.5')]),
    'melanto-alfarero-de-los-juramentos': (55, .30, [(arpa, 1, 0, '0:.5 0:.5 5:1 4:1 5:2.5'), (trompa, .4, -1, '-:3 5:2.5')]),
    'tecuan-guardian-del-eclipse': (60, .30, [(tambor, .8, -2, '0:1 0:1 -:.5 0:.5 0:2'), (ocarina, .9, 1, '-:1 3:1 2:1 -2:2.5')]),
    'odran-pastor-de-grifos': (76, .20, [(flauta, 1, 0, '0:.4 7:1.6 -:.5 0:.4 7:.6 12:2.5'), (cuerno, .45, -2, '-:3 0:3')]),
    'morbel-sepulturero-del-pantano': (40, .46, [(coro, 1, 0, '0:1 -2:1 1:1 0:2'), (tambor, .5, 0, '0:1 -:1 0:1 0:2')]),
    'brum-piloto-de-arrecifes': (50, .34, [(campana, .5, 1, '0:1.5 0:1.5 0:2'), (caracola, 1, 0, '-:.75 7:1 5:.75 0:2.5')]),
    'yrsa-sopladora-de-vidrio': (69, .27, [(cristal, 1, 0, '0:1.5 7:.5 6:.5 9:3'), (yunque, .2, 0, '-:2 0:.5 0:3')]),
    'pizca-jefa-de-evacuacion': (72, .13, [(ocarina, 1, 0, '0:.6 5:.6 0:.6 5:.6 0:.6 5:.6 12:3'), (tambor, .5, -3, '0:1.2 0:1.2 0:1.2 0:3')]),
    'ines-de-lujan-maestra-de-puentes': (55, .20, [(tambor, .75, -1, '0:.5 0:.25 0:.25 0:.5 0:.5 0:1 0:3'), (trompeta, .9, 0, '-:1 0:1 5:1 4:.5 0:3')]),
    'ailikki-zurcidora-de-auroras': (69, .19, [(kantele, 1, 0, '0:.5 7:.5 2:.5 9:.5 4:.5 11:.5 14:3.5'), (cristal, .3, 0, '-:3 2:3')]),
    'velo-mensajera-de-las-esporas': (76, .16, [(marimba, 1, 0, '0:.5 2:.5 7:.5 2:.5 9:.5 7:.5 14:3'), (flauta, .4, -1, '-:2.5 7:3.5')]),
    'sigrun-escucha-de-las-vetas': (45, .28, [(yunque, .5, 1, '0:.5 0:1.5 -:1 -5:.5 -5:2.5'), (trompa, .9, 0, '-:2 -5:1 0:1 3:2.5')]),
    'ardea-trazadora-del-laberinto': (43, .22, [(chelo, 1, 0, '0:.5 1:.5 4:.5 1:.5 5:.5 4:.5 8:3'), (tambor, .5, -1, '0:3 0:3')]),
    'kirr-vigia-del-risco': (57, .30, [(trompeta, .55, 1, '0:.3 8:.3 5:1.4'), (trompa, .9, -1, '-:1.5 0:1 5:1 3:2.5')]),
    'beltran-custodio-de-los-nombres': (57, .36, [(campana, .6, 0, '0:1 0:1 0:1 0:2.5'), (coro, .65, 0, '-:.5 0:.75 4:.75 5:1 7:2.5')]),
    'nara-cerrajera-del-motin': (59, .19, [(laud, 1, 0, '0:.5 3:.5 -:.5 6:.5 5:.5 -:.5 12:3'), (yunque, .28, 0, '-:3 0:.25 7:3')]),
}


def render(name):
    base, beat, layers = LLAMADAS[name]
    mixdown = np.zeros(int(SR * 7))
    for play, gain, octave, notes in layers:
        at = 0.
        for note in notes.split():
            pitch, beats = note.split(':')
            length = float(beats) * beat
            if pitch != '-':
                freq = 440 * 2 ** ((base + 12 * octave + int(pitch) - 69) / 12)
                sound = play(freq, length) * gain
                start = int(at * SR)
                mixdown[start:start + len(sound)] += sound[:len(mixdown) - start]
            at += length
    used = np.nonzero(np.abs(mixdown) > 1e-4)[0][-1] + 1
    out = hall(mixdown[:used], .3, 1.3)
    # Que ninguna se oiga más que otra: se iguala por lo que pesa, no por el pico.
    out = sosfilt(butter(2, 45, btype='high', fs=SR, output='sos'), out)
    loud = np.sqrt(np.mean(np.sort(out ** 2)[-int(SR * .8):]))
    out = np.tanh(out / loud * .23) * .95
    end = np.nonzero(np.abs(out) > .0035)[0][-1] + 1
    out = out[:min(end, int(SR * 4.2))]
    out[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR)) ** 1.5
    return out


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for commander in sys.argv[2:] or LLAMADAS:
        audio = render(commander)
        wavfile.write(folder / f'{commander}.wav', SR, (audio * 32767).astype(np.int16))
        print(f'{commander}  {len(audio) / SR:.2f} s  pico {np.abs(audio).max():.2f}')
