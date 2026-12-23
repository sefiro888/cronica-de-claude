"""Une los fotogramas del montaje con la música.   python codifica.py <carpeta de cine> <salida sin extensión>

Dos versiones: 1080 para pantallas grandes y 720 (ligera) para ventanas pequeñas o ahorro de datos.
"""
import os
import subprocess
import sys
import imageio_ffmpeg

cine, salida = sys.argv[1:3]
F = imageio_ffmpeg.get_ffmpeg_exe()
base = [F, '-y', '-loglevel', 'error', '-framerate', '30', '-i', os.path.join(cine, 'montaje', '%05d.jpg'), '-i', os.path.join(cine, 'musica.wav')]
# Los topes de caudal evitan esperas al verlo en la web y archivos demasiado grandes para el repositorio.
# Un fotograma clave por segundo: el botón de saltar y el rebobinado responden al instante.
comun = ['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '30', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-movflags', '+faststart', '-shortest']
color = 'scale={}:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709'
P = [subprocess.Popen(base + ['-vf', color.format('1920:1080')] + comun + ['-crf', '21', '-maxrate', '6500k', '-bufsize', '12M', '-b:a', '192k', salida + '-1080.mp4']),
     subprocess.Popen(base + ['-vf', color.format('1280:720')] + comun + ['-crf', '22', '-maxrate', '2800k', '-bufsize', '5500k', '-b:a', '160k', salida + '-ligera.mp4'])]
sys.exit(max(p.wait() for p in P))
