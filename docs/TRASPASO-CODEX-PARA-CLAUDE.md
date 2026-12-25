# Traspaso de Codex a Claude

La rama local es `codex/arte-y-escenarios`, en `C:/Users/sefir/Desktop/Cronicas-Nexo-CODEX`. Se integró `proyecto/main` hasta `320d2d0a`. El propietario ha retirado el bloque 9, inglés, del trabajo pendiente. Hay traducciones parciales anteriores en la rama.

## Entregables disponibles

- Bloque 1. Las 69 láminas fundadoras, variantes de tamaño y comparación antes/después están incorporadas. Se revisó la variedad de personajes, poses y escenas.
- Bloque 5. Hay 19 retratos propuestos de segundos comandantes, con historia e ideas de habilidades en su README.
- Bloque 10. Se actualizaron las seis guías técnicas.
- Bloque 2. Hay pruebas de coste y despliegue para las 744 cartas solicitadas, más casos de efectos. La última tanda pasó 1309 pruebas en 27 archivos. Las últimas ampliaciones tienen un commit por facción. Se corrigieron los costes antiguos y seis expectativas de daño tras leer los textos vigentes. Hidra y Pegaso ya pasan como regresiones ordinarias.
- Bloque 3. Hay 28 referencias visuales locales y una prueba bajo demanda. Las referencias dependen de la GPU y están excluidas de Git.
- Bloque 4. La primera caza recorrió 2000 partidas y 1063886 acciones. La sonda ahora reconoce devoluciones de Alba y fuentes temporales. Las incidencias están en HALLAZGOS-CODEX.md.
- Bloque 6. Se ejecutaron cuatro tandas de navegador, con repeticiones y correcciones de expectativas antiguas. Los resultados detallados están en REGISTRO-CODEX.md.
- Bloque 7. PESO-CODEX.md recoge mediciones de carga, archivos candidatos y muestras de reducción de cinco ilustraciones.
- Bloque 8. Hay tres temas originales generados con Sound, editados a 69 segundos y medidos a −18,0 LUFS, junto al guion de empalme. Falta valorar el empalme escuchándolo.
- Bloque 11. Se completaron ambas ventanas de Naturaleza, Arcano, Furia, Minotauros, Kalevala, Marea y Olimpo. Algunas rondas preceden a la última integración de main. Furia se repitió después y pasó en ambos tamaños.

## Trabajo abierto

- Completar la cobertura semántica de las cartas y comandantes. Los casos básicos de pago no acreditan toda la habilidad de una carta. COBERTURA-CARTAS-CODEX.md identifica el alcance inicial.
- Revisar las diferencias de los 28 escenarios. La comparación posterior a la integración está encontrando diferencias con las referencias antiguas. Hay que inspeccionarlas antes de aceptar nuevas referencias. La agrupación de losas se dejó aparcada porque faltaba demostrar equivalencia visual.
- Terminar y clasificar la segunda caza de 2000 partidas. Los límites de 1500 acciones requieren analizar si hay falta de progreso.
- Cerrar la batería completa de navegador y obtener un resumen final de Vitest sobre la rama integrada. Las ejecuciones generales anteriores quedaron interrumpidas o sin resumen final.
- Completar la auditoría de peso y verificar cualquier optimización con una segunda medición.
- Escuchar los tres empalmes de audio.
- Completar las 21 facciones restantes del bloque 11. Orden se interrumpió y no cuenta como partida terminada.

## Incidencias para revisar

HALLAZGOS-CODEX.md incluye el encabezado tapado por el retrato en la derrota, el panel de comandante recortado en ventana estrecha y la posible espera de Furia contra Grillete. Algunos cambios recientes de main pueden haberlas corregido y necesitan repetición. Se retiró el supuesto empate 0/0 de Furia porque la captura realmente muestra 3/0.

## Ejecuciones iniciadas en esta continuación

Los registros temporales son `%TEMP%/caza-revision-final.log` y `%TEMP%/codex-referencias-todas.log`. Consultar sus últimas líneas antes de contar las ejecuciones como terminadas. La última tanda dirigida de cartas consta en `%TEMP%/codex-traspaso-cartas.log`.

Todos los commits son locales. El propietario conserva la decisión de publicación.
