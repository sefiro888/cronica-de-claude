# Escenarios

Cada uno de los 28 pueblos tiene su campo de batalla.
[scenarioForFaction.ts](src/battle/scenarioForFaction.ts) dice cuál es el suyo,
[scenarioEnvironments.ts](src/battle/scenarioEnvironments.ts) guarda el
catálogo (luz, cielo, niebla, panorama) y la geometría se reparte entre
[scenarios](src/battle/scenarios), [ground](src/battle/ground),
[terrain](src/battle/terrain) y [materials](src/battle/materials).

## Cómo está hecho uno

- **Panorama** de fondo, pintado, y **decorado en 3D** alrededor de la mesa.
- **Suelo** de 8×8 con dos tonos de losa y su borde.
- **Obstáculos** del pueblo: tapan lo mismo que sus casillas de ruinas, ni más
  ni menos. El reparto lo hace el motor, siempre simétrico.
- **Aire y sucesos**: viento, pájaros, un crujido lejano. Y música: el pueblo
  que tiene tema grabado ([battleThemes.ts](src/services/battleThemes.ts)) lleva
  el suyo; los demás, la que compone el juego.

## Normas

- La carta manda: nada del decorado tapa una ficha, un número o el resalte de
  una casilla.
- La columna de luz del Nexo propio no se atenúa ni se quita.
- Los modelos van comprimidos y sus texturas en KTX2. Hay que mirar
  [cuánto pesa todo](docs/PESO-CODEX.md) antes de añadir.

## Comprobarlo

A 1920×1080, 1366×768 y 975×810.
[escenarios-referencia](e2e/escenarios-referencia.spec.ts) fotografía los 28 y
los compara con las fotos guardadas en este equipo; como lo que dibuja cada
tarjeta gráfica cambia un poco, no bloquea ninguna subida.
[medir-llamadas](e2e/medir-llamadas.spec.ts) cuenta el coste de dibujo con
`RUN_DRAWCALLS=1`; la referencia de la Caldera son 239 llamadas.

Antes de agrupar losas hay que comparar también el resalte, la selección, el
despliegue y los obstáculos.
