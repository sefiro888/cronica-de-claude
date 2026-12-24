"""Pasa a Ogg Vorbis los WAV de una carpeta con el codificador de Blender.

    blender -b -P tools/audio/a_ogg.py -- <carpeta WAV> <destino>
"""
import sys
from pathlib import Path

import aud

source, target = (Path(argument) for argument in sys.argv[sys.argv.index('--') + 1:][:2])
target.mkdir(parents=True, exist_ok=True)
for wav in sorted(source.glob('*.wav')):
    aud.Sound.file(str(wav)).write(str(target / f'{wav.stem}.ogg'), 44100, aud.CHANNELS_MONO, aud.FORMAT_S16, aud.CONTAINER_OGG, aud.CODEC_VORBIS, 64000, 1024)
    print('ogg', wav.stem)
