# Estado del proyecto

Portada corta y útil. **Mantenla por debajo de unas 200 líneas**: al añadir una
nota, pasa las antiguas a [historia/](historia/DIARIO-HASTA-2026-12-27.md) y deja
aquí solo lo que siga importando.

- Normas y decisiones del propietario: [AGENTS.md](../AGENTS.md)
- Qué falta y quién lo hace: [TAREAS.md](TAREAS.md)
- Historia: [enero de 2027](historia/NOTAS-2027-01.md), [26 a 31 de diciembre](historia/NOTAS-2026-12-26-A-31.md) y [todo lo anterior](historia/DIARIO-HASTA-2026-12-27.md)

## Cómo está hoy

- Juego publicado en https://sefiro888.github.io/cronica-de-claude/ (cada subida a `origin main` publica).
- 30 pueblos, 60 comandantes, 1.492 cartas y 30 mazos iniciales de 50. Escaramuza, Torre, Liga, duelo por internet, sobres y álbum.
- **Combate:** seis criaturas por bando y comandante aparte. Mueve una casilla y comparte Vida con el Nexo; mientras está fuera, el
  Nexo vacío es inmune. Entrar o salir gasta movimiento y no cura. Estandarte: +1 de Ataque al primer ataque del turno de una aliada pegada.
- **Defensa:** solo se contraataca por delante y diagonales delanteras, siempre mirando al rival.
- **Cartas:** mano inicial de 10 y una por turno. Acabar el turno sin cartas da cinco, dos veces como máximo.
- **Genios:** tres Deseos que se gastan y recuperan. **Licántropos:** se transforman al empezar su turno si están heridos.
- **Atlas:** un solo mapa con los treinta pueblos (`public/assets/scenarios/atlas-organico-30.webp`).
- **Equilibrio (1 de enero, con el comandante en la mesa, 6.000 partidas de la IA):** 14 de 30 pueblos entre 40 y 60 %. Arriba Kalevala 81, Plaga 73
  y Sombra 72; abajo Proscritos 25, Goblins 27 y Corsarios 29. Sin ajustar. Las mediciones de diciembre iban sin comandante: ya no valen.
- Duelo por internet: Supabase gratuito, proyecto `cronica-de-claude`. Se pausa tras una semana sin uso.
  El proyecto «proyecto nexo» es de otro juego: no tocarlo.
- **Efectos:** cada ataque y hechizo se ve como lo que es, con la versión de su pueblo, en la mesa y en grande. Cada pueblo entra en la mesa con su
  propia escena y tiene su hechizo estrella; tres barren la mesa entera. Para verlos: `/efectos` en desarrollo.
- **Golpes:** nada brota de la losa. Sale la cifra con un sello que dibuja lo que ha pegado (espada, zarpa, cuernos, bala, rayo…), pintados en `damageArt.ts`.
- **Sin internet:** Ajustes → «Jugar sin internet» guarda el juego entero en el aparato (379 MB) para jugar contra la IA sin conexión.
- **Letra:** ninguna de la interfaz baja de 12 px, y «Tamaño de texto de la interfaz» agranda de verdad el menú, las páginas y la batalla.
- **Habilidades con nombre:** 29, además de las palabras clave. Se buscan en el Glosario y se filtran en la Galería.
- **Comandantes:** si se atacan entre ellos, +2 los dos. **Con Licántropos en la mesa**, cada seis turnos hay Luna llena.
- **Código de las reglas:** `src/game/engine.ts` es la puerta; cada tema vive en `src/game/rules/`.
- Último publicado: 2 de enero de 2027, con su permiso, todo lo de las notas de abajo. Lo que falte: `git log origin/main..HEAD`.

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
- **La letra que se escribe no es la que se ve:** al compilar, `vite/readableText.ts` sube todo tamaño menor de 13 px (9 → 12, 11 → 12,5) y lo ata al ajuste
  del jugador. Para un tamaño exacto: `calc(12px * var(--text-scale, 1))`. Nunca `fontSize` dentro del `.tsx`. Si se toca la regla, reiniciar Vite.
- Una animación de `transform` con `both` encierra los diálogos `position: fixed` que tenga dentro y la cabecera los tapa: usar `backwards`.
- Un panel de navegador oculto congela animaciones CSS y 3D: activar «Reducir movimiento» o mostrar el panel.
- Las capturas del panel salen pequeñas; no sirven para juzgar detalle. `canvas.toDataURL()` sale negro;
  `gl.readPixels` dentro de `requestAnimationFrame` sí funciona (la fila 0 va abajo).
- Para ver estados pasajeros: inyectar la partida en `localStorage['cronicas-nexo-match']` y recargar.
- No liberar una geometría compartida a mitad de carga: hace desaparecer objetos.
- Las pruebas de navegador pueden fallar por lentitud con la batería entera: repetir en solitario. Si fallan igual, probar con un servidor recién
  arrancado: tras editar código, importar `/src/store/match.ts` a secas abre otra partida, no la de la pantalla (usar `matchStoreUrl`).

- **Sin conexión, un archivo que falte rompe la partida entera** (el fondo del escenario lanza un error). Una carpeta nueva en `public/assets` tiene que
  entrar en `KEPT` (`vite/offlineList.ts`); lo vigila su prueba. Para comprobarlo de verdad: compilar y cortar la red, porque en desarrollo no hay trabajador.

### Escenarios 3D

- **La mesa aclara lo muy brillante** (revelado ACES): un naranja de lava con algo de verde sale color crema. Bajar el verde, no el brillo.
- **Por las juntas de las losas se ve lo que hay debajo:** lo que suba del suelo fuera de su casilla se recorta en `arrivalMatter.ts` (`vCell`).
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
- Una carta nueva con una de las frases de `namedAbilities.ts` recibe su nombre sola: escribir la regla sin él, en `cards.ts`, y no extrañarse al verlo.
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

### 2 de enero de 2027, Claude: los golpes ya no levantan el suelo, cifras nuevas y jugar sin internet (publicado el 2 de enero)

- **Golpes (lo pidió él):** al recibir daño salían de la losa polvo, grietas, charcos, cristales, un cráter y el mismo aro de pueblo que al entrar una
  carta, y parecía que llegaba otra. Fuera todo eso: lo que pasa, pasa sobre la carta (`hitScenes.ts`, `matterScenes.ts`, `traitScenes.ts`). La firma del
  pueblo (`FactionSignature`) queda solo para entrar y morir, y `BattleScars` ya no marca la losa con un golpe.
- **Cifra y símbolo:** se pintan en lienzo (`damageArt.ts`): 29 sellos de esmalte con el arma o el elemento que se ha visto pegar y una cifra de metal a
  juego. La de antes, con letra de la página, salía negra en el veneno y borrosa en el hielo. El contraataque sale al costado de su carta para no montarse
  con el golpe. Para verlos juntos: `node tools/local/hoja-sellos.mjs salida.png` con el servidor en 4191.
- **Sin internet:** se iba de viaje en avión y quería jugar en la tablet. Sin conexión, abrir un escenario nunca visto rompía la partida. Ahora hay un
  botón en Ajustes que lo guarda todo (`OfflineSection.tsx`, `offlineCopy.ts`, `vite/offlineList.ts`), y la letra propia también se guarda al instalar.
  Probado cortando la red: portada, siete páginas y cuatro partidas sin un solo archivo que falte. En una tablet de verdad no se ha probado, y «solo para
  PC» sigue en pie: no se adapta nada a pantallas táctiles.
- **Visto en la web ya publicada:** en la primera visita el guardado se cortaba siempre (empezaba antes de que el trabajador atendiera la página; en
  local iba tan seguido que no se notaba). Ahora espera y reintenta. Esto se prueba en la web de verdad, no solo en `dist`.
- **Un tirón menos:** el primer golpe en grande pedía un programa a la gráfica en mitad del choque; ya entra en el ensayo (`duelShadeWarmup`).
- Probado, con todo lo de las notas de hoy junto: 4.501 pruebas unitarias, tipos, estilo, compilación (987,5 MB, el límite es 1.000), la batería
  entera del navegador y una partida real por internet con revancha. Queda que él diga qué le parecen los golpes nuevos.

### 2 de enero de 2027, Claude: hechizos contra enemigos, índice en Ajustes y cartas más claras (publicado el 2 de enero)

Son los números 10, 20 y 26 que pidió.

- **Hechizos:** once decían «una unidad enemiga» y dejaban señalar a una tuya (diez que congelan y «Cazadores tras la Niebla»). Ya solo se iluminan las
  enemigas. En los datos, `freeze` lleva ahora `target: 'enemy-piece'`. «Prisión Glacial» dice «una unidad» a secas y sigue valiendo para todas.
- **Ajustes:** índice fijo a la izquierda con sus partes (`SettingsIndex.tsx`). Marca en cuál estás y baja hasta la que pulses.
- **Nombres:** el «Portador del Gran Escudo» de los Minotauros pasa a ser «Portaescudo del Laberinto», y la «Esencia de Ámbar» de Kalevala, «Esencia de los
  Lagos». Los números internos no cambian: los mazos y colecciones guardados siguen valiendo.
- **Textos:** 24 cartas pasaban de 200 letras (23 licántropos y «La estrella que cae»). Dicen lo mismo en unas 130–180.
- Probado: las 4.490 pruebas unitarias salvo tres «fotos» de lectura que guardaban los nombres y textos viejos, ya al día y repetidas; tipos, estilo y el
  índice a los tres tamaños.
- `cardClarity.test.ts` vigila las tres cosas para las cartas que vengan, y `e2e/ajustes-indice.spec.ts`, el índice.

### 2 de enero de 2027, Claude: las reglas del juego, en piezas (publicado el 2 de enero)

- `src/game/engine.ts` tenía 6.200 líneas. Ahora es solo la puerta (46 líneas, con la lista de qué hay en cada sitio) y las reglas están en 22 archivos por
  temas dentro de `src/game/rules/`: daño, combate, hechizos, turno… **No cambia nada de lo que hace:** el código se movió tal cual.
- **Cómo se ha comprobado:** 924 partidas enteras (unas 174.000 jugadas, todas las cartas, las reglas opcionales y los ocho tableros) jugadas con el
  archivo viejo y con el nuevo: idénticas paso a paso.
- **Norma al tocarlas:** cada pieza se apoya solo en las de abajo. Lo vigila `rules/layers.test.ts`; si falla, la función va en otra pieza, no se añade la
  flecha al revés. Desde fuera de `rules/` se sigue pidiendo todo a `engine.ts`.

### 2 de enero de 2027, Claude: el primer clic y los restos (publicado el 2 de enero)

- **Primer clic:** el juego se paraba casi medio segundo al tocar algo por primera vez, aunque estuviera en silencio. Era el navegador encendiendo los
  altavoces. Ahora, en silencio no se enciende nada, y con sonido se hace mientras carga y sin parar la imagen (`prepareAudio` en `audio.ts`). Medido:
  de 640 a 125 ms. Quien necesite el motor de sonido desde React, que use `whenAudioReady`: pedirlo directamente vuelve a parar la pantalla.
- **Restos:** borrados el tablero pintado de Goblins (dibujo y reglas), la imagen de prueba del Sabueso (2,5 MB), la lámina de ese tablero (1,8 MB) y los
  estilos que nadie usaba en ocho pantallas. Las dos imágenes están guardadas en `tools/local/retirado/`. Una partida vieja de aquel tablero sigue
  abriéndose en el normal.
- Probado: 4.467 pruebas bien y 12 omitidas, tipos y lint.

### 2 de enero de 2027, Claude: la arena y el fuego del Vacío; con esto, los 25 efectos marcados (publicado el 2 de enero)

- **Qué:** la arena era confeti dorado y el fuego del Vacío, humo violeta. Ahora la arena es una tormenta que barre, envuelve la carta y deja un montón a sus
  pies; y el fuego, lenguas violetas que abren una grieta con estrellas que se lo traga todo. La quemadura que deja en la mesa también es violeta.
- **Dónde:** `matterScenes.ts` (qué se ve) y `MatterStrike.tsx` (cuándo y dónde: mesa o cartas grandes). Lo que no tiene escena sigue con `ElementStrike`.
  El encuadre sobre las cartas grandes es `DuelFrame.tsx`, compartido con las habilidades.
- **Vídeo de los 25, antes y ahora:** `tools/local/muestras/efectos-antes-y-ahora.mp4` (no va a Git). Se le ha enseñado el 2 de enero.
- Probado: vistos también en tableros oscuros, `src/battle` entero (645 pruebas), tipos y lint.

### 2 de enero de 2027, Claude: los nueve hechizos marcados, rehechos (publicado el 2 de enero)

- **Qué:** curar, proteger, dar fuerza, poner en marcha, esconder en la niebla y robar; y los cohetes, el peaje contra el Nexo y el empujón del
  agua. Antes eran una columna blanca y unos aros, iguales para todos. Cada pueblo pone lo suyo: hojas, monedas, peces, escudos, losas con runas.
- **Dónde:** dibujos en `aidScenes.ts`; qué sale y sobre quién, leído de lo que la carta cambió de verdad, en `aidFx.ts`; se monta en `AidMoments`
  (`Moments.tsx`). Lo usan 275 conjuros y poderes. Los emblemáticos y los que barren la mesa siguen con lo suyo: no los marcó.
- **También:** la carta que empuja la Marea viaja con su ola (antes ya estaba en el sitio nuevo cuando la ola salía) y las que se roban salen del
  Nexo con el dorso de su propio mazo (`deckBack.ts`). Borrado `SpellStyles.tsx`, que era lo viejo.
- Probado: vídeo de los nueve, `src/battle` entero (639 pruebas), tipos y lint.

### 2 de enero de 2027, Claude: golpes y habilidades, rehechos (publicado el 2 de enero)

- **Por qué:** los marcó «mejorar» en la página de efectos: «que impresione verlo no por tamaño si no por estética».
- **Golpes:** físico, fuego, hielo, veneno, sombra, arcano y el que no hace daño tienen su escena (`hitScenes.ts`), con cifras de metal y un
  dibujo por tipo. El color lo decide **la carta que pega**, no su pueblo (`damageKind`).
- **Habilidades:** Perforar, Vínculo, Aturdir, Guardia, Escudo, Golpe veloz e Impulso (`traitScenes.ts`). Se ven en grande sobre las cartas del
  duelo (`StrikeStage`) y a la vez en la mesa. Golpe veloz solo sale el turno en que la carta entra, que es cuando sirve.
- **Cómo:** `Moments.tsx` monta estas escenas cortas con las piezas de las entradas y fuera de la cola de sucesos; `traitFx.ts` decide cuáles salen.
- Probado: vídeo de las catorce, pruebas nuevas (`moments.test.ts`), tipos y lint.

### 2 de enero de 2027, Claude: el tráiler, aparcado con un borrador hecho (publicado el 2 de enero)

Lo pide el propietario: gastaba mucho y él tiene que preparar más vídeos. Le mandé una muestra de 1 min 36 s con música
nueva (`tools/local/muestras/trailer-muestra-2-enero.mp4`). **No seguir hasta que deje sus vídeos** en
`tools/local/gemini/tanda-2/`. Para retomarlo está casi todo hecho en `tools/local/cine/` (no se guarda en Git): tomas del
juego, portada, sala, clips y `musica.wav`. Faltan los cuatro portales entre tableros (`UMBRAL=<ilustración> CINE=<cine>
blender -b -P tools/intro/templo.py -- umbral <salida>`, unos 8 s por fotograma), sus vídeos, montar
(`node tools/intro/montaje.mjs tools/local/cine`), pasarlo a los dos tamaños (`codifica.py`) y cambiar
`public/assets/intro/nexo-1080.mp4` y `nexo-ligera.mp4`. El guion de la muestra es `tools/local/cine/guion-muestra.json`.

### 2 de enero de 2027, Claude: las gemas de Esencia parecen piedras (publicado el 2 de enero)

Los cristales de Esencia de la mesa eran
conos lisos: ahora son gemas talladas de 36 caras con luz por dentro (`essenceGem.ts`). Las motas del aire y la lluvia se veían como cuadraditos:
llevan un dibujo redondo y suave. Probado: pruebas de mesa, tipos y lint; visto en Fimbul, Vacío, Olimpo y Ciudadela.
