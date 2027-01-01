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
  propia escena. Para verlos: `/efectos` en desarrollo.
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

### 1 de enero de 2027, Claude: las habilidades repetidas ya tienen nombre, y el Glosario vuelve a leerse (publicado)

- **29 nombres** para reglas que se repetían en cartas de varios pueblos: «Coraza: la primera vez que recibe daño cada turno, lo reduce en 1». Los llevan 325
  de las 1.082 unidades y estructuras; los hechizos, no. **Ninguna regla cambia:** solo se escribe el nombre delante (las lecturas de cartas lo confirman).
  Los elegí yo; la lista está en TAREAS esperando su visto bueno.
- **Cambiar un nombre:** solo en `src/game/namedAbilities.ts`. De ahí salen el texto de la carta, su explicación, el Glosario y el filtro de la Galería
  («Cualquier habilidad»). Su prueba avisa si el nombre ya se usa en otro texto, porque el Glosario lo subrayaría donde no toca.
- **El Glosario estaba roto:** las combinaciones se quedaban con todo el alto y de la lista de términos asomaban 20 px. Ahora va a dos columnas y con
  buscador. Escribir en un campo ya no dispara los atajos de la mesa: la «e» de «escudo» acababa el turno (`utils/isTyping.ts`).
- **Ficha de la carta a 975 px:** los botones de debajo ya no se pisan; el cambio de forma de los Licántropos va aparte, como pastilla.
- **Reserva de Esencia:** con la letra nueva, su aviso («Fuente del turno utilizada») quedaba cortado por abajo, y del todo con «Muy grande». La barra de la
  mano mide siempre 210 o 180 px: si se añade algo ahí, medirlo con las tres letras (`letra-legible.spec.ts`).
- **Comprobado:** 4.239 unitarias bien y 12 omitidas, tipos, estilo y la batería de navegador entera. En la mesa llena, «Infectada» y «Maldita» se ven solo
  con su sello de color: la prueba que buscaba el rótulo está al día.

### 1 de enero de 2027, Claude: el golpe final, una vez; y la pantalla de resultado, ordenada (publicado)

- **Por qué:** el propietario mandó una captura del final: «eso hay que mejorarlo» y «no debe haber repetición del final».
- **El golpe final** se repetía por dos motivos. El comandante caído sigue en la mesa con 0 de Vida, y lo que quedaba de la jugada lo volvía a golpear: cada
  golpe daba otra victoria y hundía otra vez el Nexo. Después se repetía sola la mejor jugada. Del golpe al resultado: antes 22 segundos, ahora 10.
  En `engine.ts` la victoria solo la da `declareVictory`, y una vez; con la partida ganada nadie recibe daño, y `endAtVictory` corta lo que venga detrás.
  Lo vigilan `oneVictory.test.ts` y `e2e/golpe-final.spec.ts`. Para volver a verlo está su botón.
- **La pantalla final** (`ResultAccount.tsx`) va por apartados: lo mejor de la partida, lo que te llevas, lo nuevo y cómo fue. Antes el reto salía tres veces
  y cada logro, dos. `resultLedger.ts` reúne sobres, misiones y logros para que cada cosa se nombre una vez: un premio nuevo se añade ahí, no en la pantalla.
- El ascenso de rango y la caída de la némesis tampoco se repiten al volver de ver el golpe.
- **Comprobado:** 4.232 unitarias bien y 12 omitidas, estilo, y en el navegador final, Liga, copa, Torre, series (contra la IA y entre dos), vídeo, repetición y
  partida entera. Fotos a los tres tamaños de victoria, derrota, rendición y «Muy grande».

### 1 de enero de 2027, Claude: los puntos que eligió del análisis (publicado)

- **Eligió diez:** cifras que no se pisen, quitar la letra N/S, mazo fuera de las casillas, última carta, daño que se pierde, letra más grande, primera
  partida sin muro de texto, páginas más cortas, nombres para habilidades repetidas y la serie en sala (ya estaba). Lo que no marcó no se toca.
- **Cifras de la mesa** (`StatChip`, `cardInLabel` en `Board3D.tsx`): van en las esquinas de arriba de cada carta, lo único que ninguna vecina tapa.
  Estallido = Ataque, corazón = Vida, escudo = Resistencia; anillo dorado las tuyas y rojo las suyas. En mesa llena solo se añaden los estados con número
  y el trofeo. Fuera la letra N/S. Tapan las esquinas del dibujo: enseñárselo.
- **Mazo** (`deckPlace.ts`): mira dónde cae la esquina del tablero; si cabe, a su lado, y si no, delante, junto a la Esencia. El encuadre salió de
  `Board3D` a `cameraFraming.ts`, sin Three, sin mover la cámara (lo vigila su prueba).
- **Última carta** (`useEmptyHand`): la mano espera dos segundos antes de plegarse. De paso, el estallido de la Esencia se borraba a los 0,9 s de los 1,9
  que dura, y con la mano plegada se quedaba colgado y estallaba tarde al abrirla.
- **Daño que se pierde** (`emptyNexus.ts`, `nexus-immune`): la regla no cambia. En la mano la carta pone «Nexo vacío: 0» en vez de «LISTA», el panel dice
  cuánto se perdería y, si se juega, lo cuentan el rótulo y la crónica. Al apuntar con Perforar se prometía «+3 al Nexo» aunque no llegara: corregido.
  Una carta nueva que dañe el Nexo rival y no avise hace fallar `emptyNexus.test.ts`. La pasiva de Malachar no avisa: saltaría en cada ataque.
- **Letra más grande:** el menú iba a 9 px y el ajuste no movía nada. Ahora se sube en un solo sitio, al compilar, y así alcanza también a lo que se haga
  después. Con más letra no cabía todo, así que se recolocó: panel del comandante (el poder único se ve sin desplazar; la explicación, plegada en «Cómo actúa
  el comandante»; el botón es «Elegir comandante»), menú, retratos de pueblos, parte de choque y chapas de los Nexos. Con «Muy grande», «Finalizar turno»
  quedaba debajo de la mano: ahora se desplazan las previsiones. Lo vigila `e2e/letra-legible.spec.ts`.
  En el duelo, la placa de habilidad creció y se cortaba a 1366×768 cuando caían las dos: la carta le cede sitio (`--outcome-room`, `CombatDuel.module.css`).
- **Primera partida** (`FirstSteps.tsx`, `firstStepsCast.ts`): en vez de 503 palabras, tres dibujos en movimiento (pon una fuente, saca una criatura, ataca)
  hechos con las cartas reales de su mano, y el botón siempre a la vista. Sale después de la presentación, no encima. Las reglas completas (`HowToPlay`)
  se abren desde ahí o con «?», y también tienen el botón fijo abajo.
- **Páginas más cortas** (`Drawers`, `Pager`, `BackToTop`): en su ventana, Inicio pasa de 10 pantallas a 4,7, el Álbum de 9 a 3,6 y la Galería de 11 a 4,7. Lo que
  no se mira a diario va plegado en puertas que se abren de una en una, la Galería va por páginas y hay un botón «Arriba». Un enlace como
  `/album#pasaporte` abre el suyo. Lo vigila `e2e/paginas-cortas.spec.ts`.
- **Comprobado:** `e2e/mesa-ordenada.spec.ts` a los tres tamaños, pruebas de mazo, mano, avisos, frente y comandante, y fotos de cuatro mesas llenas.

### 1 de enero de 2027, Claude: análisis a fondo del juego entero, terminado

- **Dónde está:** página privada «Análisis del juego» de la cuenta de Claude del propietario (https://claude.ai/artifact/Poz7JCf7kcXhoFGV5kF9qt).
  Doce partes con nota y 46 puntos con «Hazlo / Ahora no» (fuera ya la serie con un amigo, que está hecha). Sus respuestas quedan en la colección `elecciones` de esa página (`v`: `si` o `no`) y
  Claude las lee con `db_list`. **Marcó diez y están hechos; los demás se quedan como están hasta que los marque.**
- **Lo que yo haría primero de lo que queda:** que quepa en la web, copia de seguridad del progreso, Liga y Torre con las reglas nuevas, turno del
  rival más corto, equilibrio y niveles del rival.
- **Pistas para quien lo haga (comprobadas en el código):**
  - **Tamaño:** la web ocupa 991 MB y GitHub Pages admite 1.000 (`art-full` 460, `art` 188, vídeos 110). Con más compresión se ahorran unos 150.
  - **Reglas viejas:** `createMatch` va sin `commanderTrial` en `BattlePage.tsx:629` (Liga) y `:697` (Torre), `league/simulate.ts:20`,
    `tutorialLessons.ts:71` y `:257`, y `learning/sampleMatch.ts:88`. Escaramuza y multijugador sí lo llevan.
  - **Daño al Nexo vacío:** quitar esa inmunidad no vale: Sombra pasaba de ganar el 72 % al 90 %. Ya se avisa del daño que se pierde.
  - **«Reducir movimiento»** del juego no llega a 58 hojas de estilo, que solo miran el de Windows.
  - **Primer clic:** medio segundo parado al construir el sonido (`getEngine`, `services/audio.ts:653`).
  - **Ilustradores inventados** en 34 cartas: `ARTIST_CREDITS` (`cards.ts:50`).
- **Único cambio en el juego:** la ficha de una carta se está quieta con «Reducir movimiento» (`CardInspector`). Por moverse fallaba `game-flow`.
