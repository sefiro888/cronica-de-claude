# Obstáculos 3D escaneados

La primera tanda sustituye las ruinas geométricas de piedra, basalto, musgo, arena, arenisca, costa y bosque por objetos 3D formados a partir de escaneos reales. Colosos usa una composición propia de roca sedimentaria y ámbar. El obstáculo ocupa la misma casilla y conserva las reglas de bloqueo, ataque para derribarlo y dispersión de fragmentos. La cámara puede girar alrededor del modelo.

## Fuentes y licencia

Los originales son modelos de [Poly Haven, licencia CC0](https://polyhaven.com/license): [rock_07](https://polyhaven.com/a/rock_07), [rock_moss_set_01](https://polyhaven.com/a/rock_moss_set_01), [namaqualand_rocks_01](https://polyhaven.com/a/namaqualand_rocks_01), [tree_stump_01](https://polyhaven.com/a/tree_stump_01) y [wooden_barrels_01](https://polyhaven.com/a/wooden_barrels_01). Las piezas, sus posiciones y sus proporciones se combinan en Blender para el tamaño de una casilla. Los originales descargados y las imágenes de revisión no se incluyen en Git; los ocho GLB terminados sí.

## Reproducir los modelos

1. Ejecutar `python tools/blender/fetch_obstacle_sources.py` desde la raíz del proyecto. Descarga las fuentes de resolución 1K y comprueba sus MD5.
2. Ejecutar `"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" -b -t 4 --python tools/blender/generate_scanned_obstacles.py`.
3. Revisar los ocho archivos `public/assets/obstacles/*-scan.glb` y las imágenes locales `artifacts/blender/*-scan.png`.

El script limita las piezas principales a unas 12 000 caras triangulares y las menores a 3 500; los originales de mayor tamaño nunca se cargan en la partida. Cada pieza se exporta como malla independiente para que el efecto de derrumbe la desplace. Los GLB se cargan según el escenario, con una representación anterior mientras llegan.

## Cobertura actual

| Estilo | Modelo |
| --- | --- |
| Ciudadela, ruina | piedra erosionada |
| Caldera | roca volcánica fracturada |
| Arboleda, micelio | piedras con musgo |
| Duna | afloramiento desértico |
| Cortes de arenisca | restos de templo |
| Costa, corsarios | barriles y madera a la deriva |
| Bosque | tocón con raíces |
| Colosos | roca sedimentaria con ámbar |

Hielo, jade y forja todavía usan los modelos anteriores. Quedan por preparar sus escaneos y variaciones más reconocibles por facción; los nuevos GLB son la base inicial, no la revisión final de todos los obstáculos.
