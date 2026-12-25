"""Deja un tema grabado listo para sonar en bucle debajo de una partida.

    python preparar_tema.py entrada.ogg salida.ogg [--umbral -34] [--razon 2.5]

Hace tres cosas, en este orden:

1. Cierra el bucle: cruza el último segundo con el primero, así que al repetir
   se pasa entre dos muestras contiguas de la toma original.
2. Acerca los pasajes flojos a los fuertes. Un tema que va de −50 a −13 dB se
   pierde a ratos debajo de la partida y a ratos se le echa encima. El bucle se
   repite tres veces y se guarda la vuelta central: así el compresor llega al
   principio con la memoria del final y el empalme no se nota.
3. Lo lleva a −18 LUFS con un limitador, sin que ninguna muestra se corte.
"""

import argparse
import re
import subprocess
from pathlib import Path

import imageio_ffmpeg
import numpy as np

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
MUESTREO = 48000
CRUDO = ["-f", "f32le", "-ar", str(MUESTREO), "-ac", "2"]
OBJETIVO = -18.0
# El Ogg redondea al comprimir y las crestas crecen un poco: este margen las deja por debajo de cero.
TECHO = -3.0


def leer(origen: Path) -> np.ndarray:
    return np.frombuffer(subprocess.check_output([FFMPEG, "-v", "error", "-i", str(origen), *CRUDO, "-"]), dtype="<f4").reshape(-1, 2)


def filtrar(muestras: np.ndarray, filtro: str) -> np.ndarray:
    salida = subprocess.run([FFMPEG, "-v", "error", *CRUDO, "-i", "-", "-af", filtro, *CRUDO, "-"], input=muestras.astype("<f4").tobytes(),
                            stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(salida, dtype="<f4").reshape(-1, 2)


def volumen(muestras: np.ndarray) -> float:
    informe = subprocess.run([FFMPEG, "-hide_banner", *CRUDO, "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=muestras.astype("<f4").tobytes(),
                             capture_output=True, check=True).stderr.decode("utf8", "ignore")
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", informe[informe.rfind("Summary"):]).group(1))


def cerrar(muestras: np.ndarray) -> np.ndarray:
    tramo = MUESTREO
    fase = np.linspace(0, np.pi, tramo)[:, None]
    peso = (1 - np.cos(fase)) / 2
    return np.concatenate((muestras[tramo:-tramo], muestras[-tramo:] * (1 - peso) + muestras[:tramo] * peso))


def central(muestras: np.ndarray, filtro: str) -> np.ndarray:
    largo = len(muestras)
    return filtrar(np.concatenate((muestras,) * 3), filtro)[largo:2 * largo]


def preparar(origen: Path, destino: Path, umbral: float, razon: float) -> None:
    tema = cerrar(leer(origen))
    if razon > 1:
        # Ataque y soltura lentos: sigue la frase, no cada nota, y no se oye bombear.
        tema = central(tema, f"acompressor=threshold={umbral}dB:ratio={razon}:attack=120:release=1400:knee=8:detection=rms:makeup=1")
    # Dos vueltas: el limitador resta algo de volumen y la segunda lo devuelve.
    ganancia = 0.0
    for _ in range(3):
        listo = central(tema, f"volume={ganancia}dB,alimiter=limit={TECHO}dB:attack=6:release=120:level=disabled")
        ganancia += OBJETIVO - volumen(np.concatenate((listo, listo)))
    listo = central(tema, f"volume={ganancia}dB,alimiter=limit={TECHO}dB:attack=6:release=120:level=disabled")
    destino.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([FFMPEG, "-v", "error", "-y", *CRUDO, "-i", "-", "-c:a", "libvorbis", "-q:a", "4", str(destino)], input=listo.astype("<f4").tobytes(), check=True)


if __name__ == "__main__":
    argumentos = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    argumentos.add_argument("origen", type=Path)
    argumentos.add_argument("destino", type=Path)
    argumentos.add_argument("--umbral", type=float, default=-34.0, help="a partir de qué nivel comprime, en dB")
    argumentos.add_argument("--razon", type=float, default=1.0, help="1 no comprime; 2,5 junta mucho")
    opciones = argumentos.parse_args()
    preparar(opciones.origen, opciones.destino, opciones.umbral, opciones.razon)
