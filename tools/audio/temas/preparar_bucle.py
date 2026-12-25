"""Cierra una grabación existente. Uso: python preparar_bucle.py entrada.ogg salida.ogg"""

import argparse
import subprocess
from pathlib import Path

import imageio_ffmpeg
import numpy as np


def preparar(origen: Path, destino: Path, ganancia: float) -> None:
    if origen.resolve() == destino.resolve():
        raise ValueError("La salida debe ser distinta de la grabación original")
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    formato = ["-f", "f32le", "-ar", "48000", "-ac", "2"]
    pcm = subprocess.check_output([ffmpeg, "-v", "error", "-i", str(origen), *formato, "-"])
    muestras = np.frombuffer(pcm, dtype="<f4").reshape(-1, 2)
    tramo = 48000
    if len(muestras) < 3 * tramo:
        raise ValueError("La grabación debe durar al menos tres segundos")
    # La unión queda dentro del archivo. Al repetir, se pasa entre dos muestras
    # contiguas de la toma original, con el mismo pulso y la misma reverberación.
    fase = np.linspace(0, np.pi, tramo)[:, None]
    peso = (1 - np.cos(fase)) / 2
    union = muestras[-tramo:] * (1 - peso) + muestras[:tramo] * peso
    salida = np.concatenate((muestras[tramo:-tramo], union)).astype("<f4")
    subprocess.run([ffmpeg, "-v", "error", "-n", *formato, "-i", "-", "-af", f"volume={ganancia}dB", "-c:a",
                    "libvorbis", "-q:a", "5", str(destino)], input=salida.tobytes(), check=True)


if __name__ == "__main__":
    argumentos = argparse.ArgumentParser(description=__doc__)
    argumentos.add_argument("origen", type=Path)
    argumentos.add_argument("destino", type=Path)
    argumentos.add_argument("--ganancia", type=float, default=0.0, help="Ganancia en dB")
    opciones = argumentos.parse_args()
    preparar(opciones.origen, opciones.destino, opciones.ganancia)
