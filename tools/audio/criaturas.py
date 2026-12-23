"""F46 · voces propias de cada clase de criatura al entrar en el campo.

Todo sale de aquí: una fuente (glotis, viento o fricción) que pasa por las
resonancias de una garganta, con las irregularidades de un cuerpo vivo. No se
usa ninguna grabación ajena, así que el resultado es del proyecto.

    python tools/audio/criaturas.py <carpeta de salida>   # escribe WAV
"""
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100


def curve(points, n):
    t, v = zip(*points)
    return np.interp(np.linspace(0, 1, n), t, v)


def slow_noise(rng, n, hz):
    """Ruido lento: es lo que distingue una garganta de un oscilador."""
    knots = max(4, int(n / SR * hz) + 2)
    return np.interp(np.linspace(0, knots - 1, n), np.arange(knots), rng.standard_normal(knots))


def glottis(rng, f0, rough=0.0, jitter=0.02):
    n = len(f0)
    f = f0 * (1 + jitter * slow_noise(rng, n, 45) + rough * 0.5 * slow_noise(rng, n, 130))
    phase = np.cumsum(f) / SR
    saw = phase % 1.0
    pulse = np.where(saw < 0.62, np.sin(np.pi * saw / 0.62) ** 2, 0.0)
    flow = np.diff(pulse, prepend=0.0)
    # Un golpe de cada dos más flojo: el subarmónico ronco de los rugidos.
    beat = 1 - rough * 0.65 * ((np.floor(phase) % 2) == 0)
    return flow * beat / (np.abs(flow).max() + 1e-9)


def resonate(x, bands):
    out = np.zeros_like(x)
    for freq, width, gain in bands:
        r = np.exp(-np.pi * width / SR)
        a = [1, -2 * r * np.cos(2 * np.pi * freq / SR), r * r]
        y = lfilter([1 - r], a, x)
        out += gain * y / (np.sqrt(np.mean(y ** 2)) + 1e-9)
    return out


def band(x, low, high):
    return sosfilt(butter(2, [low, high], btype='band', fs=SR, output='sos'), x)


def room(x, rng, seconds=0.9, mix=0.22):
    n = int(SR * seconds)
    tail = rng.standard_normal(n) * np.exp(-np.linspace(0, 6.5, n))
    tail = sosfilt(butter(2, 3800, fs=SR, output='sos'), tail)
    wet = fftconvolve(np.concatenate([x, np.zeros(n)]), tail)[:len(x) + n]
    dry = np.concatenate([x, np.zeros(n)])
    return dry / (np.abs(dry).max() + 1e-9) + mix * wet / (np.abs(wet).max() + 1e-9)


def beast(rng):
    n = int(SR * 0.95)
    f0 = curve([(0, 62), (.25, 104), (.6, 88), (1, 48)], n)
    voice = resonate(glottis(rng, f0, rough=.8, jitter=.05), [(330, 120, 1), (720, 160, .8), (1450, 260, .34), (2500, 420, .13)])
    breath = band(rng.standard_normal(n), 300, 2600) * (1 + .5 * slow_noise(rng, n, 60))
    return np.tanh(1.5 * (voice * .45 + breath * .32) * curve([(0, 0), (.1, .7), (.3, 1), (.6, .7), (1, 0)], n))


def giant(rng):
    n = int(SR * 1.35)
    f0 = curve([(0, 38), (.3, 58), (.7, 50), (1, 30)], n)
    voice = resonate(glottis(rng, f0, rough=.6, jitter=.05), [(170, 70, 1), (420, 110, .7), (900, 200, .24)])
    stone = band(rng.standard_normal(n), 45, 420) * np.clip(slow_noise(rng, n, 24), 0, 3)
    return np.tanh(1.3 * (voice * .5 + stone * .7) * curve([(0, 0), (.16, .9), (.5, 1), (1, 0)], n))


def flyer(rng):
    n = int(SR * 0.62)
    f0 = curve([(0, 1250), (.12, 2250), (.55, 1950), (1, 1080)], n)
    f0 = f0 * (1 + .035 * np.sin(2 * np.pi * 38 * np.arange(n) / SR))
    voice = resonate(glottis(rng, f0, rough=.35, jitter=.02), [(2100, 700, 1), (3600, 900, .5)])
    air = band(rng.standard_normal(n), 1500, 5200)
    cry = np.tanh((voice * .5 + air * .3) * curve([(0, 0), (.06, 1), (.5, .75), (1, 0)], n))
    out = np.zeros(int(SR * 0.95))
    out[int(SR * .2):int(SR * .2) + n] += cry * .8
    for at in (0, .17, .36):
        m = int(SR * .15)
        flap = band(rng.standard_normal(m), 90, 900) * np.hanning(m)
        out[int(SR * at):int(SR * at) + m] += flap * 1.6
    return out


def spirit(rng):
    n = int(SR * 1.3)
    out = np.zeros(n)
    for freq, drift in ((520, 1.32), (880, 1.2), (1480, .84)):
        x = rng.standard_normal(n)
        sweep = np.linspace(freq, freq * drift, 13)
        for i, f in enumerate(sweep):
            window = np.clip(1 - np.abs(np.linspace(0, 12, n) - i), 0, 1)
            out += resonate(x, [(f, 55, 1)]) * window * (300 / freq)
    choir = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + .006 * slow_noise(rng, n, 5))) / SR) for f in (293.7, 440, 587.3))
    return (out * .7 + choir * .12) * curve([(0, 0), (.45, 1), (.7, .8), (1, 0)], n)


def plant(rng):
    n = int(SR * 1.0)
    rate = curve([(0, 22), (.35, 64), (.6, 38), (1, 14)], n) * (1 + .4 * slow_noise(rng, n, 18))
    ticks = np.diff(np.floor(np.cumsum(np.abs(rate)) / SR), prepend=0) * (0.6 + .4 * rng.random(n))
    creak = resonate(ticks, [(410, 60, 1), (930, 90, .8), (1720, 160, .4)])
    leaves = band(rng.standard_normal(n), 2200, 7000) * np.clip(slow_noise(rng, n, 30), 0, 2)
    return np.tanh((creak * .6 + leaves * .22) * curve([(0, 0), (.12, 1), (.6, .8), (1, 0)], n))


def goblin(rng):
    out = np.zeros(int(SR * 0.85))
    for i, at in enumerate((0, .15, .29, .42)):
        m = int(SR * .115)
        f0 = curve([(0, 330 - i * 14), (.3, 400 - i * 22), (1, 235 - i * 12)], m)
        voice = resonate(glottis(rng, f0, rough=.4, jitter=.04), [(720, 130, 1), (1750, 200, .7), (2750, 300, .35)])
        air = band(rng.standard_normal(m), 900, 4200)
        out[int(SR * at):int(SR * at) + m] += np.tanh(voice * .5 + air * .28) * curve([(0, 0), (.12, 1), (.6, .6), (1, 0)], m) * (1 - i * .13)
    return out


def soldier(rng):
    """Un grito de tropa: ninguna voz entra a la vez ni en el mismo tono."""
    out = np.zeros(int(SR * 0.75))
    for _ in range(9):
        m = int(SR * (.34 + .1 * rng.random()))
        base = 105 + 70 * rng.random()
        shift = .94 + .14 * rng.random()
        f0 = curve([(0, base), (.18, base * 1.42), (.6, base * 1.3), (1, base * .85)], m)
        voice = resonate(glottis(rng, f0, rough=.25, jitter=.035), [(690 * shift, 110, 1), (1130 * shift, 140, .75), (2480 * shift, 260, .26)])
        air = band(rng.standard_normal(m), 700, 3600)
        start = int(SR * .09 * rng.random())
        out[start:start + m] += (voice * .5 + air * .16) * curve([(0, 0), (.08, 1), (.55, .75), (1, 0)], m)
    return np.tanh(out * .3)


VOICES = {'bestia': (beast, .2), 'gigante': (giant, .3), 'ave': (flyer, .3), 'espiritu': (spirit, .5), 'planta': (plant, .24), 'duende': (goblin, .18), 'tropa': (soldier, .34)}

if __name__ == '__main__':
    target = Path(sys.argv[1])
    target.mkdir(parents=True, exist_ok=True)
    for name, (build, mix) in VOICES.items():
        for variant in range(3):
            rng = np.random.default_rng(len(name) * 1000 + ord(name[0]) * 10 + variant)
            sound = room(build(rng), rng, mix=mix)
            sound = sosfilt(butter(2, 32, btype='high', fs=SR, output='sos'), sound)
            sound *= 0.82 / np.abs(sound).max()
            fade = int(SR * .02)
            sound[-fade:] *= np.linspace(1, 0, fade)
            wavfile.write(target / f'{name}_{variant}.wav', SR, (sound * 32767).astype(np.int16))
