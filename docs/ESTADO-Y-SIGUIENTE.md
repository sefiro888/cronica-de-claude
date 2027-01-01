# Estado del proyecto

Portada corta y útil. **Mantenla por debajo de unas 200 líneas**: al añadir una
nota, pasa las antiguas a [historia/](historia/DIARIO-HASTA-2026-12-27.md) y deja
aquí solo lo que siga importando.

- Normas y decisiones del propietario: [AGENTS.md](../AGENTS.md)
- Qué falta y quién lo hace: [TAREAS.md](TAREAS.md)
- Historia: [26 a 31 de diciembre](historia/NOTAS-2026-12-26-A-31.md) y [todo lo anterior](historia/DIARIO-HASTA-2026-12-27.md)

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
- **Efectos (en local):** cada ataque y hechizo se ve como lo que es, con la versión de su pueblo, en la mesa y en grande. Para verlos:
  `/efectos` en desarrollo.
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
- Las pruebas de navegador pueden fallar por lentitud con la batería entera: repetir en solitario. Si fallan igual, probar con un servidor recién
  arrancado: tras editar código, importar `/src/store/match.ts` a secas abre otra partida, no la de la pantalla (usar `matchStoreUrl`).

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

### 1 de enero de 2027, Claude: los puntos que eligió del análisis (en local, sin publicar)

- **Eligió diez:** cifras que no se pisen, quitar la letra N/S, mazo fuera de las casillas, última carta, daño que se pierde, letra más grande, primera
  partida sin muro de texto, páginas más cortas, nombres para habilidades repetidas y la serie en sala (ya estaba). Lo que no marcó no se toca.
- **Cifras de la mesa** (`StatChip`, `cardInLabel` en `Board3D.tsx`): van en las esquinas de arriba de cada carta, lo único que ninguna vecina tapa.
  Estallido = Ataque, corazón = Vida, escudo = Resistencia; anillo dorado las tuyas y rojo las suyas. En mesa llena solo se añaden los estados con número
  y el trofeo. Fuera la letra N/S. Tapan las esquinas del dibujo: enseñárselo.
- **Mazo** (`deckPlace.ts`): mira dónde cae la esquina del tablero; si cabe, a su lado, y si no, delante, junto a la Esencia. El encuadre salió de
  `Board3D` a `cameraFraming.ts`, sin Three, sin mover la cámara (lo vigila su prueba).
- **Última carta** (`useEmptyHand`): la mano espera dos segundos antes de plegarse. De paso, el estallido de la Esencia se borraba a los 0,9 s de los 1,9
  que dura, y con la mano plegada se quedaba colgado y estallaba tarde al abrirla.
- **Comprobado:** `e2e/mesa-ordenada.spec.ts` a los tres tamaños, pruebas de mazo, mano, avisos, frente y comandante, y fotos de cuatro mesas llenas.

### 1 de enero de 2027, Claude: la flecha, la lanza y las garras, rehechas (en local, sin publicar)

- **Por qué:** en la auditoría el propietario marcó «Mejorar» en «Garra de ave» y «Flecha». Un águila arañaba con una zarpa de oso, y la flecha era un
  palito pálido que se perdía sobre el mármol.
- **Flechas y lanzas** (`archery.ts`, `ArrowStrike`, `Flight`): el arco se tensa entero y suelta. Cada pueblo tiene su arco, su flecha o su lanza, sacados de
  su ilustración (15 arcos y 11 lanzas). La de Brahma llega en llamas, la de Fimbul se hace escarcha y «Lluvia de Flechas» cae del cielo.
- **Garras:** las aves se lanzan en picado con alas y garfios y tiran de la carta (`birdModels.ts`, `TalonStrike`). Las fieras llevan su propio pelaje, el
  cangrejo cierra la pinza, la mantis corta con dos guadañas y los caballos cocean (`pawModels.ts`, `WeaponStrikes`).
- **Con qué araña cada carta:** `gripFor` en `attackStyle.ts` (zarpa, garra o pinza). Un arquero o una fiera nuevos usan lo de su pueblo si no se les da nada.
- **Sin tirones:** los modelos se construyen a trocitos al abrir la partida; de golpe paraban la mesa 140 ms (`strikeWarmup.ts` da ahora recetas).
- **Va igual de rápido que lo publicado** (misma partida en las dos versiones, 975×810, sus dos gráficas): 50–57 imágenes por segundo en reposo, 45–50 en el
  turno del rival y 37–45 durante los golpes, con los mismos parones. Lo que baja en los golpes ya bajaba antes: es el duelo en grande.
- **Comprobado:** fotos a 1366×768, 975×810 y 1920×1080, en duelo, en la mesa y con contragolpe; pruebas de golpes y las de efectos en el navegador.
  Después, 4.195 unitarias (12 omitidas), compilación, estilo y la batería entera de navegador: 339 bien y 251 saltadas (dos fallaban por la propia prueba).
- **Vídeos del antes y el después:** 40 nuevos, subidos a la página de efectos con su permiso. Lo votado sigue abajo como «antes».

### 1 de enero de 2027, Claude: la serie de tres mazos, también entre dos personas (en local, sin publicar)

- Era la mitad que faltaba de H12. En la sala, si los dos marcan «Serie de tres mazos»: cada uno elige tres, prohíbe uno del otro (no se ve hasta que han
  prohibido los dos) y dice con cuál sale. Al acabar cada partida se elige el siguiente en el propio resumen; con la serie ganada se puede abrir otra.
- **Dónde:** lo que se pacta, en `multiplayer/lobby.ts` (`trioStep`, `agreeTrio`); la cuenta, en `store/duel.ts` (`trio`, `deckId`); quién se sienta con
  qué, en `useNetworkSync.ts` (`seatDeck`: el anfitrión no deja jugar uno prohibido o ya ganado). Pantallas: `TrioRoom`, `DuelAftermath` y `TrioSeats`.
- **La sala ya se prueba sola:** `e2e/helpers/localRooms.ts` es un servidor de salas de mentira y `e2e/serie-en-sala.spec.ts` junta dos navegadores en él,
  sin internet ni gastar el Supabase gratuito. Sirve para probar cualquier otra cosa de la sala.
- **Comprobado:** 66 unitarias de sala y series, y las tres de navegador de series. Sigue faltando una partida real entre dos ordenadores.

### 1 de enero de 2027, Claude: análisis a fondo del juego entero, terminado

- **Dónde está:** página privada «Análisis del juego» de la cuenta de Claude del propietario (https://claude.ai/artifact/Poz7JCf7kcXhoFGV5kF9qt).
  Doce partes con nota y 46 puntos con «Hazlo / Ahora no» (fuera ya la serie con un amigo, que está hecha). Sus respuestas quedan en la colección `elecciones` de esa página (`v`: `si` o `no`) y
  Claude las lee con `db_list`. **No empezar ningún punto hasta que los marque.**
- **Lo que yo haría primero:** que quepa en la web, copia de seguridad del progreso, primera partida sin muro de texto, letra más grande, números que no
  se pisen, avisar del daño que se pierde, Liga y Torre con las reglas nuevas, turno del rival más corto, equilibrio y niveles del rival.
- **Pistas para quien lo haga (comprobadas en el código):**
  - **Tamaño:** la web ocupa 991 MB y GitHub Pages admite 1.000 (`art-full` 460, `art` 188, vídeos 110). Con más compresión se ahorran unos 150.
  - **Reglas viejas:** `createMatch` va sin `commanderTrial` en `BattlePage.tsx:629` (Liga) y `:697` (Torre), `league/simulate.ts:20`,
    `tutorialLessons.ts:71` y `:257`, y `learning/sampleMatch.ts:88`. Escaramuza y multijugador sí lo llevan.
  - **Daño perdido:** con el comandante fuera, `emptyNexus` (`engine.ts`) deja en cero cualquier «daño al Nexo». Quitar esa inmunidad no vale: Sombra
    pasaba de ganar el 72 % al 90 %. Hay que avisar. «Rematar» (`finisher`, `BattlePage.tsx:1040`) tampoco cuenta golpear al comandante.
  - **Menú:** letra de 9 px en `AppShell.module.css:68-69`, y ni el ajuste de letra ni «Reducir movimiento» le llegan (58 hojas solo miran el de Windows).
  - **Primer clic:** medio segundo parado al construir el sonido (`getEngine`, `services/audio.ts:653`).
  - **Ilustradores inventados** en 34 cartas: `ARTIST_CREDITS` (`cards.ts:50`).
- **Único cambio en el juego:** la ficha de una carta se está quieta con «Reducir movimiento» (`CardInspector`). Por moverse fallaba `game-flow`.

### 1 de enero de 2027, Claude: los efectos nuevos ya no dan tirón (en local, sin publicar)

- **Qué pasaba:** los efectos de `e064a826` congelaban la imagen la primera vez que salía cada uno (hasta 850 ms en una mesa llena). Cada arma, boca o
  llamarada es un programa de la tarjeta gráfica y se pedía justo al golpear.
- **Arreglo, en `src/battle/strikeWarmup.ts`:** se prepara poco a poco lo que puede salir en esa partida cuando la mesa ya se ve, también en el lienzo del
  duelo. El peor parón queda entre 100 y 170 ms. No cambia cómo se ve nada: grabado fotograma a fotograma, el ensayo no deja rastro.
- **Un golpe o arma nuevos se añaden ahí.** Si se olvida, lo dice `e2e/efectos.spec.ts` («ningún golpe pide nada a la gráfica…») con la pareja de cartas.
- **Comprobado:** 4.174 unitarias (12 omitidas), compilación, estilo y la prueba de efectos.

### 1 de enero de 2027, Claude: auditoría de efectos, lista para votar

- 512 efectos grabados en el propio juego (ataques, hechizos, poderes, entradas, muertes, Esencia, ventanas, ambiente…), cada uno con mi opinión y botones
  «Bien / Mejorar». Página «Efectos del juego» (https://claude.ai/artifact/6yX5xSp5nJauBTjNSSAi4y); votos en la colección `veredictos`.
  **Es pública desde el 1 de enero: la compartió él por enlace. No cambiarla sin su permiso.** Quien entra de visita no puede tocar sus votos.
- Mi cuenta: 297 bien y 215 para mejorar. **No rehacer ninguno hasta que él vote.**
- **Lo que peor veo:** la entrada de cada pueblo (30, casi iguales), los hechizos emblemáticos una vez en la mesa, el círculo de luz que tapa el número de
  Esencia, la columna blanca de las curaciones (`EventEffects.tsx`, pilar de las líneas 175–222) y la roca y la flecha, pálidas sobre el mármol.
- **Equilibrio medido de nuevo, ya con `commanderTrial`** (6.000 partidas, 400 por pueblo, margen de unos ±5 puntos, mazos iniciales, ninguna atascada):
  Kalevala 81, Plaga 73, Sombra 72, Fimbul 67, Samsara 65, Orcos 64, Olimpo 64, Jade 60, Colosos 57, Quinto Sol 56, Bestiario 54, Forja 49, Duna 49,
  Naturaleza 49, Vacío 48, Licántropos 47, Orden 47, Hongos 47, Arcano 47, Minotauros 46, Enanos 46, Centauros 43, Marea 40, Genios 40, Furia 39,
  Tercios 38, Alba 36 (Ysolde 25), Corsarios 29, Goblins 27, Proscritos 25 (Mil Marcas 16).
  - 32 turnos de media (antes 22). Quien empieza gana el 47,5 %. Quien va por delante a mitad solo gana el 54 %: hay remontada.
  - Casi cuatro de Esencia sin gastar por turno, y uno de cada cuatro turnos acaba con las seis criaturas: el límite aprieta. Mirarlo antes de tocar
    mazos, por si parte del desajuste es la IA sin saber qué hacer con la Esencia que le sobra.

### 1 de enero de 2027, Claude: los efectos de ataques y hechizos, rehechos (en local, sin publicar)

- **Pedido del propietario:** que el rayo sea un rayo y el fuego, fuego; flecha, cornada, mordisco y picotazo «mucho más» mejorados;
  cada pueblo con su propia versión; y que las cartas que se resuelven lleguen de verdad a su objetivo.
- **Qué lanza cada carta:** `src/battle/elements.ts`, repartido carta a carta (14 elementos y 9 objetos). De cerca, `attackStyle.ts`:
  tajo con el arma de cada pueblo, zarpa, mordisco (8 bocas distintas), cornada, picotazo, aguijón y golpe.
- **Cómo se dibuja:** `ElementStrike` y `elementShaders` (elementos), `WeaponStrikes`, `BodyStrikes` y `ThrownStrikes` (armas, cabezas y lo
  que se tira) y `peopleShaders` (la firma de los 30 pueblos). `AttackStrike` lo junta; lo usan igual la mesa y el duelo.
- **En grande:** `StrikeStage` dibuja el golpe de carta a carta en el duelo y de la carta lanzada a su objetivo. Los tiempos salen de
  `strikeMatters.ts` y las cartas los leen por variables CSS: si se cambia uno, se mueve todo junto.
- **Para verlos sin jugar:** página `/efectos` (solo en desarrollo) y `window.efectos.duelo | hechizo | mesa | todos`.
- **Ojo:** un programa de la gráfica roto no lo ve `tsc`, solo sale invisible. Lo vigila `e2e/efectos.spec.ts`. Trabajan en luz lineal:
  los colores van con `rgb()` o salen pastel. En hojas CSS, las reglas de tamaño van después de las generales o no mandan.
- De paso: nombres largos enteros en el parte del duelo, y «Protección» y «Qué hace» sin partirse a 975 × 810.
- **Comprobado:** 4.174 unitarias (12 omitidas), compilación, estilo y, más tarde, la batería entera de navegador (nota de la flecha). Guardado en
  local: falta solo el permiso del propietario para publicar.
- La prueba del duelo de Fimbul buscaba el dibujo plano antiguo; ahora mira `StrikeStage` y su `data-people`.
- **Sin tocar aún** (van en la auditoría): entrar, morir, estados, escudos, curar, robar, habilidades y números de daño. Fimbul, Jade y
  Marea son los únicos pueblos sin hechizo emblemático (`emblematicSpells.ts`).

### 1 de enero de 2027, Claude: ocho mejoras que eligió el propietario (en local, sin publicar)

- **H21 Heraldo de la Liga** (`src/league/herald.ts`, `pages/league/LeagueHerald`): periódico tras cada jornada.
- **I6 Heridas** (`pages/battle/wounds.ts`): el retrato se gasta por cuartos de Vida. **I14 Pasaporte** (`progress/passport.ts`, en el Álbum).
- **I12 Rendirse con honor** (`game/concede.ts`): desde el turno 8, con la mitad de Vida o menos y por detrás: 15 Esquirlas y un consejo.
- **I3 Duelo de comandantes:** si se atacan entre sí, los dos golpean con +2 (`LEADER_DUEL_BONUS`) y salen en una escena propia.
- **I7 Luna llena** (`game/fullMoon.ts`): solo si hay Licántropos. Noche en los turnos 6-7, 12-13…; los lobos se transforman y el otro
  pueblo cura 2 a su Nexo. Por eso cambiaron dos instantáneas de `ai-regression` (enanos y licántropos).
- **H11 Revancha con los mazos cambiados:** contra la IA y en sala (ahí, solo si lo piden los dos). **H12 Serie de tres mazos** en `/serie`
  (`series/trio.ts`), contra la IA; se entra desde Jugar. Entre dos personas, en la sala: ver la nota de arriba.
- Una partida pactada lleva `match.arranged`; sin esa marca, «Jugar» la ve distinta de lo elegido y la sustituye.
- Los números (+2, 15 Esquirlas, turno 8, +2 de Vida) los puso Claude: el propietario aún no los ha probado.
- Arreglado de paso: los 30 pueblos no cabían en la primera pantalla de Jugar (ahora quince por fila) y dos pruebas de navegador viejas.
