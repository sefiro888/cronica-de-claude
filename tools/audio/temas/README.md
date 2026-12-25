# Temas grabados

Orcos, Kalevala y Marea tienen un tema propio, grabado para el juego. Suenan en sus batallas y en su escenario: están en `public/assets/audio/temas` y los elige `src/services/battleThemes.ts`.

Los tres se preparan con `preparar_tema.py` a partir de las grabaciones originales de 70 segundos (commit `64524c8d`, carpeta `docs/audio-propuestas`):

    python preparar_tema.py kalevala.ogg salida.ogg --umbral -44 --razon 3
    python preparar_tema.py marea.ogg salida.ogg --umbral -30 --razon 1.6
    python preparar_tema.py orcos.ogg salida.ogg --umbral -30 --razon 1.6

El guion cierra el bucle, acerca los pasajes flojos a los fuertes y deja el tema a −18 LUFS sin que ninguna muestra se corte (picos por debajo de −2,5 dBFS). Kalevala lleva más compresión porque iba de −50 a −13 dB: a ratos no se oía y a ratos tapaba la partida. Necesita Python, NumPy e imageio-ffmpeg.

`preparar_bucle.py` es el guion anterior: solo cerraba el bucle. Los archivos de `docs/audio-propuestas` salieron de él y quedan como referencia.
