# Escenarios

Los 28 territorios se relacionan con facciones en [scenarioForFaction](src/battle/scenarioForFaction.ts). El catálogo visual está en [scenarioEnvironments](src/battle/scenarioEnvironments.ts) y la geometría se reparte entre [escenarios](src/battle/scenarios), [suelo](src/battle/ground), [terreno](src/battle/terrain) y [materiales](src/battle/materials).

Una escena se comprueba en PC a 1920×1080, 1366×768 y 975×810. La prueba [escenarios-referencia](e2e/escenarios-referencia.spec.ts) genera capturas locales bajo demanda. La apariencia de WebGL depende de la GPU, por lo que las referencias no son una barrera de CI. [Medir llamadas](e2e/medir-llamadas.spec.ts) informa el coste de dibujo con `RUN_DRAWCALLS=1`.

Antes de agrupar casillas, comparar también resaltado, selección, despliegue y obstáculos. La referencia de Caldera se midió en 239 llamadas de dibujo.
