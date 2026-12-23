# Obstáculos 3D del tablero

## Vigente desde el 23 de diciembre de 2026: 56 modelos propios

Cada uno de los 28 escenarios tiene una **ruina** (bloquea el paso, se puede
derribar) y una **cobertura** (parapeto) modeladas por código, sin piezas de
terceros. Están en `public/assets/obstacles/<escenario>-ruina.glb` y
`<escenario>-cobertura.glb`; `src/battle/terrain/obstacleModels.ts` los enlaza.

- `tools/obstaculos/taller.py`: piezas (sillares, columnas, cristales, huesos,
  cadenas, engranajes, setas…), materiales y horneado.
- `tools/obstaculos/disenos.py`: los 28 diseños, dos funciones por escenario.
- `tools/obstaculos/generar.py`: `blender -b --python tools/obstaculos/generar.py
  -- <salida> <fotos> <escenario,…|todos> [ruina|cobertura]`. Unos 8 s por pieza
  con CUDA. OptiX se queda colgado compilando en esta máquina: no usarlo.
- `node tools/obstaculos/ligero.mjs <salida>`: comprime y los deja en `public`.

Reglas: de 4 a 10 trozos sueltos por modelo (el derrumbe los mueve por
separado), ninguno con escala propia, menos de 16.000 triángulos y 1,6 MB. Lo
comprueba `obstacleAssets.test.ts`. `OBSTACLE_LIFT` aclara los modelos en los
tableros oscuros para que se distingan de la losa.

Los modelos anteriores siguen en `assets-source/obstaculos-escaneados`.

## Histórico: obstáculos escaneados

La primera tanda sustituye las ruinas geométricas de piedra, basalto, musgo, arena, arenisca, costa y bosque por objetos 3D formados a partir de escaneos reales. Colosos usa una composición propia de roca sedimentaria y ámbar. El obstáculo ocupa la misma casilla y conserva las reglas de bloqueo, ataque para derribarlo y dispersión de fragmentos. La cámara puede girar alrededor del modelo.

## Fuentes y licencia

Los originales son modelos de [Poly Haven, licencia CC0](https://polyhaven.com/license): [rock_07](https://polyhaven.com/a/rock_07), [rock_moss_set_01](https://polyhaven.com/a/rock_moss_set_01), [namaqualand_rocks_01](https://polyhaven.com/a/namaqualand_rocks_01), [tree_stump_01](https://polyhaven.com/a/tree_stump_01), [wooden_barrels_01](https://polyhaven.com/a/wooden_barrels_01), [large_iron_gate](https://polyhaven.com/a/large_iron_gate), [ornate_war_hammer](https://polyhaven.com/a/ornate_war_hammer), [antique_ceramic_vase_01](https://polyhaven.com/a/antique_ceramic_vase_01), [wooden_handle_saber](https://polyhaven.com/a/wooden_handle_saber), [kite_shield](https://polyhaven.com/a/kite_shield), [rusted_wheel_rim_01](https://polyhaven.com/a/rusted_wheel_rim_01), [root_cluster_01](https://polyhaven.com/a/root_cluster_01), [dead_tree_trunk](https://polyhaven.com/a/dead_tree_trunk), [dry_branches_medium_01](https://polyhaven.com/a/dry_branches_medium_01) y [lambis_shell](https://polyhaven.com/a/lambis_shell). Las piezas, sus posiciones y sus proporciones se combinan en Blender para el tamaño de una casilla. Los originales descargados y las imágenes de revisión no se incluyen en Git; los GLB terminados sí.

## Reproducir los modelos

1. Ejecutar `python tools/blender/fetch_obstacle_sources.py` desde la raíz del proyecto. Descarga las fuentes de resolución 1K y comprueba sus MD5.
2. Ejecutar `"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe" -b -t 4 --python tools/blender/generate_scanned_obstacles.py`.
3. Revisar los archivos `public/assets/obstacles/*-scan.glb` y las imágenes locales `artifacts/blender/*-scan.png`. Se pueden generar solo algunos añadiendo `-- corsair dwarf orc goblin` al comando de Blender.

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
| Fímbul | roca glacial azulada en tres fragmentos |
| Corte de Jade | cantera de jade y cerámica caída |
| Forja | escoria, verja rota y herramienta de hierro |
| Puerto corsario | barriles de carga y sable caído |
| Puerta Profunda | piedra, hojas de puerta y martillo |
| Bastión orco | basalto, escudo capturado y martillo de guerra |
| Desguace goblin | escoria, rueda oxidada y hierro recuperado |
| Caverna del Micelio | raíces entrelazadas y cuerpos fructíferos |
| Llanura centauro | tronco caído y raíces arrancadas |
| Laberinto minotauro | esquina derrumbada y umbral de piedra |
| Valle de Colosos | estrato rocoso y concha marina mineralizada |

Todos los estilos de suelo tienen ya una composición 3D basada en escaneos. Corsarios, enanos, orcos, goblins, hongos, centauros, minotauros y Colosos tienen además una versión propia que se selecciona por escenario y también aparece durante el derrumbe. Faltan variantes más reconocibles para las otras facciones que comparten un mismo suelo; los GLB actuales son la base inicial, no la revisión final de todos los obstáculos.

## Lo que dejan las facciones (23 de diciembre)

- `tools/obstaculos/marcas.py`: tres montones de despojos de la Horda, la puerta enana (marco y
  dos hojas sueltas) y el brote de micelio. Mismo taller y mismo horno:
  `blender -b --python tools/obstaculos/marcas.py -- <salida> <fotos> <ids|todas>` y después
  `node tools/obstaculos/ligero.mjs <salida> <ids>`.
- En el juego: `src/battle/ground/` (`SpoilsPile`, `DwarvenDoor`, `MyceliumThreads`, `CorsairMist`,
  `ScorchedGround`, `SunkenPool`), reunidos por `grid/FactionGroundMarkers.tsx`.
- A la distancia de juego una casilla son unos 55 píxeles: pocas piezas, grandes y con silueta.
- Con una ficha encima, el montón se guarda y queda el rescoldo a sus pies.
- La puerta reconoce sus hojas por dónde están en el modelo (prueba en `groundModels.test.ts`).
