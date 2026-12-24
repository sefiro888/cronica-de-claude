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
| 7 · Peso y velocidad de carga | ⬜ |
| 8 · Música, tres pruebas | Parcial |
| 9 · Textos en inglés | ⬜ |
| 10 · Guías técnicas | ⬜ |
| 11 · Ronda continua | ⬜ |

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

<!-- Por cada bloque: fecha, qué se ha hecho, qué se ha probado, qué queda. -->
