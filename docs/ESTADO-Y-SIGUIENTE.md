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
- **Letra:** ninguna de la interfaz baja de 12 px, y «Tamaño de texto de la interfaz» agranda de verdad el menú, las páginas y la batalla.
- **Habilidades con nombre:** 29, además de las palabras clave. Se buscan en el Glosario y se filtran en la Galería.
- **Comandantes:** si se atacan entre ellos, +2 los dos. **Con Licántropos en la mesa**, cada seis turnos hay Luna llena.
- Último publicado: `2420d203` (1 de enero, con su permiso). Lo que falte: `git log origin/main..HEAD`.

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

### 2 de enero de 2027, Claude: el primer clic y los restos (guardado en local, sin publicar)

- **Primer clic:** el juego se paraba casi medio segundo al tocar algo por primera vez, aunque estuviera en silencio. Era el navegador encendiendo los
  altavoces. Ahora, en silencio no se enciende nada, y con sonido se hace mientras carga y sin parar la imagen (`prepareAudio` en `audio.ts`). Medido:
  de 640 a 125 ms. Quien necesite el motor de sonido desde React, que use `whenAudioReady`: pedirlo directamente vuelve a parar la pantalla.
- **Restos:** borrados el tablero pintado de Goblins (dibujo y reglas), la imagen de prueba del Sabueso (2,5 MB), la lámina de ese tablero (1,8 MB) y los
  estilos que nadie usaba en ocho pantallas. Las dos imágenes están guardadas en `tools/local/retirado/`. Una partida vieja de aquel tablero sigue
  abriéndose en el normal.
- Probado: 4.467 pruebas bien y 12 omitidas, tipos y lint. Falta la batería del navegador.

### 2 de enero de 2027, Claude: la arena y el fuego del Vacío; con esto, los 25 efectos marcados (guardado en local, sin publicar)

- **Qué:** la arena era confeti dorado y el fuego del Vacío, humo violeta. Ahora la arena es una tormenta que barre, envuelve la carta y deja un montón a sus
  pies; y el fuego, lenguas violetas que abren una grieta con estrellas que se lo traga todo. La quemadura que deja en la mesa también es violeta.
- **Dónde:** `matterScenes.ts` (qué se ve) y `MatterStrike.tsx` (cuándo y dónde: mesa o cartas grandes). Lo que no tiene escena sigue con `ElementStrike`.
  El encuadre sobre las cartas grandes es `DuelFrame.tsx`, compartido con las habilidades.
- **Vídeo de los 25, antes y ahora:** `tools/local/muestras/efectos-antes-y-ahora.mp4` (no va a Git). Se le ha enseñado el 2 de enero.
- Probado: vistos también en tableros oscuros, `src/battle` entero (645 pruebas), tipos y lint. Falta la batería del navegador.

### 2 de enero de 2027, Claude: los nueve hechizos marcados, rehechos (guardado en local, sin publicar)

- **Qué:** curar, proteger, dar fuerza, poner en marcha, esconder en la niebla y robar; y los cohetes, el peaje contra el Nexo y el empujón del
  agua. Antes eran una columna blanca y unos aros, iguales para todos. Cada pueblo pone lo suyo: hojas, monedas, peces, escudos, losas con runas.
- **Dónde:** dibujos en `aidScenes.ts`; qué sale y sobre quién, leído de lo que la carta cambió de verdad, en `aidFx.ts`; se monta en `AidMoments`
  (`Moments.tsx`). Lo usan 275 conjuros y poderes. Los emblemáticos y los que barren la mesa siguen con lo suyo: no los marcó.
- **También:** la carta que empuja la Marea viaja con su ola (antes ya estaba en el sitio nuevo cuando la ola salía) y las que se roban salen del
  Nexo con el dorso de su propio mazo (`deckBack.ts`). Borrado `SpellStyles.tsx`, que era lo viejo.
- Probado: vídeo de los nueve, `src/battle` entero (639 pruebas), tipos y lint. Falta la batería del navegador.

### 2 de enero de 2027, Claude: golpes y habilidades, rehechos (guardado en local, sin publicar)

- **Por qué:** los marcó «mejorar» en la página de efectos: «que impresione verlo no por tamaño si no por estética».
- **Golpes:** físico, fuego, hielo, veneno, sombra, arcano y el que no hace daño tienen su escena (`hitScenes.ts`), con cifras de metal y un
  dibujo por tipo. El color lo decide **la carta que pega**, no su pueblo (`damageKind`).
- **Habilidades:** Perforar, Vínculo, Aturdir, Guardia, Escudo, Golpe veloz e Impulso (`traitScenes.ts`). Se ven en grande sobre las cartas del
  duelo (`StrikeStage`) y a la vez en la mesa. Golpe veloz solo sale el turno en que la carta entra, que es cuando sirve.
- **Cómo:** `Moments.tsx` monta estas escenas cortas con las piezas de las entradas y fuera de la cola de sucesos; `traitFx.ts` decide cuáles salen.
- Probado: vídeo de las catorce, pruebas nuevas (`moments.test.ts`), tipos y lint. Falta la batería del navegador y el resto de los 25 efectos.

### 2 de enero de 2027, Claude: el tráiler, aparcado con un borrador hecho (guardado en local, sin publicar)

Lo pide el propietario: gastaba mucho y él tiene que preparar más vídeos. Le mandé una muestra de 1 min 36 s con música
nueva (`tools/local/muestras/trailer-muestra-2-enero.mp4`). **No seguir hasta que deje sus vídeos** en
`tools/local/gemini/tanda-2/`. Para retomarlo está casi todo hecho en `tools/local/cine/` (no se guarda en Git): tomas del
juego, portada, sala, clips y `musica.wav`. Faltan los cuatro portales entre tableros (`UMBRAL=<ilustración> CINE=<cine>
blender -b -P tools/intro/templo.py -- umbral <salida>`, unos 8 s por fotograma), sus vídeos, montar
(`node tools/intro/montaje.mjs tools/local/cine`), pasarlo a los dos tamaños (`codifica.py`) y cambiar
`public/assets/intro/nexo-1080.mp4` y `nexo-ligera.mp4`. El guion de la muestra es `tools/local/cine/guion-muestra.json`.

### 2 de enero de 2027, Claude: las gemas de Esencia parecen piedras (guardado en local, sin publicar)

Los cristales de Esencia de la mesa eran
conos lisos: ahora son gemas talladas de 36 caras con luz por dentro (`essenceGem.ts`). Las motas del aire y la lluvia se veían como cuadraditos:
llevan un dibujo redondo y suave. Probado: pruebas de mesa, tipos y lint; visto en Fimbul, Vacío, Olimpo y Ciudadela. **En local, sin publicar.**

### 1 de enero de 2027, Claude: los tres hechizos que barren la mesa (guardado en local, sin publicar)

- **Por qué:** lo marcó en el análisis: Fimbul, Jade y Marea no tenían su momento grande. Ya lo tienen los treinta pueblos. Vio los vídeos y le gustaron.
- **Qué se ve:** «Marea Viva» levanta una ola que cruza la mesa y rompe al fondo; «Inundación del Río» trae un torrente de barro con un dragón que pasa
  enroscándose por cada enemigo herido; «Invierno de Fimbul», una ventisca que deja nieve y hielo y se deshiela a manchas. Salen del lado de quien los
  lanza, duran el doble que un hechizo normal, la cámara retumba flojo y cada uno tiene su sonido. Las cartas no cambian.
- **Dónde está:** la lista, en `SPECTACLE_SPELLS` (`emblematicSpells.ts`); qué sale y cuándo, en `spectacles.ts`; las formas, en `spectacleModels.ts`;
  `SpellSpectacle.tsx` lo pinta con las mismas piezas que las entradas. Para añadir otro: su línea en la lista y su escena en `SPECTACLES`.
- **Con «Reducir movimiento»** no sale la escena: se queda el sello quieto de siempre.
- **De paso:** el grito de las raras y míticas («¡La ceniza recordará mi nombre!») tapaba la entrada y su segunda línea quedaba bajo las cifras; ahora espera a
  que la criatura aterrice y sale por encima de la carta (`Epitaphs.tsx`). Y la columna de
  luz del Nexo, que sobre la nieve se veía como una franja de bordes duros, se apaga por los cantos.
- **Grabar vídeos del juego:** hay muestras en `tools/local/muestras/` (no va a Git): los tres hechizos y las entradas.
- **Comprobado:** fotos desde los dos lados, como invitado, y a 1920×1080, 1366×768 y 975×810; 4.379 unitarias bien y 12 omitidas, tipos y estilo. Falta la
  batería de navegador, que se pasa al acabar todo lo pedido.

### 1 de enero de 2027, Claude: cada pueblo entra en la mesa a su manera (guardado en local, sin publicar)

- **Por qué:** lo marcó en el análisis y luego pidió entradas «muy realistas y bien trabajadas», «espectaculares». Antes había cuatro gestos para los treinta.
- **Qué se ve:** la losa revienta y la carta sube de la lava (Furia), baja con alas y vidriera (Orden), el dragón abre el pergamino (Jade), el barco la
  descuelga de un cabo (Corsarios)… Vale para unidades y comandantes, vengan de tu lado o del rival. Mítica, rara e Impulso suman lo suyo **dentro** de la
  escena. Las estructuras siguen construyéndose como antes. La partida no espera: las losas se cierran mientras ya se juega (`ARRIVAL_END`).
- **Dónde está:** `arrivalMotion.ts` mueve la carta; `arrivalSets.ts`, qué sale y cuándo (una entrada por pueblo); `arrivalModels.ts`, `arrivalShapes.ts` y
  `arrivalVeils.ts`, las formas; `arrivalMatter.ts`, los materiales (piedra, agua, hielo, madera, fuego); `arrivalFloor.ts`, la losa que se rompe con su propio
  dibujo; `arrivalStage.ts`, las ayudas para montar; `stageCast.ts` y `ArrivalScene.tsx` lo pintan. El humo es `humo-atlas-v1.webp` (300 KB), que se
  rehace con `node tools/efectos/hornear-humo.mjs`.
- **Verlas:** en `/efectos`, `window.efectos.llegadas(lista, duración)`.
- **Ritmo:** en Normal la entrada dura 0,75 s (antes 0,44) y en Cinemático, 1,05.
- **Comprobado:** fotos en la mesa de los treinta pueblos, a los tres tamaños, desde los dos lados y en la orilla; 131 pruebas propias (ninguna entrada se
  parece a otra, todas se recogen y ninguna pasa de 52 dibujos). Fluidez igual que la publicada: mismos parones en la misma partida. 4.366 unitarias bien y 12 omitidas.
  Falta la batería de navegador, que se pasa al acabar todo lo pedido.

### 1 de enero de 2027, Claude: encargos del tráiler entregados, y lo que ha pedido después

- **Orden que dio:** hechizo estrella de Fimbul, Jade y Marea; el primer clic que se atasca; tirar restos; partir el archivo de las reglas. Y de la lista del
  chat: hechizos contra enemigos que no dejen apuntar a los tuyos, índice en Ajustes, y dos nombres repetidos y 24 textos largos. Cada uno, al acabar:
  commit local y marca en la colección `hechos` del análisis con `web: false`.
- **Tráiler** (la presentación de inicio): quiere más vídeo y menos imagen fija, pueblos que aún no salen, los tableros y una muestra de cómo se juega. Hay 26
  encargos para Gemini con su imagen en `tools/local/gemini/tanda-2/` (no va a Git) y en [una página suya para copiarlos](https://claude.ai/artifact/LgiKAy5xg8bkcANJ3sGoAw).
  La partida y el vuelo por los tableros los graba Claude del propio juego. Montaje: `tools/intro/clips.py`, `PLANOS` en `montaje.mjs` y `codifica.py`.
  El rótulo dice «Veintiocho pueblos» y ya son treinta.

### 1 de enero de 2027, Claude: publicado todo, y el invitado ya puede sacar a su comandante (el arreglo, en local)

- **Publicado `2420d203`** con su permiso («publícalo ya, que para jugar online necesito que esté subido»). Comprobada la web: versión nueva y sin fallos.
- **El fallo:** en una sala, quien entraba como invitado no podía sacar ni guardar a su comandante: el anfitrión contestaba «El tipo de acción recibido no es
  válido». Las jugadas admitidas estaban en dos listas y solo una lo tenía. Ahora salen del esquema (`GUEST_ACTION_TYPES` en `guestIntent.ts`), y
  `useNetworkSync.test.tsx` no compila si el motor aprende una jugada y nadie le da paso.
- **Comprobado** con Supabase de verdad (`RUN_LIVE_PVP=1`, `e2e/multiplayer-match-live.spec.ts`): partida entera de dos navegadores, 80 jugadas, recarga y
  revancha. La batería normal salta esa prueba: pasarla siempre que cambie una jugada o la sala.
- **El análisis** lleva ahora la marca «Realizado»: se apunta en la colección `hechos` de la página (`{ fecha, queda, web }`), sin volver a subirla.
