# Sistema de animación

Una acción se resuelve en [el motor](src/game/engine.ts). Los eventos resueltos pasan a [la tienda](src/store/match.ts) y después a [la vista de batalla](src/battle/Board3D.tsx). Una animación jamás elige el objetivo ni cambia daño, Vida o posición.

Las pruebas del motor pueden comprobar el estado sin montar WebGL. Las pruebas de navegador comprueban que el evento se representa y termina. Las opciones de movimiento reducido viven en [preferencias](src/store/preferences.ts). El decorado propio de cada facción está en [escenarios](src/battle/scenarios).

Para un efecto nuevo, añadir primero la resolución y su evento al motor, probar el estado y después enlazar el evento con una representación visual. Mantener el tablero utilizable cuando la presentación se omite.
