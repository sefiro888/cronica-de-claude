# Peso del proyecto

Medido con `npm run build` en la copia Codex el 24 de diciembre. Los tamaños son de archivo sin compresión HTTP.

## Inventario

- 6325 archivos en `public/`.
- 6462 archivos emitidos en `dist/`.
- 877 MiB en `dist/`.

## Archivos más grandes

| Archivo | KiB |
| --- | ---: |
| dist\assets\intro\nexo-1080.mp4 | 78278 |
| dist\assets\intro\nexo-ligera.mp4 | 34725 |
| dist\assets\cards\art\sabueso-brasa-pilot.png | 2531 |
| dist\assets\scenarios\aether-citadel.glb | 2125 |
| dist\assets\scenarios\desguace-goblin-ilustrado-v1.png | 1809 |
| dist\assets\obstacles\caverna-micelio-ruina.glb | 1334 |
| dist\assets\obstacles\caverna-micelio-cobertura.glb | 1187 |
| dist\assets\obstacles\desguace-goblin-ruina.glb | 1157 |
| dist\assets\obstacles\baluarte-tercios-ruina.glb | 1141 |
| dist\assets\obstacles\despojos-2.glb | 1063 |
| dist\assets\game-DRujUozW.js | 1044 |
| dist\assets\obstacles\grove-ruina.glb | 1035 |
| dist\assets\obstacles\despojos-3.glb | 1020 |
| dist\assets\obstacles\puerto-corsarios-cobertura.glb | 1014 |
| dist\assets\obstacles\fimbul-ruina.glb | 1010 |
| dist\assets\obstacles\llanura-centauros-ruina.glb | 1004 |
| dist\assets\obstacles\despojos-1.glb | 1002 |
| dist\assets\obstacles\shore-ruina.glb | 994 |
| dist\assets\obstacles\lago-kalevala-ruina.glb | 993 |
| dist\assets\obstacles\cripta-plaga-ruina.glb | 983 |

## Código JavaScript más grande

| Archivo | KiB |
| --- | ---: |
| dist\assets\game-DRujUozW.js | 1044 |
| dist\assets\Texture-DHwuuAVq.js | 497 |
| dist\assets\Board3D-D2PC_Ojq.js | 412 |
| dist\assets\three.core-Co-9pgkG.js | 365 |
| dist\assets\index-CKYl96CN.js | 324 |
| dist\assets\BattlePage-CzDDr3zN.js | 252 |
| dist\assets\ticket-oA6Fv7_9.js | 202 |
| dist\assets\LicensesPage-DKm4G3PA.js | 120 |
| dist\assets\Gltf-B_qsZppo.js | 70 |
| dist\assets\ktx2-BJxO8G2Q.js | 58 |

## Comprobaciones pendientes

No se han marcado archivos como huérfanos. Muchas rutas se construyen a partir del identificador de carta y un buscador de texto daría falsos positivos. No se ha borrado ningún archivo. La medición real de descarga y tiempos de portada y batalla requiere navegador y caché vacía.

## Medición de navegador

Con `npm run preview -- --port 4310`, Chromium a 1366×768, dos contextos nuevos y espera hasta el primer encabezado o tablero visible. La portada tardó 3214 ms y recibió 4 280 814 bytes declarados en 40 respuestas. La ruta de batalla tardó 4230 ms y recibió 704 514 bytes declarados en 36 respuestas. Solo se contaron respuestas con `Content-Length`. El equipo estaba bajo carga. El procedimiento está en `tools/pruebas/medir-carga.mjs`.

No se cambió `vite.config.ts` ni se eliminaron archivos porque no hay una segunda medición que pruebe mejora.

## Candidatos revisados sin borrar

`public/assets/cards/art/sabueso-brasa-pilot.png` pesa 2531 KiB. No aparece en `src/`, `vite/`, `tools/` ni en las rutas de arte por identificador de carta. El identificador jugable es `sabueso-brasa`, por lo que `-pilot` parece una prueba antigua. Falta comprobar referencias externas antes de retirarlo. Los vídeos `nexo-1080.mp4` y `nexo-ligera.mp4` sí se usan: [OpeningCinematic](../src/intro/OpeningCinematic.tsx) elige uno según anchura y ahorro de datos. Reducir su peso podría ahorrar decenas de MiB, pero primero hay que comparar calidad de imagen y tiempo de arranque.

## Propuesta medida para las ilustraciones de carta

Se tomaron los cinco WebP de mayor peso en `public/assets/cards/art`. Todos medían 1024 × 1536. Para una vista que dibuje la carta a un máximo de 384 × 576 píxeles CSS en una pantalla de densidad doble, una copia de 768 × 1152 conserva dos píxeles de imagen por píxel CSS. Pillow generó estas muestras en memoria con Lanczos, calidad WebP 84 y método 5.

| Carta | Bytes actuales | Bytes de la muestra |
| --- | ---: | ---: |
| La Gran Conexión | 823530 | 385696 |
| Coloso de la Caverna | 734820 | 357818 |
| Resplandor Subterráneo | 697070 | 318332 |
| Puerta del Laberinto | 693248 | 314158 |
| Jardinero de Esporas | 679414 | 324302 |

El ahorro conjunto sería de 1 927 776 bytes si una visita necesitara las cinco. La vista ampliada y el fondo de escritorio requieren la lámina de mayor resolución. Conviene comprobar el tamaño efectivo de la vista y comparar detalles como caras e inscripciones antes de incorporar otra variante.

## Herramientas de uso manual

Una búsqueda del nombre con `rg` en el repositorio, excluyendo el propio archivo, no encontró llamadas a `compile_colosos.py` (6670 bytes), `prepare-expansion-seeds.py` (3755 bytes) ni `ui_deep_shots.mjs` (5749 bytes). Los dos primeros convierten dosieres y borradores en catálogos. El tercero toma capturas. Su utilidad depende de invocaciones manuales que el repositorio no permite contar.
