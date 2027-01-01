# Estado del proyecto

Portada corta y útil. **Mantenla por debajo de unas 200 líneas**: al añadir una
nota, pasa las antiguas a [historia/](historia/DIARIO-HASTA-2026-12-27.md) y deja
aquí solo lo que siga importando.

- Normas y decisiones del propietario: [AGENTS.md](../AGENTS.md)
- Qué falta y quién lo hace: [TAREAS.md](TAREAS.md)
- Historia completa: [DIARIO-HASTA-2026-12-27.md](historia/DIARIO-HASTA-2026-12-27.md)

## Cómo está hoy

- Juego publicado en https://sefiro888.github.io/cronica-de-claude/ (cada subida a `origin main` publica).
- 30 pueblos, 60 comandantes, 1.492 cartas y 30 mazos iniciales de 50. Escaramuza, Torre, Liga, duelo por internet, sobres y álbum.
- **Combate:** seis criaturas por bando y comandante aparte. Mueve una casilla y comparte Vida con el Nexo; mientras está fuera, el
  Nexo vacío es inmune. Entrar o salir gasta movimiento y no cura. Estandarte: +1 de Ataque al primer ataque del turno de una aliada pegada.
- **Defensa:** solo se contraataca por delante y diagonales delanteras, siempre mirando al rival.
- **Cartas:** mano inicial de 10 y una por turno. Acabar el turno sin cartas da cinco, dos veces como máximo.
- **Genios:** tres Deseos que se gastan y recuperan. **Licántropos:** se transforman al empezar su turno si están heridos.
- **Atlas:** un solo mapa con los treinta pueblos (`public/assets/scenarios/atlas-organico-30.webp`).
- **Equilibrio con las reglas nuevas:** sin ajustar. 19 de 30 pueblos entre 40 y 60 % (31 de diciembre, 6.000 partidas de la IA).
  Sombra gana el 83 % y Genios el 31 %. El cierre del 26 de diciembre ya no vale.
- Duelo por internet: Supabase gratuito, proyecto `cronica-de-claude`. Se pausa tras una semana sin uso.
  El proyecto «proyecto nexo» es de otro juego: no tocarlo.
- **Comandantes:** si se atacan entre ellos, +2 los dos. **Con Licántropos en la mesa**, cada seis turnos hay Luna llena.
- Último publicado: `5c4c364f` (31 de diciembre). Lo que falte: `git log origin/main..HEAD`.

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

### 1 de enero de 2027, Claude: ocho mejoras que eligió el propietario (en local, sin publicar)

- **H21 Heraldo de la Liga** (`src/league/herald.ts`, `pages/league/LeagueHerald`): periódico tras cada jornada.
- **I6 Heridas** (`pages/battle/wounds.ts`): el retrato se gasta por cuartos de Vida. **I14 Pasaporte** (`progress/passport.ts`, en el Álbum).
- **I12 Rendirse con honor** (`game/concede.ts`): desde el turno 8, con la mitad de Vida o menos y por detrás: 15 Esquirlas y un consejo.
- **I3 Duelo de comandantes:** si se atacan entre sí, los dos golpean con +2 (`LEADER_DUEL_BONUS`) y salen en una escena propia.
- **I7 Luna llena** (`game/fullMoon.ts`): solo si hay Licántropos. Noche en los turnos 6-7, 12-13…; los lobos se transforman y el otro
  pueblo cura 2 a su Nexo. Por eso cambiaron dos instantáneas de `ai-regression` (enanos y licántropos).
- **H11 Revancha con los mazos cambiados:** contra la IA y en sala (ahí, solo si lo piden los dos). **H12 Serie de tres mazos** en `/serie`
  (`series/trio.ts`), contra la IA; se entra desde Jugar. **Falta** la serie entre dos personas: habría que meterla en la sala.
- Una partida pactada lleva `match.arranged`; sin esa marca, «Jugar» la ve distinta de lo elegido y la sustituye.
- Los números (+2, 15 Esquirlas, turno 8, +2 de Vida) los puso Claude: el propietario aún no los ha probado.
- Arreglado de paso: los 30 pueblos no cabían en la primera pantalla de Jugar (ahora quince por fila) y dos pruebas de navegador viejas.

### 31 de diciembre de 2026, Claude: premio por matar, aviso de ataque y medición de los 30 pueblos

- **Regla nueva (la eligió el propietario):** lo que gana una unidad por matar (Gesta, Depredar, Saqueo, «cuando destruye…») llega
  después del contragolpe y solo si sigue en pie. Trofeos, Infamia y comandantes son del bando y no cambian.
- **Aviso de ataque arreglado:** `previewAttackPiece` ensaya el choque con `clash`, el mismo que lo resuelve. 0 fallos en 8.162 ataques
  de partidas (antes, 25 en 4.374). No adelanta lo que sale al azar. Pruebas en `killRewards.test.ts`.
- Guía y glosario corregidos: la defensora solo responde por delante.
- **Equilibrio, 6.000 partidas de la IA contra sí misma** (400 por pueblo, ±2,5 puntos, mazos iniciales, ninguna atascada, 22 turnos de
  media): 19 de 30 pueblos entre 40 y 60 %. Arriba: Sombra 83, Colosos 70, Furia 69, Minotauros 67, Plaga 66 (Kessra 80), Grillete 62.
  Abajo: Genios 31, Tercios 32, Quinto Sol 34, Arcano 38, Goblins 39. **No se ha tocado ninguna carta**: falta decidir con el propietario.

### 31 de diciembre de 2026, Claude: esta carpeta, al día con la entrega de Codex

- Unidas la entrega publicada (`5c4c364f`) y lo que había aquí sin subir: láminas del bestiario y láminas verticales (`9889028f`), y las
  normas y notas ordenadas. En el juego no chocó nada; solo AGENTS, este estado y TAREAS, juntados a mano.
- Respaldo de cómo estaba todo: rama local `respaldo-antes-de-actualizar-2026-12-31`. No subirla.
- Decisión del propietario: olvidar los modelos 3D y el gato. Quitado del juego; sus archivos, en `buzon/gato-guerrero/`, fuera de Git.
- Comprobado ya unido: 4.109 pruebas y 12 omitidas, compilación y estilo correctos, y 16 de navegador (bestiario, Atlas, partida,
  cámara y ventana pequeña). No se ha repetido la batería entera de navegador: hacerlo antes de publicar.
- Guardado en local, **sin publicar**: hace falta su permiso.

### 31 de diciembre de 2026, Codex: Genios, Licántropos, IA y Atlas (publicado)

Cambios principales: src/game/geniosLicantropos*, aiObjective.ts, aiGenios.ts, IA/mazos, selección/colección, escenarios y WorldAtlas; arte final en public/assets. Tutorial y reglas explican el combate actual. Generadores originales de Nexos/llamadas incluidos. Maestros de Blender e imágenes alternativas siguen en la copia de pruebas del propietario, fuera de esta entrega.

La IA valoraba el Nexo vacío cuando el comandante estaba desplegado y contaba dos veces su Vida; ahora elige el objetivo real. También evita gastar Deseo de Poder e Impulso sin utilidad. Nueve regresiones nuevas.

Simulación comparativa: 116 enfrentamientos con semillas compartidas. Cortes al turno 120: 47 antes, cero después; mediana 82,5→31 turnos. Genios: 31 victorias/68 partidas en los grupos donde fue el bando evaluado. No demuestra equilibrio perfecto: falta valoración humana y ampliar muestras por rival. No se abarataron criaturas.

Verificación de la copia de pruebas: 4111 pruebas aprobadas y 12 omitidas, build/lint correctos y comprobaciones de navegador a 1920×1080, 1366×768 y 975×810. La entrega selectiva pasó 4108 pruebas/12 omitidas, build/lint y 32 comprobaciones de navegador (29 producción y tres internas de desarrollo); resultados en PRUEBAS.md. Las tres pruebas locales adicionales pertenecen a prototipos excluidos de la entrega.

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
