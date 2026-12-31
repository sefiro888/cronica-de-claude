# Estado del proyecto

Portada corta y útil. **Mantenla por debajo de unas 200 líneas**: al añadir una
nota, pasa las antiguas a [historia/](historia/DIARIO-HASTA-2026-12-27.md) y deja
aquí solo lo que siga importando.

- Normas y decisiones del propietario: [AGENTS.md](../AGENTS.md)
- Qué falta y quién lo hace: [TAREAS.md](TAREAS.md)
- Historia completa: [DIARIO-HASTA-2026-12-27.md](historia/DIARIO-HASTA-2026-12-27.md)

## Cómo está hoy

- Juego publicado en https://sefiro888.github.io/cronica-de-claude/ (cada subida a `origin main` publica).
- 28 pueblos, 56 comandantes, 1.387 cartas. Escaramuza, Torre, Liga, duelo por internet, sobres y álbum.
- **Equilibrio cerrado** el 26 de diciembre: 27 de 28 pueblos entre 40 y 60 % (ordenador contra ordenador).
  Si el propietario ve que alguien gana siempre, medir con `tools/local/equilibrio/` (tiene LEEME) y
  comprobar antes si la IA sabe usar la mecánica de ese pueblo.
- Duelo por internet: Supabase gratuito, proyecto `cronica-de-claude`. Se pausa tras una semana sin uso.
  El proyecto «proyecto nexo» es de otro juego: no tocarlo.
- Último publicado: `a733d6c4` (27 de diciembre). Lo que falte: `git log origin/main..HEAD`.

## Pendientes que no están en TAREAS o conviene recordar

- Que el propietario escuche la música de Kalevala, Marea y Orcos y diga si le vale.
- Plan de acción: 8.3 (música grabada solo con licencia libre) a medias; 9.1 (instanciar losas, fluidez) sin hacer.
- Sin confirmar: la ronda en navegador de los 21 pueblos que quedaban el 25 de diciembre.
- Ideas guardadas, **preguntar antes de empezar cualquiera**: [H1–H30](IDEAS-FUTURAS-2026-12-25.md) y
  [F1–F100](IDEAS-FUTURAS-2026-12-10.md) (casi todas hechas).

## Trampas (cosas que ya costaron tiempo)

### Partida y presentación

- El motor resuelve la jugada entera y la animación va detrás: toda cifra que se enseñe durante la
  presentación se reconstruye con la cola pendiente (`displayedNexusHealth`).
- Un panel de navegador oculto congela animaciones CSS y 3D: activar «Reducir movimiento» o mostrar el panel.
- Las capturas del panel salen pequeñas; no sirven para juzgar detalle. `canvas.toDataURL()` sale negro;
  `gl.readPixels` dentro de `requestAnimationFrame` sí funciona (la fila 0 va abajo).
- Para ver estados pasajeros: inyectar la partida en `localStorage['cronicas-nexo-match']` y recargar.
- No liberar una geometría compartida a mitad de carga: hace desaparecer objetos.
- Las pruebas de navegador pueden fallar por lentitud con la batería entera: repetir en solitario.

### Escenarios 3D

- **Cámara** en `y 6,7, z 8,8`, muy en picado: casi no hay cielo. Lo que queda más allá de `z ≈ -11` no se
  ve. El decorado visible está entre 6 y 12 de fondo y por debajo de 4 de alto. Hacer la cuenta antes de colocar.
- El tablero es cuadrado: un anillo de decorado va por fuera de 5,2. Nunca en círculo completo (tapa al jugador).
- Clave cálida pide relleno frío (y al revés), relleno ≈ ⅓ de la clave, sol a 30–45°.
- Con ACES, pasarse de luz desatura. Con piedra clara, clave + relleno ≤ 4,3.
- `metalness` sin mapa de entorno deja negro. Rugosidad y normales en `NoColorSpace`, no en sRGB.
- En cúpulas de cielo: `v = 0` es el cénit; con `BackSide` no hace falta `scale -1`.
- La niebla empieza antes del decorado, pero sin tragárselo.

### Cartas, IA y equilibrio

- `schemas.ts`: un efecto nuevo sin registrar en la unión Zod rompe todo al cargar y `tsc` no avisa.
- Coste: Ataque + Vida ≈ 1,23 + 1,71 · coste (lo vigila `cost-yardstick.test.ts`).
- Cambiar una regla o carta hace caer a propósito la lectura (`card-reading-N`), el banco de la IA
  (`ai-regression`) y las partidas de ejemplo. Leer las diferencias; si son las buscadas,
  `npx vitest run <archivo> -u`; para las de ejemplo, otra semilla en `src/learning/sampleSeeds.ts`.
- Un comandante nuevo necesita reglas, retrato, llamada (`tools/audio/llamadas.py`) y pruebas.
- Volar solo sirve para moverse: no protege de ataques.

## Recetas

**Añadir una facción:** `FACTION_IDS` en `src/game/types.ts` y seguir los errores de `tsc`; además
`factions.ts`, `schemas.ts`, `cardLabels.ts`, `FactionSigil.tsx`, `EventEffects.tsx`, `scenarioForFaction.ts`,
`PlayPage.tsx`, sus cartas y `decks.ts`. Mazo de 50: 20 fuentes y 30 no fuentes. Subir a mano los recuentos
de `data.test.ts`, `alt-commanders.test.ts`, `engine.test.ts` y `balance-sim.test.ts`.

**Añadir un escenario:** `ScenarioId` (`store/preferences.ts`), `TERRAIN_STYLE` y su rama en `Board3D.tsx`,
`scenarioForFaction.ts`, `PlayPage.tsx` y `services/audio.ts`. Con suelo propio, además `textures.ts`,
`BoardDrift.tsx` y `terrain/`. El eco de audio, por debajo de 0,5.

## Notas recientes (la más nueva arriba)

### 31 de diciembre de 2026, Claude: el 3D y el gato, aparcados

- Decisión del propietario: olvidar los modelos 3D y el gato guerrero. Fuera de `TAREAS.md`.
- Sus archivos locales siguen sin borrar (`src/battle/pruebas/`, dos líneas en `Board3D.tsx`, `buzon/`). No se suben.
- Esta carpeta va dos entregas por detrás de `origin/main` (`5c4c364f`) y tiene un commit sin subir (`9889028f`, láminas del bestiario).
  Actualizarla espera el visto bueno del propietario.

### 29 de diciembre de 2026, Claude: tablero más grande, probado y retirado

- Se probó en local acercar la cámara (tablero un 40 % mayor, Vida del Nexo rival a un lado). El propietario pidió dejarlo como estaba:
  se deshizo entero y nunca se publicó. No queda nada pendiente de esto.

### 29 de diciembre de 2026, Claude: la batalla comparada con otros juegos de GitHub

- Leídos por dentro: [Duelyst](https://github.com/open-duelyst/duelyst) (el más parecido; licencia CC0), [not-duelyst](https://github.com/Darialyphia/not-duelyst)
  (sin licencia: no copiar nada), [RosettaStone](https://github.com/utilForever/RosettaStone) y, por encima, Forge, XMage y boardgame.io.
- La base coincide: motor separado del dibujo, turnos por acciones, contragolpe cuerpo a cuerpo e IA que simula jugadas.
- Medido con 200 partidas IA contra IA (Difícil): mediana de 28 turnos (14 por bando), primer combate en el 8, primer golpe al Nexo
  en el 13; quien empieza gana el 52 %; 1 partida sin acabar.
- **Fallo encontrado, sin arreglar:** la previsión de ataque se equivoca sobre quién muere en 25 de 4.374 ataques (0,6 %, sin contar al
  Esqueleto Guerrero, que resucita). `previewAttackPiece` rehace el cálculo aparte y no cuenta: el Escudo de Gesta de los Campeones
  del Alba al matar, el Petardazo al morir, la bomba del Lanzabombas ni el disparo previo del Artillero de la Bruma.
- **Orden desigual:** ese Escudo del Alba llega antes del contragolpe; la curación de Colosos, después. Decidir una regla única.
- Solo documentos; código sin tocar, sin commit ni publicación. `game-design.md` está viejo (habla de tablero 5 × 5).

### 28 de diciembre de 2026, Claude: encargos de arte de Licántropos y Genios

- [Licántropos](ENCARGO-ARTE-LICANTROPOS.md) (48 láminas, unidades con forma de bestia) y
  [Genios](ENCARGO-ARTE-GENIOS.md) (33), más marco, Esencia, emblema, mapa, escenario, suelo y 3D opcional.
- Los nombres de archivo de los encargos serán los `id` de las cartas. Al programar, usar esos.
- Las reglas y números de las cartas están sin escribir. Sin commit ni publicación.

### 28 de diciembre de 2026, Claude: elegidos los pueblos 29 y 30

- El propietario elige **Licántropos** y **Genios** para cerrar en 30 pueblos.
- [Diseño](DISENO-LICANTROPOS-Y-GENIOS.md) **aprobado**. Primero Licántropos, después Genios. Sin empezar.
- Solo documentos; nada de código, sin pruebas, sin commit ni publicación.

### 27 de diciembre de 2026, Claude: imágenes de Codex integradas, SIN PUBLICAR (pausado)

- Commit `9889028f`: bestiario abierto y láminas verticales. Pasaron estilo, compilación y 3.949 unitarias.
- Pruebas en navegador paradas a petición del propietario (iba a jugar). Falta: repetirlas enteras sobre una copia limpia
  con `node_modules` copiado (no enlazado), en `scratchpad/pub2`, y subir a `origin main`.

### 27 de diciembre de 2026, Claude: subidos los 6 cambios pendientes

- `a733d6c4` en `origin/main` (Sacrificio a elegir, panel de decisión, equilibrio, guías, aviso de coste).
- Pruebas sobre copia limpia: estilo, compilación y 3.948 unitarias; en navegador 298 en verde (264 y las 34 repetidas) y 237 omitidas.
  Las 34 fallaron la primera vez porque la copia de pruebas compartía `node_modules` por un enlace.
- Documentos y prueba del gato siguen sin commit.

### 27 de diciembre de 2026, Claude: Codex terminó las imágenes

- Oso y monolito rehechos bien y 61 láminas verticales a 1024×1536 (revisadas a la vista). En su copia, sin commit ni juntar.
- Publicación: en las pruebas de navegador hay fallos de «carga limpia» por la copia de pruebas (tipografías bloqueadas); repetir antes de publicar.

### 27 de diciembre de 2026, Claude: carpeta de pruebas

- `Desktop/Pruebascongeminiycodex`: copia entera de esta carpeta para que Gemini y Codex prueben (figuras 3D y otras ideas).
  Sin remotos: no publica. Sus pruebas se apuntan allí en `docs/PRUEBAS.md`; aquí solo entra lo que el propietario elija.

### 27 de diciembre de 2026, Claude: primera entrega de imágenes de Codex

- En su copia, sin commit y sin juntar: 22 láminas del bestiario (20 valen; rehacer 2) y 1 lámina grande. Faltan 61.
- Publicación de los 6 cambios pendientes: en pruebas, sobre una copia limpia.

### 27 de diciembre de 2026, Claude: copia de seguridad privada

- En https://github.com/sefiro888/cronicas-nexo-copia-2026-12-27 (privado, acciones desactivadas): foto de este día, con la
  prueba del gato y los documentos sin guardar aquí. **No trabajar ni subir nada allí**: es solo para recuperar.
- No incluye lo que Git ignora (`tools/local`, `tools/art-inbox`, obstáculos no publicados, `buzon/` descargado).

### 27 de diciembre de 2026, Claude: apuntar cada paso es obligatorio

- Decisión del propietario, escrita en `AGENTS.md` («La regla que no se salta»). Solo documentos; sin guardar en Git.

### 27 de diciembre de 2026, Claude: relevo entre IA y diario aligerado

- Decisión del propietario: cualquier IA trabaja en esta carpeta, por turnos. Creados `AGENTS.md` unificado,
  `TAREAS.md`, `buzon/` y `GEMINI.md`. La copia `Desktop/Cronicas-Nexo-CODEX` quedó atrasada: no usarla.
- Diario recortado a esta portada; el anterior está entero en `historia/`. Solo documentos; sin pruebas.

### 27 de diciembre de 2026, Claude: prueba del gato guerrero en 3D (SOLO LOCAL, NO SUBIR)

- En las afueras (patrulla y reacciona) y sobre una casilla. Pendiente de la opinión del propietario.
- Sin commit: `src/battle/pruebas/GatoPrueba.tsx`, dos líneas en `Board3D.tsx` y
  `public/assets/pruebas/gato.glb` (excluido de Git). Ficha en `buzon/gato-guerrero/`.
- Falta autor y licencia del modelo: sin eso no se publica. Probado: tipos, estilo y navegador.

### 26 y 27 de diciembre de 2026, Claude

- Equilibrio cerrado. Hatzegopteryx ya no ataca a cualquier distancia. En el Quinto Sol se elige el
  sacrificio. El aviso dice cuánta Esencia pagó cada figura. Detalle en `git log`.
