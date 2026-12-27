# Registro de Codex

Encargo: [ENCARGO-CODEX-2026-12-24.md](ENCARGO-CODEX-2026-12-24.md). Rama
`codex/arte-y-escenarios`. Lo más reciente, arriba.

| Bloque | Estado |
| --- | --- |
| 1 · Láminas de las fundadoras (6 comandantes y 63 cartas) | Completo |
| 2 · 744 cartas probadas desde su texto (16 facciones) | Parcial |
| 3 · Escenarios: capturas y losas | Parcial |
| 4 · Caza de fallos | Parcial |
| 5 · Retratos de segundos comandantes (19) | Completo |
| 6 · Batería de navegador | Parcial |
| 7 · Peso y velocidad de carga | Parcial |
| 8 · Música, tres pruebas | Parcial |
| 9 · Textos en inglés | Parcial |
| 10 · Guías técnicas | Completo |
| 11 · Ronda continua | En curso |

## 24 de diciembre · 6

Primera tanda de batalla en 4,7 min, 26 verdes, cuatro omitidas y un fallo de la sonda de Caldera. El observador lee el fotograma tras renderizar, conserva el umbral 0,51 y pasa la repetición en 24,1 s. Tres esperas fijas sustituidas por fuentes listas o capturas con animaciones detenidas. Batería de PC en cuatro lotes en curso. Faltan duración global y revisión de incidencias.

## 24 de diciembre · 5

19 propuestas de historia, pasiva y poder tras comparar las láminas y pasivas originales. Sin conexión al juego. Retratos en generación, se incorporan después de revisar.

## 24 de diciembre · 4

Caza de 2000 partidas iniciada con 5 de 16 procesadores, semilla 1, todas las facciones y rotación de las 13 reglas y partida base. La IA usa 54 simulaciones sin límite de reloj para repetir cada estado. Se verifican mano oculta, zonas, mesa y elecciones. Dos fallos de Metamorfosis aislados y confirmados con Vitest. Los cortes a 1500 acciones indican partidas largas, no demuestran un bucle. Pendiente el informe completo.

## 24 de diciembre · 3

Las 28 bases locales se generaron en 3,3 min. Segunda ejecución de Caldera contra la referencia correcta superada en 21 s.

## 24 de diciembre · 3

Prueba bajo demanda en 1366 × 768. RUN_REFERENCIAS=1 con E2E_PORT=4320 y --update-snapshots crea las bases locales por GPU. Verificada Caldera tras detectar y descartar una captura vacía. Medición de Caldera con RUN_DRAWCALLS=1, 239 llamadas y 142637 triángulos. Mantengo las losas porque falta probar equivalencia en selección y despliegue. Tanda completa en curso.

## 24 de diciembre · 1

Seis comandantes a tamaño completo, caras y comparativa (antes a la izquierda). Oriel necesita subir el recorte por la levitación. SVG conservados. Inspección superada en 1920 y 1366. Siguen las cartas.

## 24 de diciembre · 1

Lint pasó. Vitest dio 2323 verdes y un tiempo agotado de Maestro (74 s para 60 s). Aislado pasó en 22 s. El proyecto Node omitía la declaración de versión de Vite al importar la sala desde Playwright. Incluida en tsconfig.node sin editar multijugador. Pasaron Galería, ficha y batalla (51 s). El archivo inspector-art también ejecutó un caso de 375 px sin que lo pretendiera. Excluirlo por título en las próximas tandas.

## 24 de diciembre · 1

Build corregido y verificado. Comparativa de 22 láminas con las diez incongruencias prioritarias corregidas, Dragón, toda Furia y los seis líderes. Usar --lamina-grande para 1536. La generación restante continúa en segundo plano por su duración. No instalar borradores sin revisar.

## 24 de diciembre · 1

38 láminas revisadas en la comparativa. Terminadas Furia y Arcano, Naturaleza en curso.

## 24 de diciembre · 2

16 archivos y 909 pruebas verdes con vitest --no-isolate --maxWorkers=1. Las 744 cartas tienen comprobación básica de pago, despliegue o fuente. Se añaden casos de Guardia, Impulso, daño, robo, silencios, escudos, escrutinio y poderes. Falta cubrir los demás efectos, pasivas, condiciones especiales y extremos. No hay divergencias confirmadas en lo probado.

## 24 de diciembre · cierre del arte

Las 69 láminas fundadoras y los 19 segundos comandantes están en 1024 × 1536 o más. Se compararon las 88 y se regeneraron el Leviatán, el Paladín, el Pegaso, la Dríade, el Centauro, el Elfo y la Savia por escenas o posturas repetidas. La comparativa antes/después muestra las 69 fundadoras. Los segundos comandantes son propuestas, sin conexión al juego. Se conservaron los SVG de respaldo.

## 24 de diciembre · 8

Tres temas de 70 s generados con Sound, normalizados y convertidos a Ogg Vorbis. Falta escuchar el empalme y confirmar continuidad perfecta. Se ha guardado el procedimiento en tools/audio/temas.

## 24 de diciembre · continuación

- Bloque 3. Las 28 referencias locales se generaron y Caldera pasó la comparación. La medición base fue 239 llamadas. No se agruparon losas porque no se demostró equivalencia de selección, resaltado y despliegue.
- Bloque 4. La caza recorrió 2000 partidas y 1 063 886 jugadas con cinco procesos, todas las facciones y rotación de reglas. Marcó 378 alertas. Hidra y Pegaso tienen pruebas de fallo confirmado. Las alertas de carta perdida incluyen cambios de identificador al devolver a mano y requieren depuración. Las partidas que llegaron a 1500 acciones necesitan distinguirse de un atasco real.
- Bloque 6. Primera tanda dirigida, 26 verdes, un fallo intermitente corregido en captura de impacto. Cuatro lotes posteriores dieron 110, 16, 79 y 51 verdes respectivamente, con fallos en dos lotes. La repetición de los casos fallidos está en marcha. Los tiempos de cada lote fueron 15,6, 4,3, 15,1 y 7,6 minutos.
- Bloque 7. Build medido en docs/PESO-CODEX.md. No se borraron archivos ni se cambió el reparto porque faltan mediciones de red y portada.
- Bloque 9. Glosario con 65 entradas y traducción revisada de 10 cartas. Las demás cartas siguen pendientes.
- Bloque 10. Se actualizaron seis guías con enlaces al código vigente.
- Bloque 11. Preparada prueba de partidas completas para 975×810 y 1920×1080.

<!-- Por cada bloque: fecha, qué se ha hecho, qué se ha probado, qué queda. -->

## 24 de diciembre · ronda 11, Furia

Primera partida dirigida a 975×810, semilla 106, con Furia por defecto, llegó al turno 40 pero quedó sin progresar con la IA marcada como activa y la pantalla anunciando «Tu turno». Captura y pasos en HALLAZGOS-CODEX.md. La prueba a 1920 se interrumpió después del fallo por límite de tiempo. No se cuenta como partida completa.

## 24 de diciembre · batería 6, curación

La repetición de `nexus-wear` y `scenario-evolution` tras ajustar Bajamar terminó con cuatro pruebas verdes en 1,3 min. El modo foto también pasó en la repetición. Los fallos iniciales de estas pruebas estaban en expectativas antiguas o fueron intermitentes bajo carga.

## 24 de diciembre · ronda 11, Arcano

La ejecución etiquetada como Arcano usó Furia por un error de la prueba: no se pasó `deck.id` a `addInitScript`. Se interrumpió tras ocho minutos. No cuenta como ronda de Arcano. Se corrigió el paso de parámetros y se añadió una comprobación del comandante antes de jugar.

## 24 de diciembre · ronda 11, Naturaleza

La partida correcta de Naturaleza contra Grillete a 975×810, semilla 106, alcanzó el turno 39 y 275 acciones propias antes de agotar el límite de tiempo de la prueba. No se observó un fallo de reglas. Una búsqueda de semillas mediante el motor encontró que la 18 termina en 209 acciones totales con el mismo cruce. Se probará en el navegador para obtener una partida entera dentro del tiempo razonable.

La semilla 18 contra Grillete también llegó al turno 39, con 250 acciones propias y más de ocho minutos de ejecución, sin resultado final. La simulación del motor no predijo bien la duración de la partida en la pantalla. Se cerró esa ejecución y se cambió el rival de la ronda dirigida a Orcos, más ofensivo. Naturaleza sigue sin una partida completa verificada.

Contra Orcos, semilla 18, la ronda de Naturaleza a 975×810 sí terminó en 2,3 minutos. La prueba comprobó ganador, pantalla de resultado y el botón «Repetir», que reinició la partida en el turno 1. Falta la misma partida a 1920×1080.

La misma ronda a 1920×1080 acabó en derrota en el turno 24 tras 106 acciones propias, en 2,6 minutos. La pantalla mostró «Derrota» y «Repetir» reinició en turno 1. Ambas resoluciones quedan verificadas. La captura final mostró texto del encabezado tapado por el retrato; se anotó en HALLAZGOS-CODEX.md. La facción siguiente de la ronda será Arcano.

## 24 de diciembre · ronda 11, Arcano

Contra Orcos, semilla 18, a 975×810, Arcano terminó en derrota en turno 28 tras 168 acciones propias, en 3 minutos. La prueba verificó pantalla de resultado y reinicio con «Repetir». El texto largo del comandante deja el pie del panel izquierdo parcialmente tapado por la franja de mano; captura y detalle en HALLAZGOS-CODEX.md. Falta 1920×1080.

A 1920×1080 el mismo cruce acabó también en derrota, turno 28 y 168 acciones propias, en 3,3 minutos. La pantalla mostró «Derrota» y «Repetir» reinició en turno 1, sin errores de página. Arcano queda verificado en ambas resoluciones. Sigue Furia.

## 24 de diciembre · ronda 11, Furia contra Orcos

A 975×810, semilla 18, Furia ganó en turno 45 tras 398 acciones propias, en 6,7 minutos. La prueba comprobó la pantalla «Victoria» y el reinicio con «Repetir». La captura muestra 3 de Vida propia y 0 rival. Se retiró el hallazgo inicial tras releer la leyenda. La ejecución a 1920×1080 sigue en curso.

A 1920×1080 también se observó «Victoria» en turno 45 tras 398 acciones propias; la captura final muestra Nexo propio 3 y rival 0. La prueba alcanzó el resultado y la captura, pero terminó por límite de 420 s en la comprobación posterior del reinicio; por eso figura como un aprobado y un fallo en el lote. El contexto del fallo muestra de nuevo el turno 1, lo que apunta a la comprobación de la prueba. Amplié el límite a 900 s y cambié la condición final para verificar la mano inicial visible. No cuento el fallo del lote como fallo confirmado del juego. Continúa otra facción.

## 24 de diciembre · ronda 11, Minotauros

Minotauros contra Orcos, semilla 18, terminó en derrota en turno 26 y 129 acciones propias en ambas resoluciones. Los Nexos finales fueron 0/31. El lote tardó 5,8 minutos y pasó las dos pruebas, incluido el reinicio visible. No se hallaron problemas nuevos de batalla. La prueba dirigida admite ahora `RONDA_ESCENARIO` y usa «auto» por defecto para variar entornos en las siguientes facciones; este lote se inició aún con Caldera.

## 24 de diciembre · ronda 11, Kalevala

Kalevala contra Orcos, semilla 18, en escenario automático de lago, terminó en derrota en turno 32 tras 115 acciones propias en 975×810 y 1920×1080. Los Nexos finales fueron 0/34; el rival conservó toda su vida. Las dos pruebas pasaron en 7,6 minutos, incluido «Repetir». La captura del primer turno se tomó antes de que terminase de dibujarse el tablero; la pantalla final sí lo muestra. La ronda dirigida guardará además una captura tras 25 acciones en las siguientes facciones.

## 24 de diciembre · ronda 11, Marea

Marea contra Orcos, semilla 18, en escenario automático costero, terminó en derrota en turno 26 y 86 acciones propias en ambas resoluciones. Los Nexos finales fueron 0/34. Las dos pruebas pasaron en 5,7 minutos y las capturas tras 25 acciones muestran el tablero completo en 975×810 y 1920×1080. El juego no mostró errores de página. Para evitar repetir siempre el mismo cruce, la ronda dirigida acepta ahora `RONDA_RIVAL`; se usará Furia como rival de Olimpo.

## 24 de diciembre · ronda 11, Olimpo

Olimpo contra Furia, semilla 18, en escenario automático de templos, terminó en derrota en turno 44 tras 186 acciones propias en 975×810 y 1920×1080. Los Nexos finales fueron 0/29. Las dos pruebas pasaron en 14,2 minutos, con pantalla final y reinicio visibles. La captura tras 25 acciones mostró tablero y fichas completos en el nuevo entorno. No se hallaron problemas nuevos de batalla.

## Verificación de cartas tras el ajuste de equilibrio

Las pruebas contrastan el pago del motor con el coste impreso vigente. Los seis hechizos de área vuelven a comprobar el daño que indica su texto. Hidra y Pegaso pasan como regresiones ordinarias. La tanda dirigida pasó las 1261 pruebas.

## Bloque 8 · empalmes y medición final

Tres propuestas editadas a partir de las grabaciones Sound. Cada bucle dura 69 segundos y mide −18,0 LUFS integrados. Se entrega el guion reproducible. Queda la valoración auditiva del propietario.

## Bloque 9 · Orden

Traducidas las 38 cartas de Orden con sus textos actuales en español. La traducción permanece en los datos.

## Bloque 4 · identidad de las cartas devueltas

La sonda reconoce la identidad de origen al devolver una carta con Alba, permite que caduque la fuente temporal de ventaja y comprueba la Esencia disponible de cada facción. Alba contra Orcos, semilla 18, terminó en 211 jugadas con cero alertas.

## Bloque 7 · tamaños de ilustración

Cinco muestras medidas en memoria y tres herramientas de uso manual inventariadas en PESO-CODEX.md.

### Ronda de fury con la rama integrada

Semilla 18, rival Orcos, escenario automático. Código de salida 0.

```text
RESULTADO fury 975 ganador=ai turno=30 acciones=167 nexos=0/25
RESULTADO fury 1920 ganador=player turno=29 acciones=150 nexos=5/0
  2 passed (6.0m)
```

## Bloque 2 · Orden

Siete casos adicionales cubren escudos propios, protección de ambos extremos, robo y curación. El poder de Asterin verifica también el daño rival. Pasaron las 50 pruebas de Orden.

## Continuación del encargo

El propietario retira el bloque 9 del alcance. La ejecución anterior de Orden se interrumpió antes de registrar un resultado y la batería general tampoco dejó un resumen final.

## Traspaso para Claude

Las ampliaciones de efectos de catorce facciones quedaron en commits separados. Pasaron 1309 pruebas en 27 archivos. TRASPASO-CODEX-PARA-CLAUDE.md reúne los entregables y pendientes. El bloque 9 queda retirado del alcance.

## 27 de diciembre · Encargo de imágenes, bloque 1

Se generaron 22 láminas del bestiario a partir de las cartas de referencia con el generador integrado. Se extrajo el alfa del fondo magenta y se normalizaron los márgenes y la línea inferior con `tools/arte/preparar_laminas_bestiario.py`. Los maestros PNG están en `docs/arte-conceptual/bestiario` y los WebP de calidad 86 en `public/assets/bestiario`. La hoja `hoja-control.png` muestra las 22 siluetas sobre fondo claro y oscuro. La revisión visual de la hoja no mostró halos magenta evidentes.

## 27 de diciembre · Encargo de imágenes, bloque 3

Se compararon las dimensiones y el contenido de `art` y `art-full` para las 76 cartas de Orcos, Minotauros, Centauros, Enanos, Hongos y Corsarios. Tras incorporar el proyecto principal, 75 ya tenían láminas verticales. La única copia cuadrada restante era `corsarios-fuente-de-bruma` (1254 × 1254). Se amplió su escena del farol y la brújula a 1024 × 1536 y se guardó en `public/assets/cards/art-full/corsarios-fuente-de-bruma.webp`. Se conservó el arte cuadrado existente. No se modificó `src`.

Verificación final de ambos bloques `npm run test` (3948 pruebas aprobadas, 11 omitidas), `npm run build` y `npm run lint` finalizaron con código 0. Se usó el generador de imágenes integrado con las cartas como referencia y las posturas de la tabla del encargo. Para Corsarios se pidió ampliar el farol, la brújula y el puerto nocturno a 2:3 conservando su paleta.

## 27 de diciembre · Corrección de imágenes, bloques 1 y 3

La corrección del proyecto principal sustituye el inventario anterior del bloque 3. Se regeneraron `oso-otso` y `monolito-viviente` sin alas. Se actualizaron sus maestros PNG, WebP con alfa y la hoja de control de las 22 siluetas.

Se generaron las 61 láminas verticales de la lista corregida a partir de sus referencias. Se guardaron a 1024 × 1536 en `public/assets/cards/art-full` con los mismos identificadores. Se conservaron los cuadrados de `art`. Se revisaron las ampliaciones en hojas de contacto y las siluetas sobre fondo claro y oscuro. No se modificó `src`.

Verificación de la corrección `build` y `lint` correctos. La batería general aprobó 3947 pruebas y agotó el tiempo de una prueba de miniaturas. La repetición aislada de `miniArt.test.ts` aprobó sus tres pruebas.
