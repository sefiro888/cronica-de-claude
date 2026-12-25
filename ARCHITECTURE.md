# Arquitectura

React 19, TypeScript estricto, Vite, React Three Fiber y Zustand. Una idea lo
ordena todo: **el motor decide y el resto lo cuenta.**

```text
 clic, tecla o IA ──► acción ──► motor (src/game) ──► estado nuevo + eventos
                                                         │
            interfaz y tablero 3D ◄── tienda (src/store) ┘
```

## El motor · `src/game`

TypeScript puro: no importa React, Three.js ni el DOM. Recibe un estado y una
acción y devuelve otro estado y la lista de lo que ha ocurrido. No cambia nunca
el que le dan.

| Archivo | Qué hay |
| --- | --- |
| [types.ts](src/game/types.ts) | Todas las formas: cartas, piezas, jugadores, eventos, partida |
| [engine.ts](src/game/engine.ts) | Turnos, movimiento, combate, hechizos y efectos |
| [cards.ts](src/game/cards.ts) y los `*Cards.ts` / `*.json` | Las 1.387 cartas |
| [decks.ts](src/game/decks.ts) | Mazos iniciales y comandantes |
| [secondCommanders.ts](src/game/secondCommanders.ts), [secondCommanderData.ts](src/game/secondCommanderData.ts) | Reglas y datos de los segundos comandantes |
| `duna.ts`, `fimbul.ts`, `colosos.ts`… | Lo propio de cada pueblo que no cabe en un efecto general |
| [schemas.ts](src/game/schemas.ts), [deck-validation.ts](src/game/deck-validation.ts) | Validación con Zod y normas de construcción de mazos |
| [optionalRules.ts](src/game/optionalRules.ts) | Las reglas que vienen apagadas |
| [ai.ts](src/game/ai.ts), [aiStrategy.ts](src/game/aiStrategy.ts), [aiTactics.ts](src/game/aiTactics.ts), [aiChoices.ts](src/game/aiChoices.ts) | La IA: propone acciones que resuelve el mismo motor |
| [tape.ts](src/game/tape.ts) | La grabación de una partida, jugada a jugada |

**Todo el azar sale de la semilla.** Con la misma semilla, los mismos mazos y
las mismas acciones, la partida es idéntica: de ahí salen las repeticiones, las
pruebas y la sincronía del duelo por internet. En el motor no se usa
`Math.random()` ni la hora.

**Las vistas previas usan el cálculo de verdad.** El daño que se anuncia antes
de atacar sale de la misma función que lo aplica.

## La tienda · `src/store`

Estados de Zustand. [match.ts](src/store/match.ts) lleva la partida en curso y
encola los eventos para que la mesa los cuente a su ritmo;
[preferences.ts](src/store/preferences.ts) guarda los ajustes. El resto son
colección, mazos, liga, torre, historial y perfil. Se guardan en el navegador
del jugador.

## La batalla · `src/battle`

[BattlePage.tsx](src/pages/BattlePage.tsx) junta la mesa, la mano y los
paneles. [Board3D.tsx](src/battle/Board3D.tsx) dibuja el tablero y no resuelve
ninguna regla. [presentation.ts](src/battle/presentation.ts) pone en palabras
lo que ha pasado. Los 28 campos de batalla viven en
[scenarios](src/battle/scenarios), con [ground](src/battle/ground),
[terrain](src/battle/terrain) y [materials](src/battle/materials).

## El resto

| Carpeta | Qué hay |
| --- | --- |
| `src/pages` | Las pantallas; cada una se carga al entrar en ella ([App.tsx](src/App.tsx)) |
| `src/components` | Carta, ficha, glosario y piezas comunes |
| `src/multiplayer` | Salas y sincronía: el anfitrión manda y la mano del rival no viaja |
| `src/services` | Audio, avisos de versión nueva y averías |
| `src/league`, `src/progress` | Liga; misiones, logros, medallas y temporadas |
| `src/learning` | Lecciones, cuestionarios y ejemplos animados |
| `vite` | Lo que se genera al compilar: hoja de ruta, licencias, miniaturas |
| `tools` | Guiones para preparar arte, audio y mediciones; no viajan al juego |
| `e2e` | Pruebas en navegador |

## El arte no pasa por el código

Las imágenes y los sonidos están en `public/assets` y se piden cuando hacen
falta. Cada carta tiene un SVG de respaldo, un WebP, una miniatura y, si la
hay, su lámina grande. Si un archivo falta, el juego sigue con el siguiente.

## Antes de subir algo

`npx tsc -p tsconfig.app.json --noEmit`, `npm run lint`, `npm run test`,
`npm run build` y las pruebas de navegador de la zona tocada. Lo que se ve se
mira en pantalla a 1920×1080, 1366×768 y 975×810.
