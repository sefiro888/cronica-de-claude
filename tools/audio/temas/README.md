# Temas de prueba

Orcos, Kalevala y Marea tienen tres grabaciones originales independientes creadas con Sound. Cada propuesta final dura 69 segundos y mide −18,0 LUFS integrados con el filtro ebur128 de FFmpeg.

El guion preparar_bucle.py toma la grabación original de 70 segundos, cruza el último segundo con el primero y escribe un Ogg Vorbis estéreo a 48 kHz. Necesita Python, NumPy e imageio-ffmpeg. Para reproducir la edición desde los Ogg del commit 51322086, usa el siguiente comando con la ganancia correspondiente (Orcos 0 dB, Kalevala +2,4 dB y Marea −1,9 dB).

    python preparar_bucle.py entrada.ogg salida.ogg --ganancia 2.4

La escucha artística del empalme queda pendiente para el propietario. Los archivos están en docs/audio-propuestas.
