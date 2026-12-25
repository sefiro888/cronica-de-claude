# Arquitectura

Crónicas del Nexo es un juego 1v1 de cartas tácticas sobre tablero 8×8. La interfaz usa React 19, Vite, React Three Fiber y Zustand. El motor es TypeScript puro y no importa React ni el DOM.

- [Entrada y rutas](src/App.tsx) carga páginas bajo demanda.
- [Reglas y acciones](src/game/engine.ts) reciben un estado y devuelven un resultado y sus eventos.
- [Tipos](src/game/types.ts) define las 28 facciones, cartas, piezas, decisiones y partida.
- [Cartas](src/game/cards.ts), [mazos y comandantes](src/game/decks.ts) y [esquemas Zod](src/game/schemas.ts) contienen y validan datos.
- [IA](src/game/ai.ts) propone acciones, que se aplican por el mismo motor.
- [Estado de partida](src/store/match.ts) conecta el motor con la interfaz.
- [Multijugador](src/multiplayer/useNetworkSync.ts) mantiene al anfitrión como autoridad y oculta la mano al invitado.
- [Tablero](src/battle/Board3D.tsx) dibuja el resultado sin resolver reglas.

El despliegue de `main` a GitHub Pages está en [.github/workflows](.github/workflows). Para verificar cambios se ejecutan `npm run test`, `npm run build`, `npm run lint` y, si toca batalla o navegación, `npm run test:e2e`.
