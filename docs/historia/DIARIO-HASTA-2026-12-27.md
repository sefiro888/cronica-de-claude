# Diario completo hasta el 27 de diciembre de 2026 (archivo)

Copia íntegra del antiguo `docs/ESTADO-Y-SIGUIENTE.md`. **No es el estado actual**:
muchas notas están superadas. Se consulta solo para saber por qué se hizo algo
(busca por palabra; no hace falta leerlo entero). Lo vigente está en
[../ESTADO-Y-SIGUIENTE.md](../ESTADO-Y-SIGUIENTE.md).

---

# Estado del proyecto y por dónde seguir

Inventario consolidado: [pendientes y 50 propuestas adicionales del 8 de diciembre](../PENDIENTES-Y-50-IDEAS-2026-12-08.md).

## Relevo entre IA: misma carpeta, por turnos (27 de diciembre de 2026, Claude) — VIGENTE

- Decisión del propietario: preparar el proyecto para trabajar con cualquier IA. Normas en `AGENTS.md`, lista en `docs/TAREAS.md`,
  descargas en `buzon/`. `CLAUDE.md` y `GEMINI.md` remiten a `AGENTS.md`.
- La copia `Desktop/Cronicas-Nexo-CODEX` está en el estado del 25 de diciembre: Codex debe trabajar aquí, no allí.
- El equilibrio quedó cerrado el 26 de diciembre (27 de 28 pueblos entre 40 y 60 %): la nota «A medias: equilibrio» de abajo es historia.
- Solo cambia documentación; no se han pasado pruebas.

## Prueba del gato guerrero en 3D (27 de diciembre de 2026, Claude) — SOLO LOCAL, NO SUBIR

- El propietario pidió verlo en las afueras del escenario y sobre el tablero. Pendiente de su opinión.
- `src/battle/pruebas/GatoPrueba.tsx` (solo en desarrollo), una línea en `Board3D.tsx` y `public/assets/pruebas/gato.glb`
  (copia aligerada, 0,5 MB; excluida de Git en `.git/info/exclude`). Original: `Downloads/dark-feline-felino-oscuro.zip`.
- Falta saber de dónde sale el modelo y con qué licencia antes de publicarlo.
- Probado: tipos y vista en navegador sin errores de consola. Sin batería de pruebas ni compilación.

## A medias: equilibrio con la regla nueva de la mano (25 de diciembre de 2026, 23:45, Claude) — HISTÓRICA (cerrado el 26)

**Publicado** hasta `222060f1`. **Solo en local, sin publicar**: `ff24bb95` (ilustraciones de la mesa a 640 px). Han pasado tipos,
estilo y las pruebas de su zona; antes de subirlo faltan la batería entera, la compilación y las pruebas en navegador.

- **Ilustraciones**: 223 cartas cargaban en la mesa la lámina grande (473 KB en vez de 140) y a 113 les faltaba la completa. Arreglado
  con `tools/arte/aligerar.py`; `public` baja 23 MB. Prueba en `src/utils/miniArt.test.ts`.
- **Medidos los 28 pueblos y los 56 líderes** (4.317 partidas, todos contra todos, Difícil a 54 simulaciones, mazos iniciales). Quien
  abre gana el 49 %. Con la mano de cinco el reparto de fuerzas ha cambiado mucho y **está sin corregir**:
  - por debajo: Orcos 19 %, Goblins 19, Alba 22, Sol 27, Sombra 33, Grillete 34, Naturaleza 34, Tercios 35, Enanos 36, Hongos 37;
  - en su sitio: Corsarios 41, Marea 43, Duna 47, Forja 51, Colosos 51, Centauros 55, Samsara 57, Vacío 60;
  - por encima: Orden 61, Fimbul 62, Minotauros 65, Olimpo 69, Jade 70, Kalevala 70, Furia 71, Plaga 74, Bestiario 77, Arcano 81.
  - Líderes más descolgados: Bromuro 12, Ghorza 17, Beltrán 18 y Ghorak 20 por abajo; Kessra 86, Odran 82, Oriel 82, Sialu 81,
    Borran 77, Némesis 75 y Nyxaris 75 por arriba. Dentro de un mismo pueblo: Nyxaris 75 y Zeph 45; Kessra 86 y Morbel 61.
- **Causa probable**: antes sobraban cartas y ganaba lo barato; ahora cada carta cuenta y gana lo que pesa. El coste medio del mazo va
  con las victorias (correlación 0,58): Goblins 1,80, Hongos 1,87 y Alba 2,03 contra Bestiario 3,43 y Olimpo 3,53.
- **Siguiente paso**: cambiar en los mazos flojos unas pocas cartas de coste 1 por otras de 3 a 5 de su pueblo (nunca de sobre), y
  rebajar los poderes que regalan una carta por turno. No abaratar criaturas. Volver a medir; objetivo, pueblos entre 40 y 60 %.
- **Herramientas** en `tools/local/equilibrio/` (fuera de Git): `todos.sh`, `tabla.mjs` y `curvas.mjs` miden; `ronda.sh` juega en
  navegador los 21 pueblos que faltan. Llevan dentro la ruta de la carpeta temporal: cambiarla si ya no existe.
- **Después**: los 21 pueblos en navegador, la fluidez (losas 9.1 y tiempos de la IA con la mesa llena) y las notas finales.

## Diecinueve comandantes, reparto de cinco y cartas que cumplen (25 de diciembre de 2026, noche, Claude) — VIGENTE

- **Regla de mano, decisión del propietario**: «solo cuando te quedes sin ninguna carta en la mano, y 5 en vez de 10». Las fuentes
  cuentan como cartas: con una sola fuente ya **no** hay mano nueva, pero el robo del turno trae una carta de acción. Vale igual para
  los dos bandos. Se quitó además la regla del 24 de diciembre que rellenaba hasta diez a quien empezaba con una o dos cartas: era la
  causa de su queja. Medido en 28 barajas, por partida y sumando los dos bandos: de 20,3 repartos y 179 cartas regaladas a 7,5 y 37;
  de 16,2 fichas en la mesa a 10,1; de 34 turnos a 28; quien abre gana el 48–50 %. Turnos sin poder jugar nada: de 10,6 % a 5,4 %.
- **Diecinueve segundos comandantes** (`src/game/secondCommanders.ts`, `secondCommanderData.ts`, `secondCommandersAi.ts`): ya hay 56,
  dos por pueblo, con retrato, llamada, frases y pruebas (`second-commanders.test.ts`). El rival alterna a los suyos y repetir una
  batalla la repite con los mismos líderes.
- **Música propia** de Kalevala, Marea y Orcos, nivelada y sonando en sus batallas; emblemas de Alba y Grillete, y once sin fondo negro.
- **Las 1.235 cartas con efecto, leídas una a una** frente a una copia muda de sí mismas (`src/game/cardReadingKit.ts`). El informe
  de cada pueblo se guarda en `src/game/__snapshots__/lectura/`. Las que no cumplían, arregladas y fijadas en
  `src/game/card-promises.test.ts` (31 de sus 35 pruebas fallan con el motor anterior):
  - nueve estructuras no hacían nada (`rangedBonus` en `engine.ts`): Obelisco, Piedra Rúnica, Columna del Edicto, Torre del Tambor,
    Faro del Puerto, Juego de Pelota, Nido en lo Alto, Campana de Cuarentena y Faro de Hueso. Tus ataques a distancia hacen 1 más;
  - Forja perdía al acabar el turno el +1 «permanente» de los autómatas;
  - Samsara duplicaba cartas: la que volvía a la mano seguía en el descarte (`leaveDiscard`);
  - zombis, crías y voluntarios iban al descarte y acababan en el mazo (`created`);
  - cobijo de Guardiana del Faro y Arrecife Vivo (`shelterHealth`), empujón de Leviatán y Coloso, congelaciones que se acortaban,
    Médica de la Peste, Elemental de Tormenta, Campana del Renacer y nueve textos de freno;
  - la mesa decía que a una voladora solo la alcanzaban voladoras o tiradores. **No es así**: volar solo sirve para moverse.
- **307 frases nuevas**: 195 cartas decían «Forjada en las crónicas de…» y 112 compartían frase de siete en siete. Hay prueba de que
  ninguna se repite. La carta pone ya las comillas «…»: dentro de la frase van “…”.
- **Hallazgos de Codex**: todos atendidos (`HALLAZGOS-CODEX.md`).
- **Al cambiar una regla o una carta** caen a propósito tres redes: la lectura (`card-reading-N`), el banco de la IA
  (`ai-regression`) y las partidas de ejemplo (`sampleMatch`). Se leen las diferencias y, si son las buscadas, `npx vitest run <archivo> -u`;
  para las de ejemplo hay que elegir otra semilla en `src/learning/sampleSeeds.ts`.

## Lo de Codex ya está dentro (25 de diciembre de 2026, Claude) — VIGENTE

Encargo del propietario: terminar todo lo que Codex dejó a medias **menos las ilustraciones**, que son para Gemini y ChatGPT, y
darle una lista de mejoras nuevas. La lista está en [IDEAS-FUTURAS-2026-12-25.md](../IDEAS-FUTURAS-2026-12-25.md) (H1–H30): **no se
empieza ninguna hasta que diga cuáles**.

- **Juntada `codex/arte-y-escenarios` (`a8875cd7`)** en `main` con una unión normal: 69 láminas de los seis pueblos fundadores,
  19 retratos de comandante (en `docs/arte-conceptual/segundos-comandantes`), tres temas de batalla, guías y 1.309 casos de cartas.
- **Fuera**: `src/i18n/en` (inglés descartado). `e2e/nexus-wear` y `e2e/scenario-evolution` se quedan como estaban en `main`.
- **18 cuadrados reencuadrados** desde su lámina con `tools/arte/encuadre.py` y sus miniaturas rehechas: ya no hay caras cortadas.
- **El escenario de Arcano** se llamaba «Aether Citadel»: ahora, «Ciudadela del Éter».
- **28 fotos de referencia de escenario** (F93) rehechas a hora fija, sin fiestas y sin rótulos: dos pasadas seguidas idénticas. Se
  guardan en `e2e/escenarios-referencia.spec.ts-snapshots/` (fuera de Git: dependen de cada equipo). Para comprobarlas,
  `RUN_REFERENCIAS=1 npx playwright test escenarios-referencia`; para rehacerlas, con `--update-snapshots`.
- **Dos pruebas con más margen** (`goblins-matches`, `sampleMatch`): juegan partidas enteras y con el equipo cargado se quedaban sin
  tiempo. No fallaba ninguna regla.
- **Pruebas**: tipos, estilo, 3.709 pruebas y 67 en navegador de la zona tocada, en verde.

**Hecho después** (nota de arriba): reglas y voz de los 19 comandantes, música de Kalevala, Marea y Orcos, README y GAME_RULES.
**Para Gemini o ChatGPT**: 22 láminas del bestiario y 76 láminas grandes.

## Segunda revisión de la rama de Codex (25 de diciembre de 2026, Claude) — HECHA el mismo día

El propietario pidió revisar `codex/arte-y-escenarios` hasta `a8875cd7`, empezando por su `TRASPASO-CODEX-PARA-CLAUDE.md`.
**Decisión suya: el inglés (bloque 9, F100, 12.2) queda descartado.** Revisada en una copia aparte; juntada después (nota de arriba).

**Se puede juntar.** Ya contiene `main` entero (`320d2d0a`), así que no hay conflictos, y no toca ni una regla del juego: solo arte,
pruebas, guías y herramientas. Tipos, estilo y compilación en verde; 3.707 pruebas pasan y las 2 que agotaron su tiempo con el
ordenador cargado pasan solas. En navegador pasan accesibilidad, avisos, interfaz de batalla y obstáculos.

- **Completo**: 69 láminas (lámina, cuadrado y miniatura de cada una, sin nada suelto), 19 retratos, 744 cartas con prueba de coste y
  despliegue más efectos, 28 referencias de escenario, 3 temas y 6 guías.
- **Sus incidencias, repasadas**: mano cortada, encabezado tapado en la derrota y panel de Oriel ya están corregidos en `main`. Furia
  contra Grillete, semilla 106, ya no se para: acaba en victoria en el turno 31 (los mazos han cambiado, no es jugada a jugada la misma).
- **Escenarios «distintos»: no es un fallo.** Sus fotos son de las 9:41 y las comparó a las 19:30: ahora anochece de verdad (G37),
  hay adornos de Navidad (G46) y sale el rótulo del lugar. Con `&hora=13` y `festivals: false`, 27 de 28 salen idénticas en
  dos pasadas; en `grove` se cuela el rótulo.
- **«Sin ganador después de 1500 jugadas»: no son atascos.** Son partidas muy largas entre dos IA que se curan. Con 300 partidas nuevas
  (131.828 jugadas) salen 13, un 4 %, y ningún fallo real; la «Perdida» de Corazón Ofrecido es la jugada que gana la partida.

**Qué hay que hacer al juntarla** (lo hace Claude, nada necesita arte nuevo):
1. Reencuadrar 18 cuadrados desde su lámina grande, pegados arriba: `driada-manantial`, `tejedora-escarcha`, `gigante-magma`,
   `golem-azur`, `nigromante-oscuro`, `guardian-robledal`, `clerigo-luz`, `juicio-divino`, `oso-forestal`, `ciervo-sagrado`,
   `angel-celestial`, `esqueleto-guerrero`, `aliento-primavera`, `centinela-cristal`, `eco-cronomante`, `paladin-glorioso`,
   `quimera-caos` y `fenix-pavesa`. Rehacer miniaturas.
2. Devolver `e2e/nexus-wear` y `e2e/scenario-evolution` a como están en `main`: cambió el 16 correcto por 13 (los turnos 7 y 19 son
   Pleamar y curan 8), y un `\n` dentro del comentario ocultaba la comprobación. A veces pasa porque el contador cruza el 13 al subir.
3. `escenarios-referencia`: hora fija, sin fiestas y sin rótulo; rehacer las 28 fotos.
4. Dejar fuera `src/i18n/en`: nadie lo usa y el inglés está descartado.
5. Guías: son cortas, como se pidió, pero `README` pierde el enlace para jugar y el repositorio, y `GAME_RULES` se queda sin Vida del
   Nexo, turno, despliegue, combate ni palabras clave. Completar esas dos con las reglas de hoy; las otras cuatro valen.
6. Tema de Kalevala: satura (pico +0,8 dBFS, 365 muestras cortadas) y va de −47 a −13 dB, o sea, de casi nada a muy fuerte. Rebajar
   picos y nivelar. Marea y Orcos están bien; el empalme de los tres no da salto. Falta que el propietario los escuche.
7. Los 19 comandantes necesitan reglas de verdad y su llamada (`tools/audio/llamadas.py`); sus ideas de poder son solo punto de partida.
8. De paso, en `main`: el escenario de Arcano se llama «Aether Citadel»; ponerlo en español (`scenarioPresentation.ts`).

**Sin empezar por Codex**: las 22 láminas del bestiario y las 76 láminas grandes. **A medias**: 21 pueblos de la ronda en navegador.

## Costes sin saldos, y una IA que sabe atacar (24 de diciembre de 2026, tarde, Claude) — VIGENTE

Aviso del propietario: «el de coloso con muy poco mana ha sacado muchísimas más criaturas». Tenía razón, y era culpa del
ajuste de la mañana: se abarató en 1 casi todo el mazo de Colosos (y mucho de Enanos, Hongos, Minotauros y Goblins)
porque la IA perdía con ellos. Medido: en el turno 5 tenía 8 criaturas y 72 de Ataque + Vida en mesa; los demás, de 6 a 38.

- **La causa de verdad era la IA**: Difícil juntaba 23 criaturas contra 4 y **no salía de su mitad**. Ahora, con mucha más
  tropa que el rival, aprieta (`pressAdvantage` en `src/game/aiStrategy.ts`): las partidas bajan de 40 a 34 turnos.
- **Una vara de coste para todos**: una unidad trae Ataque + Vida ≈ 1,23 + 1,71 · coste. La vigila
  `src/game/cost-yardstick.test.ts`. **Regla**: si un pueblo pierde en las simulaciones se arregla su mazo o cómo lo
  juega la IA; no se le regalan criaturas. Y se mira siempre cuánta tropa hay en mesa, no solo quién gana.
- **Fallo del reparto, arreglado** (`src/game/deckOrder.ts`): dentro de cada tramo de coste se barajaba con una semilla fija.
  105 cartas de una copia salían siempre en la misma parte de la partida, y muchas de las mejores **nunca** antes del quinto
  turno. Lo vigila `deckOrder.test.ts`. Cualquier medida de equilibrio anterior a esta nota está hecha con ese fallo.
- **Colosos recupera sus costes originales** (el Tirano de las Marismas, uno más) y su mazo inicial cambia herbívoros lentos por
  cazadores que se mueven. En el turno 5 pasa de 8 criaturas a 5 y de 72 de cuerpo a 36; en el 8, de 116 a 65.
- **63 cartas de 14 pueblos cambian de coste** (casi todas ±1), y Enanos, Hongos, Goblins, Minotauros y Corsarios estrenan
  mazo inicial: más unidades que se mueven y más hechizos de daño, menos muro quieto. Ningún mazo inicial lleva cartas de
  sobre. Las que salen de los mazos se siguen conociendo (`FORMER_STARTER_IDS`).
- **Equilibrio** (605 partidas en Difícil con todo puesto, unas 43 por pueblo, ±7): desviación de 9,7 puntos, todos entre el 35 %
  (Alba) y el 69 % (Corsarios, al que después se le quitó un cazador), Colosos 43 %, mediana de 34 turnos, 3 % sin acabar y
  abrir gana el 50 %.
- **Se acaban los atascos**: con dos ejércitos mirándose, desde el turno 28 a la IA le importa cada vez menos perder una criatura
  (`standoffNerve`), y Normal, pasado el turno 50, estudia tanto como Difícil. Mismas opciones de ganar; las partidas que llegaban al turno 116–136 acaban entre el 33 y el 70.
- **La IA ya no juega a ciegas en un ordenador cargado**: se cortaba solo por tiempo; ahora estudia siempre al menos 16 jugadas.
- **La IA despliega por el centro** cuando le da igual la casilla; antes se amontonaba en la columna izquierda.
- **Partidas de ejemplo**: semillas elegidas de nuevo para 27 pueblos (`src/learning/sampleSeeds.ts`).
- **IA normal**: ya no golpea pieza por pieza en orden fijo; usa el planificador con poca búsqueda y prisa creciente
  desde el turno 14. Difícil le gana el 67 % y ella gana a Fácil el 93 %.
- **Para Normal, Difícil y Maestro**: ve el remate que pide mover antes de golpear (`lethalAction`), defiende primero una
  amenaza mortal, sigue pensando después de robar carta (solo con lo que ya tenía en la mano), valora los parapetos si hay tiradores
  enfrente y sabe a quién apuntar con Primera Gesta, Rescate a Tiempo, Sin Honor y las cartas que devuelven a la mano.
- **Finales de partida**: el aliento de dragones y serpientes sale del color de su pueblo; el fuego queda para Furia y Fimbul echa hielo.

- **Mano a 975 px**: entera y más separada (`HandFan.module.css`, solo entre 761 y 1100 px de ancho). En ventanas grandes sigue
  asomando a propósito y se levanta al pasar el ratón.

**Pruebas**: tipos, estilo, 2.749 pruebas y compilación en verde; en navegador, una partida entera, `battle-ui`, Corsarios,
chispas de Goblins, duelos y rutas de los pueblos nuevos. Finales con dragón vistos en pantalla a 975 × 810 y, el de Jade, a 1920 × 1080.
**Publicado** en `origin/main` el 24 de diciembre. Sin probar: una partida de una persona contra el Colosos nuevo.

## Revisión de la rama de Codex (24 de diciembre de 2026, 17:15, Claude) — HISTÓRICA (vale la del 25 de diciembre)

Codex se quedó sin tokens a mitad de un cambio. El propietario pidió **comprobar** lo hecho; **juntarlo espera su visto bueno**.
Revisado en una copia aparte, sin tocar su carpeta: último commit `08f350a9` y 17 archivos suyos sin guardar.

**Se junta limpio**: la unión de ensayo con `5df7bf05` no da ni un conflicto, pasa tipos y 1.348 de 1.356 pruebas.

- **Terminado**: 69 láminas fundadoras (6 comandantes y 63 cartas) a 1024 × 1536; 19 retratos de segundos comandantes con
  su historia y una idea de pasiva y poder (sin conectar); 6 guías técnicas.
- **A medias**: pruebas de 744 cartas (coste, despliegue y parte de los efectos); caza de fallos (2.000 partidas, 2 fallos
  reales, ya corregidos en `main`; 378 alertas sin depurar); textos en inglés (glosario de 65 y 10 cartas de 1.387);
  3 temas musicales sin escuchar; ronda por pueblos (Naturaleza, Arcano, Furia, Minotauros, Kalevala, Marea y Olimpo: 7 de 28).
- **Sin empezar**: el encargo de [22 láminas del bestiario](../ENCARGO-IMAGENES-2026-12-24.md), los reencuadres y las 76 láminas grandes.

**Qué hay que hacer al juntarla** (lo hace Claude, nada necesita arte nuevo):
1. Guardar sus 17 archivos: las pruebas leen el coste de los datos y ya no fallan al mover uno. Borrar
   `tools/pruebas/migrar-costes-temporal.py`, que era de un solo uso.
2. Seis pruebas con cifras viejas (Lluvia de Obsidiana, Ofrenda de Fuego, Monzón, Avalancha Podrida, Tempestad del Egeo,
   Inundación del Río): el equilibrio les bajó 1 de daño. Carta y motor dicen lo mismo; se corrige la prueba.
3. Quitar los dos `it.fails` de Hidra y Pegaso: ya pasan.
4. `nexus-wear` y `scenario-evolution`: un `\n` escrito dentro de un comentario se traga la comprobación.
5. Reencuadrar el cuadrado de las que pierden la cabeza, desde su lámina grande: las 14 del encargo más `eco-cronomante`,
   `paladin-glorioso` y `quimera-caos`. Rehacer miniaturas.
6. No aceptar el recorte de `README`, `GAME_RULES`, `ARCHITECTURE` y las otras tres guías: pasan de 885 líneas a 53 y se
   pierde contenido. Quedarse con sus enlaces y conservar lo de antes.
7. Los 19 comandantes, si se conectan, necesitan su llamada (`tools/audio/llamadas.py`) y reglas de verdad.

## Comodidad de casa: varios jugadores, mando y novedades (24 de diciembre de 2026, Claude) — VIGENTE

Fase 19 del plan, entera. Con ella quedan hechas las 50 ideas G1–G50 salvo el bestiario (G30), que espera láminas.

- **Varios jugadores en el mismo PC** (G48): quien juega vive en las claves `cronicas-nexo-*` de siempre; los demás
  esperan en IndexedDB (`src/store/playerVault.ts`), porque en localStorage no cabrían varios con sus fotos. Cambiar es
  guardar a uno, poner a otro y recargar (`src/store/players.ts`); si algo falla no se toca nada. La lista está en
  `nexo-jugadores`, **sin** el prefijo del juego a propósito: es del ordenador y no debe ir en la copia de seguridad.
  Cualquier dato nuevo de un jugador tiene que guardarse en una clave `cronicas-nexo-*` para que viaje con él.
- **Mando** (G49): `src/input/`. El mando escribe las mismas teclas que ya entiende el juego, así que un atajo nuevo
  sirve para los dos. En la batalla la cruceta es del tablero y el joystick derecho recorre los botones.
- **Lo nuevo desde tu última partida** (G50): `src/store/whatsNew.ts` guarda la huella de cada frase de
  `releaseNotes.ts`; se dan por leídas al jugar, no al verlas.
- **Pausa**: Escape no la quitaba. Ahora sí.
- **Pantalla de resultado**: dos columnas (`.verdict` y `.account` en `BattlePage.module.css`). Lo que pide una decisión
  va a la izquierda y no se mueve; lo que crece con cada partida, a la derecha.
- **Hallazgos de Codex atendidos** (de su `HALLAZGOS-CODEX.md`, sin juntar todavía su rama): retrato de la derrota, panel de
  Oriel cortado y elecciones vacías. `dropSpentDecisions` en `engine.ts` retira del motor la elección que se quedó sin
  opciones antes de tocarle. La partida de Furia contra Grillete (semilla 106) que vio parada llega al final (turno 48,
  7 minutos): lo que fallaba era el piloto de su prueba. «Ambos Nexos en 0» era una mala lectura: la gráfica decía 3 y 0.
- **Pruebas**: tipos y estilo limpios, 2.684 unitarias en verde y, en navegador, lo tocado: mando, jugadores, portada, resultado,
  caída del Nexo, historial, batalla, Liga, Torre, lecciones y la sala real con dos jugadores. `partida-completa` se quedó
  sin tiempo: esa partida (Furia contra Grillete, semilla 106) dura ahora 48 turnos; aparte, llegó al final. El mando se ha
  probado simulado, no con uno de verdad.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main`

## Tu estandarte, la hora de verdad y las llamadas (24 de diciembre de 2026, Claude) — VIGENTE

Fase 18 del plan, entera.

- **Tu estandarte** (G36): `src/components/standard/` guarda el modelo (corte, dibujo, dos tintes, emblema), lo pinta y lo
  hace ondear; se diseña en el Álbum (`StandardStudio`) y se guarda en los recuerdos. En la mesa lo lee `FactionBanner`.
  Viaja en la ficha del duelista de la sala: si llega uno que no se entiende, se iza el del pueblo y se juega igual.
  Los dos de tu lado se han adelantado a media altura del campo, porque en la esquina los tapaban los paneles.
- **La hora de verdad** (G37): `src/battle/sceneClock.ts` decide la luz con el reloj del ordenador (latitud 40° N, sin
  pedir la ubicación) y `MoonDisc` pone la luna en su fase. Es el ánimo por defecto; quien eligió otra luz la conserva.
  Los escenarios bajo techo no cambian, y tres oscurecen sin luna porque su pintura ya lleva sol o dosel.
  En desarrollo, `?hora=22` prueba cualquier hora.
- **La llamada de cada comandante** (G40): 37 melodías propias en `public/assets/audio/llamadas`, hechas con
  `tools/audio/llamadas.py` y `a_ogg.py`. Suenan en la presentación, al usar el poder y al elegirlo.
  **Un comandante nuevo necesita la suya** (hay prueba): faltarán las de los 19 segundos comandantes de Codex.
- **Ambientes para escuchar** (G41): botón en el Atlas y barra `ListeningBar` en los menús; sigue con la pestaña oculta.
- **Sonido de noche** (G42): compresor y volumen aparte en `nightSound.ts`; apagado por defecto.
- **Puntero de tu pueblo** (G43): `src/layout/factionCursor.ts`. En los estilos ya no se escribe `cursor: pointer`, sino
  `var(--cursor-press, pointer)`; en reposo, `var(--cursor-rest, default)`.
- **Pruebas**: 2.663 unitarias en verde y 26 archivos de navegador; los dos fallos que quedaron eran esperas cortas con el equipo
  cargado, repetidos después en verde.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main`

## El vídeo de tu mejor jugada, y las imágenes para Codex (24 de diciembre de 2026, Claude) — VIGENTE

- **Vídeo de la mejor jugada** (G39): botón en la pantalla final y en Aprender · «Repasa tus partidas».
  `src/battle/bestPlay.ts` busca el golpe volviendo a jugar la cinta y da la mesa de justo antes;
  `src/pages/battle/clip/ClipStudio.tsx` lo rueda otra vez en un `Board3D` aparte de 1280 × 720 y
  `clipPaint.ts` compone portada, golpe y cierre. `clipRecorder.ts` comprime fotograma a fotograma y
  `src/utils/mp4.ts` escribe un MP4 normal: el grabador del navegador perdía los primeros cinco
  segundos mientras arrancaba el codificador, y daba archivos a trozos que no abren todos los programas.
- **Un final para cada forma de ganar** (G35): `src/battle/finale.ts` lee la última jugada y dice si fue un golpe,
  un hechizo, una llegada, la orden del comandante, algo que ya estaba en la mesa, el agotamiento, el centro o la
  Hybris; `src/pages/battle/FinaleScene.tsx` lo cuenta mientras cae el Nexo (marca según el arma, sello, ceniza,
  grietas; doble latido si gana con 3 de Vida o menos). El Nexo que se agota ya no estalla: se apaga y se deshace.
  Si se gana por el centro la cámara mira el centro, no un Nexo que sigue en pie. Solo presentación.
- **Taller de Mazos**: los consejos de encima de la lista cambian de alto al tocar el mazo y la corrían hasta 84 px;
  el segundo clic quitaba otra carta. `DeckEditor` compensa el desplazamiento.
- **Dos cartas corregidas**, encontradas por Codex: la Hidra de Lerna crecía sin subir su Vida máxima
  y el Pegaso de Corinto se quedaba en 5/4. Prueba en `olimpo-metamorfosis.test.ts`.
- **Decisión del propietario**: las imágenes las hace Codex y los vídeos Gemini. Los recortes del bestiario
  no le gustan: la entrada del Atlas queda apagada (`BESTIARY_READY`) hasta tener láminas de cuerpo entero.
  Encargo completo en [ENCARGO-IMAGENES-2026-12-24.md](../ENCARGO-IMAGENES-2026-12-24.md).
- **Rama de Codex**: sin terminar, no se ha juntado nada. Vista por encima: 69 láminas fundadoras muy buenas
  (hay que subir el encuadre en unas catorce que pierden la cabeza en el cuadrado), 909 pruebas de cartas,
  19 segundos comandantes, glosario inglés y guías nuevas. Ojo al juntar: en `nexus-wear` y `scenario-evolution`
  dejó un `\n` escrito dentro de un comentario que se traga la comprobación, y el bestiario usa recortes de cartas que cambian.
- **Estructuras con vida** (G38): `src/battle/structureKind.ts` decide qué es cada una (obra, guardia, culto, vivo,
  cripta, arcano) y `structureRig.ts` dibuja en el pedestal humo, chispas, antorchas, banderines, ánimas, luces y
  gente trabajando. Con la Vida se apagan. Tres dibujos por estructura como mucho; nada rodea la carta.
- **El botón que se escapaba**: con la página del Taller arriba del todo la lista aún subía 82 px (se guarda el hueco
  hasta que sale el ratón) y en el resumen de la partida «Volver al inicio» queda siempre a la vista.
- **Pruebas**: tipos, estilo y 2.647 unitarias en verde; 48 de navegador de las zonas tocadas; compilación correcta.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main`.

## Partidas más justas, y un mundo que te recuerda (24 de diciembre de 2026, Claude) — VIGENTE

Fases 13, 15, 16 y 17 del plan, enteras.

**Equilibrio (fase 13)**. Medido con miles de partidas de la IA contra sí misma en Normal y en Difícil.
- **Quien juega segundo tiene 1 Esencia más en cada uno de sus 4 primeros turnos** (`grantHeadStart` en
  `src/game/engine.ts`, `HEAD_START_TURNS`; pruebas en `head-start.test.ts`). Empezar ganaba el 60–64 %
  de las veces; ahora, entre el 49 y el 54 %. Vale para jugador e IA; en las lecciones no se da. Se probó
  antes regalar dos fuentes en el primer turno y compensaba de más (44–46 %).
- **Mano escasa**: con una o dos cartas que usar al empezar el turno se conservan y se roba hasta diez.
- **Pueblos descolgados**: se han movido costes de 1 en 1, y solo genéricos, en pocas cartas por
  pueblo; también se han cambiado las listas de diez mazos iniciales. La diferencia entre pueblos en
  Difícil baja de una desviación de 29 puntos a unos 12. El coste se imprime desde los datos: no hay que
  tocar láminas. Las cartas retiradas de un mazo inicial se siguen conociendo (`FORMER_STARTER_IDS`).
- **La IA normal** usa el planificador si la partida se encalla (turno 40 y los dos Nexos enteros).
- **Partidas de ejemplo** (`src/learning/sampleMatch.ts`): juega la IA de Difícil, los pasos seguidos
  se cuentan en una sola viñeta y las semillas están elegidas de nuevo.

**La batalla explica más (fase 15)** y **mazos y colección (fase 16)**: ver el plan, punto por punto.

**Rivales con memoria (fase 17)**
- **Te recuerda** (G24, `src/progress/rivalMemory.ts`, `src/battle/rivalVoices.ts`): te saluda y se
  despide según vuestras partidas. **Némesis** (G25): el pueblo que más te ha ganado, con 3 derrotas o más y
  por delante de ti; vencerlo tiene escena propia y un sobre más.
- **Rival tapado** (G26): opción «Tapado» en Jugar; su Nexo está entre bruma hasta su primer turno.
- **Manías** (G27, `src/game/aiHabits.ts`): entre dos jugadas parecidas la IA elige la suya. No se
  aplica en Maestro, en la Torre ni en las lecciones, y tampoco en las simulaciones. Se descubre tras dos
  partidas contra ese pueblo y queda en los datos del rival y en «Tú contra cada pueblo».
- **Libro de cada pueblo** (G28, `src/progress/peopleBooks.ts`): 28 × 4 páginas; se abren con 0, 1, 3 y 6
  victorias. Se lee en el Atlas (`/atlas?libro=<pueblo>`).
- **Alianzas y odios** (G29, `src/progress/peopleBonds.ts`): 38 relaciones, dibujadas en el mapa del
  Atlas y contadas en la ficha. **Se hablan** (G32): sus comandantes, en la presentación; y 24 parejas de
  cartas con historia, si se encuentran en bandos contrarios (`src/battle/reunions.ts`).
- **Correo** (G31, `src/progress/commanderLetters.ts`): 84 cartas; llegan a Inicio con la primera
  victoria, tras tres derrotas seguidas y al ser Leyenda. **Carta del día** (G33,
  `src/progress/cardOfTheDay.ts`): 56 trucos, sin citar cifras para que valgan aunque cambie una carta.
- **Bestiario a escala** (G30, `src/pages/atlas/Bestiary.tsx`, `bestiaryEntries.ts`): 21 criaturas recortadas de
  sus láminas (`tools/arte/bestiario.py` → `public/assets/bestiario`), con cámara que se aleja y una persona
  de medida. Las que no se han descubierto salen en silueta. Se abre en `/atlas?bestiario=1`.
- **Fiestas** (G34, `src/progress/festivals.ts`): solo adornan y se apagan en Ajustes. Con
  `?fiesta=noche-blanca|fuegos|hogueras|faroles` se ven en desarrollo.

**Avería vieja arreglada**: la presentación de los dos comandantes salía a la vez que la mano inicial,
que la tapaba entera. Ahora la mano espera (`introPending` en `BattlePage.tsx`).

- **Pruebas**: las mismas de la nota de arriba, pasadas sobre el conjunto.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main`.

## La sala con un amigo se pacta entre los dos (24 de diciembre de 2026, Claude) — VIGENTE

Fase 14 del plan entera (G1–G8).

- **Cómo se pacta** (`src/multiplayer/lobby.ts`, `useLobbyWish.ts`): cada lado manda su propuesta y lo
  acordado sale de cruzarlas; nadie decide por el otro. Campos: hasta dos por cabeza y un veto a los del
  otro, y se sortea entre los que queden. Reglas opcionales y serie: solo si las marcan los dos.
- **Quién empieza**: abría siempre quien creaba la sala. Ahora se sortea (`startingPlayer` en
  `createMatch`) y en la revancha empieza, y elige campo, quien perdió.
- **Mazo propio en red** (`peerDeck.ts`): el invitado manda su lista entera y el anfitrión la vuelve a
  validar; si no cumple, juega con la baraja de su pueblo y se le avisa. El anfitrión no enseña la suya.
- **Marcador y serie** (`src/store/duel.ts`): cuenta por rival, con un número al azar de cada navegador;
  sobrevive a F5 y no cuenta dos veces la misma partida. Abandonar no suma a nadie.
- **Cara a cara** (`src/pages/multiplayer/FaceOff.tsx`): nombre, título, rango y dorso; los nombres
  salen también en la presentación de la batalla.
- **Guardar la partida**: botón en el resultado; se abre en Aprender. Al acabar, el anfitrión manda la
  cinta al invitado (antes no tenía repetición). La mano que cambiaba el invitado rompía la cinta: arreglado.
- **El invitado no podía usar** cartas de reacción, obras de campo ni ascenso (faltaban en
  `guestIntent.ts`). La reacción preparada del anfitrión se ve, pero no qué carta es.
- **Motor**: una partida simulada baja de 258 a 223 ms (listas de cartas hechas en `stabilizeFormation`).
  Idéntico en 98 partidas y 4.669 turnos.
- **F92** (`e2e/partida-completa.spec.ts`): una partida entera contra la IA en la pantalla de verdad.
- **Copia de seguridad** (G44): Ajustes guarda y recupera todo el progreso en un archivo.
- **Pruebas y publicación**: con el bloque de arriba.

## Los comandantes hacen lo que prometen y la marea va por rondas (24 de diciembre de 2026, Claude) — VIGENTE

- **Marea**: la fase iba por la paridad del turno, así que quien empezaba no tenía nunca Pleamar en
  su turno y el segundo la tenía siempre. Ahora va por rondas (`src/game/marea.ts`).
- **Comandantes** (`src/game/comandantes.test.ts`, 45 pruebas): Nerith no tenía pasiva en el motor;
  Torvald no devolvía el movimiento (`refresh-move-all`); Borrán cura también con hechizos o al
  responder, y no por estructuras; Zeph se mueve pero no ataca al entrar; Kessra no roba por
  reinfectar; Vaelith cuenta la Guardia prestada; Kaela nota los drenajes y Orén no le gasta la
  ocasión. Texto de Némesis aclarado: sus unidades «entran» con +1.
- **Glosario**: «Drenar» explicado.
- **La IA vuelve a ir rápida**: con las manos de diez, una partida simulada tardaba cinco veces más
  que en la web (la Liga juega cientos). `movementReach`, `attackStance` y `nexusOutOfReach`
  (`src/game/engine.ts`) calculan una vez lo que se repetía por casilla. Juega idéntico: 3.000
  turnos comparados estado a estado.
- **«Te toca»** (G7, fase 14): si llega tu turno en red y estás en otra ventana, suena una llamada
  suave y parpadea la pestaña (`src/multiplayer/useYourTurnCall.ts`).
- **Salas**: avisan si los dos jugadores tienen versiones distintas (`hasVersionGap` en
  `src/multiplayer/room.ts`).
- **Pruebas**: tsc, eslint y vitest enteros (2.530); dos instantáneas de IA actualizadas (Fimbul y
  Marea). Navegador: mazo, cámaras, manos, elecciones, arrastrar, liga, modo foto y una partida real
  entre dos jugadores por internet.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## El Ataque que ves es el que golpea, y nadie se despliega en campo contrario (24 de diciembre de 2026, Claude) — VIGENTE

- **Una sola cifra de Ataque** (`src/game/attack.ts`: `currentAttack` y `standingAttack`). La que se
  lee en la ficha es la que golpea, la que responde, la que se compara en un Desafío y la que mira
  «la unidad con más Ataque». Antes había cuatro cuentas distintas y algunas no sumaban auras.
- **Despliegue**: las unidades se despliegan solo en tu mitad (`frontRow` en `src/game/board.ts`:
  fila 4 para el jugador, 3 para la IA). Excepciones escritas en su carta: Emboscada y El Que
  Vuelve de la Pila. Lo cuentan el glosario, «Cómo se juega» y `docs/game-design.md`.
- **Pruebas desde el texto**: `orcos-cartas`, `hongos-cartas`, `enanos-cartas`, `centauros-cartas`
  y `minotauros-cartas` (`src/game/*.test.ts`), además de `attack.test.ts` y `despliegue.test.ts`.
- **Orcos, corregido**: El Que Vuelve de la Pila elige qué Despojos gasta y el Estandarte cuenta para
  su umbral; las mejoras «a los Orcos» miran el subtipo. **Hongos**: la bienvenida a la Red vale
  también al llegar andando; Gran Conexión sirve para cualquier aliada. **Minotauros**: nada que
  corregir en el motor. El Jarl, Sir Edmar y Torvi leen la mesa tal como está.
- **Partidas de ejemplo**: diez semillas nuevas en `src/learning/sampleSeeds.ts`; con las reglas de
  ahora, siete las perdía la facción que se enseñaba o no acababan. Las 28 se ganan otra vez.
- **Pruebas**: tsc, eslint y vitest enteros (2.481 en verde; 23 instantáneas de IA actualizadas, porque la
  regla de despliegue cambia las partidas); caza de estados imposibles (316 partidas, 194.000 jugadas) limpia.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Carpeta de Codex, 50 ideas nuevas y listas al día (24 de diciembre de 2026, Claude) — VIGENTE

- **Codex trabaja aparte** en `Desktop/Cronicas-Nexo-CODEX`, rama `codex/arte-y-escenarios`, con once
  bloques en su `docs/ENCARGO-CODEX-2026-12-24.md`. No puede subir nada: su envío está desactivado.
  Cuando el propietario avise: revisar su rama, corregir en el motor lo de `HALLAZGOS-CODEX.md`,
  pasar pruebas y publicar.
- **Ideas**: G1–G50 en [IDEAS-FUTURAS-2026-12-24.md](../IDEAS-FUTURAS-2026-12-24.md). **Aprobadas
  las 50** por el propietario: son las fases 14 a 19 del plan, **detrás de lo pendiente y de la fase
  13** (equilibrio y suerte, que retoma el 24 dic.: «debe haber un gran equilibrio para que se note
  la estrategia del jugador»). Las F1–F100 quedan marcadas: 91 hechas, 5 de
  multijugador aparcadas, 1 descartada (móvil) y 3 en marcha (F92 Claude; F93 y F100 Codex).
- **Plan**: las fases 9.2, 10, 11.2 y 11.3 estaban hechas y seguían como pendientes en la «Hoja de
  ruta» del juego; ya no.

## Kalevala, Goblins y Corsarios hacen lo que dicen (24 de diciembre de 2026, Claude) — VIGENTE

- **Pruebas desde el texto**: `corsarios-cartas.test.ts` (35), `goblins-cartas.test.ts` (22) y
  `kalevala-cartas.test.ts` (25), en `src/game`, con la mesa de `cardTestKit.ts`.
- **Corsarios, corregido**: todos los astilleros y muelles responden a la primera unidad del turno,
  cada uno con su cifra (el Puerto que Desaparece da escudo 2); Navegante y Gato dejan Niebla
  también si los mueve un hechizo; Nora repara la estructura que más Resistencia ha perdido.
- **Goblins, corregido**: La Fábrica y la Trampa preguntan a quién dan Petardazo; el Artillero hiere
  a su vecina con más Vida; en empate de «la más cercana», torretas y cañones preguntan; el punto al
  Nexo de la Bomba que Vuelve cae salga lo que salga.
- **Kalevala, corregido**: Sauna y Trono preguntan a quién alivian y quitan lo que más estorba;
  Louhi puede hundir a quien evita hechizos (no es un hechizo); el Río de Tuonela no actúa en
  silencio y quien volvería sin Vida va al descarte de su dueño.
- **«Cuando destruye una unidad»** (Chatarrero, Carroñero, Cazador, Snik, Kullervo…): cuenta también
  al defenderse y ya no cuenta las estructuras.
- **«Al entrar, escruta y roba»** roba después de escrutar, igual que los hechizos.
- **Textos aclarados** (sin tocar la fuerza): «con menos Vida» en vez de «más débil» o de «una
  unidad aliada» cuando la elige el juego; «hasta el final del turno» donde faltaba. El Laboratorio
  Clandestino hiere a la Infectada con menos Vida, no a la primera que encontraba.
- **IA**: escoge con criterio a quién alivia, escuda o carga de pólvora.
- **Pruebas**: tsc, eslint y vitest enteros; instantánea de IA de Enanos, Jade, Samsara y Tercios
  actualizada (cambia el desempate de curas); caza de estados imposibles (395 partidas, 247.000
  jugadas) limpia.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Escrutar y descartar son elecciones de verdad, en las 28 facciones (24 de diciembre de 2026, Claude) — VIGENTE

> Salió al revisar Kalevala, Goblins y Corsarios, pero afectaba a un centenar de cartas de todo el
> juego. También ayuda a lo que pidió el propietario sobre quedarse sin cartas útiles.

- **Qué fallaba**: «Escruta 2 y roba 1» robaba **antes** de escrutar; «Escruta 1» no servía para
  nada; «descarta 1 carta» tiraba siempre la más vieja sin preguntar; la IA no escrutaba nunca.
- **Regla**: escrutar deja cada carta **arriba** (en el orden que quieras) o la manda **al fondo**.
  Lo que se roba «después» espera a que contestes. Tu descarte lo eliges tú; el que te obliga el
  rival sigue siendo automático (la carta que lleva más tiempo en tu mano) y el glosario lo dice.
- **Fin de turno**: «al final de tu turno, escruta 1 / roba y descarta» se contesta antes de que el
  turno pase (`MatchState.endingTurn`); al contestar, pasa solo.
- **Motor**: `BoardDecision.kind` tiene `scry` y `discard`; `resolve-choice` lleva `order` y
  `bottom`. Desaparece `reorderTopCards`. La mano nueva de diez espera si aún falta robar.
- **IA** (`src/game/aiChoices.ts`): manda al fondo las fuentes que le sobran y las cartas que no
  podrá pagar, y descarta lo que menos le sirve. Al ensayar jugadas no mira el mazo.
- **Pantalla**: se hace en la barra de abajo, no en una ventana; al pasar por una carta se ve
  entera sobre el tablero. `ScryDialog.tsx` ha desaparecido.
- **Red**: el invitado contesta con `resolve-choice`. **Los dos jugadores tienen que estar en la
  misma versión** cuando esto se publique. Las cintas de repetición antiguas se descartan (v2).
- **Pruebas**: `src/game/escrutar.test.ts` (10), dos más en `DecisionBar.test.tsx`; vitest entero,
  tsc, eslint; instantánea de IA actualizada en las 22 facciones que escrutan o descartan; caza de
  estados imposibles (427 partidas, 254.000 jugadas) limpia; e2e `expansion-decisions` (6). Vista a
  1920×1080, 1366×768 y 975×810.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Colosos y Tercios hacen lo que dicen (24 de diciembre de 2026, Claude) — VIGENTE

- **Pruebas desde el texto**: `src/game/colosos-cartas.test.ts` (49) y
  `src/game/tercios-cartas.test.ts` (21), con la mesa de `cardTestKit.ts`.
- **Colosos, corregido**: Proa de Teruel responde también a los disparos; Lohuecosuco embosca a
  quien llega con una marcha de hechizo; Europejara se mueve tras golpear el Nexo o a quien
  esquiva; Rana y Xiphactinus se curan después del intercambio y no antes; Arquelón y los suyos
  amortiguan cualquier daño; Pterosaurio y Pastor cuentan como Cazadores; los Nidos notan el Nidal
  al llegar y al estar; las Crías reciben la Vida de Nido sobre la Caliza; las sendas premian a
  quien **empieza** el turno al lado; la Ciénaga cura al más herido y no regala movimiento; la
  Estrella que Cae se apaga en cuanto la destruyen; Placerias, Sanajeh y La Ley del Más Grande
  dejan elegir; la Estampida no hiere estructuras; en ámbar o congelada no se aprovecha una marcha
  de todo el ejército.
- **Palabras**: Superdepredador incluye siempre Depredar, Hambre y devorar a un aliado (T. rex y
  Megalodón lo dicen igual que los demás y el glosario lo cuenta entero).
- **Tercios, corregido**: Descarga ya no quita la línea de tiro sobre el agua; el Tambor del Último
  Relevo no regala +2 de Vida; dos Trincheras cuentan como dos; al repartir Formación no se ofrece
  a quien ya la tiene.
- **Otras facciones**: nueve cartas de Marea y Forja decían «al comienzo de tu turno» y actúan al
  final (texto corregido); «una unidad/estructura dañada recupera» pasa a «la más herida / la más
  dañada», que es lo que hace; las auras que curan a «la más herida» miran la Vida perdida.
- **Previsión del golpe**: cuenta las placas, la Proa y la Arena de Desafíos, y avisa de «Esquiva».
- **Pruebas**: tsc, eslint, vitest (1100 + 1130). Instantánea de IA de Kalevala contra Colosos
  actualizada (cambia la partida, no la IA).
- **Sigue**: Kalevala, Goblins y Corsarios.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Alba y Grillete hacen lo que dicen, y las elecciones se hacen en el tablero (24 de diciembre de 2026, Claude) — VIGENTE

> Pedido del propietario: «tienes que revisar que todas las nuevas facciones hacen lo que
> dicen, y todo ese tipo de cosas».

- **Cómo se revisa**: cada carta se prueba **desde su texto**, no desde su código, en una mesa
  vacía (`src/game/cardTestKit.ts`). Pruebas en `alba-grillete-cartas.test.ts` (67) y
  `alba-grillete-ia.test.ts` (4).
- **Corregido en el motor**, entre otras: Juramento es una elección al entrar (y se rompe al
  separarse), Gestas una por turno y Leyenda a las 3, Deserción con sus condiciones, Precio por
  su cabeza, Emboscada, Ysolde, Corvan, Relevo, Rescate, Saldar cuentas, descuento de Lysandre,
  Mercado Negro, Ilyan y Campamento al empezar el turno.
- **En todo el juego**: «al entrar» y «cuando ataca» estaban mezclados (Dragón de Escarcha,
  Basilisco, Elemental, Sirena, Envenenador, Custodio…: hacían las dos cosas). Ahora cada carta
  hace solo la suya. Curar no pasa del máximo. Silencio y Deserción callan todos los textos.
- **Regla de lectura**: si la carta dice «una unidad enemiga», elige el jugador; si dice «la de
  más Ataque», es automático.
- **Elecciones en el tablero** (`src/battle/decisionPicker.ts`, `src/pages/battle/DecisionBar.tsx`):
  sustituyen al cuadro que tapaba la mesa con desplegables de «casilla 5, 3». La barra ocupa el
  sitio de la mano, las candidatas llevan una flecha encima, las casillas se iluminan y se lee qué
  pasaría antes de pulsar. Vale con ratón, con las fichas de la barra o con flechas y Entrar.
- **Glosario**: 26 términos nuevos (Gesta, Leyenda, Juramento, Infamia, Deserción, Niebla,
  Saqueo, Red, Puerta, Retirada, Carga, Rebaño, Hambre, Nido, Trofeos, Runo…). «Guardián» y
  «Vigilancia» pasan a «Guardia», y «Vuelo» a «Volador»: una sola palabra para cada cosa.
- **Lecturas de poder**: Leyendas (con el Campeón al que menos le falta) e Infamia (con aviso
  cuando tu cabeza tiene precio).
- **IA**: apunta bien los hechizos de Alba y Grillete, usa a Ysolde en cuanto puede y guarda a
  Corvan para una pieza que lo valga.
- **Pruebas**: tsc, eslint, vitest, caza de estados imposibles limpia, e2e de elecciones a
  1920×1080, 1366×768 y 975×810.
- **Sigue**: la misma revisión con Colosos, Tercios, Kalevala, Goblins y Corsarios.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Reparto sin rachas y mano llena de fuentes (24 de diciembre de 2026, Claude) — VIGENTE

> Pedido del propietario: «la mayoría de las partidas o mi amigo o yo nos quedamos sin
> cartas para usar, y el otro tiene un montón, o no nos salen; tienes que equilibrar las
> cartas que salen».

- **Medido** con partidas IA contra IA de las 28 barajas. Turnos sin nada que jugar: 22 % en la
  web publicada (`98a6152`), 12 % con la mano nueva y el reparto, **2,5 %** con todo. Jugadores
  con tres turnos secos seguidos: 33 % → 0,6 % (392 partidas). Asientos parejos (187-184).
- **Reparto** (`src/game/deckOrder.ts`, `balancedShuffle`): fuentes por facción y cartas de
  acción por tramos de coste se reparten a intervalos regulares por todo el mazo, con azar
  dentro de cada intervalo. Se usa en la mano inicial, el cambio de mano, los robos y el
  cementerio rebarajado. Igual para los dos bandos.
- **Mano nueva**: ahora también salta cuando en la mano solo quedan fuentes (solo se juega una
  por turno y se atascaban). Las sobrantes van al cementerio y entran diez. Se probó a
  guardarlas y la mano llegaba a 20 cartas.
- Las partidas duran más: de 49 a 63 medios turnos de media entre IA.
- Partidas de ejemplo de Aprender vueltas a elegir (Nexos a 14). La prueba de invariantes cuenta
  ahora por carta: las resucitadas estrenan identificador y las hundidas esperan aparte.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Nexo nuevo: atacado, dañado y destruido (24 de diciembre de 2026, Claude) — VIGENTE

> Pedido del propietario: «cuando el nexo está siendo atacado hay que cambiarlo, y su
> destrucción y todo lo que tiene que ver».

- **28 monumentos** en `public/assets/nexus/<facción>.glb` (14 MB en total), generados por
  `tools/nexo/generar.py` con el contorno de `src/battle/nexusForms.ts`. Siete familias:
  garra, columna, cristal, raíz, ola, alero y bloque. Para rehacerlos:
  `blender -b --python tools/nexo/generar.py -- public/assets/nexus todas` (20 s).
- Cada modelo es **una sola malla ya partida** en 75–91 trozos; una tabla dice dónde está cada
  uno, cuándo cede y dónde cae, y los mueve el sombreador (`src/battle/nexus/nexusMaterial.ts`).
  Pasa de unas 25 llamadas de dibujo por Nexo a 4 en reposo y de 4 luces a 2.
- **En vida**: runas del zócalo que se apagan de izquierda a derecha con la Vida; grietas por las
  que sale luz; trozos que caen a los lados y vuelven a su sitio al curarse; latido con 10 o menos.
- **Golpe**: escudo de panal que se enciende donde entra el golpe, onda en el suelo, esquirlas.
- **Caída** (`nexusTimeline.ts`, 2,7 s): traga luz, revienta, haz, onda por el tablero y cráter.
  Durante la caída se apartan paneles, mano y parte de duelo (`data-nexus-fall`), que la tapaban.
- La chapa con la Vida ya no tapa la corona: la del rival va encima y la propia al pie.
- Retirados `NexusCrown`, `NexusRupture`, `NexusFractures` y `nexusRubble` (están en Git). La
  columna de luz del Nexo propio se conserva igual.
- **Publicado**: sí, el 24 de diciembre de 2026 en `origin/main` (https://sefiro888.github.io/cronica-de-claude/).

## Multijugador de vuelta con Supabase nuevo (23 de diciembre de 2026, Claude) — VIGENTE

> El propietario lo pidió el 23 dic.: «vamos a conectarlo a supabase para que podamos jugar
> con mi amigo». Deja de estar aparcado.

- **Proyecto**: `cronica-de-claude` (`vzyhmdlxwszcrqsrchtr`), París, plan gratuito (0 al mes),
  en la organización `cronicas-del-nexo` del propietario, creado con el conector de Supabase.
  El proyecto pausado «proyecto nexo» es del juego original: no tocarlo.
- Solo se usa Realtime (canales con presencia y difusión). **No hay tablas ni datos guardados.**
  La clave de `supabaseClient.ts` es la pública, pensada para ir en la web.
- **Aviso**: el plan gratuito pausa el proyecto tras una semana sin uso, y si se deja pausado
  mucho tiempo se borra (así murió el anterior). Se reactiva desde el panel de Supabase.
- **Invitación por enlace** (`invite.ts`): `/multiplayer?sala=CÓDIGO`. La sala, crear y unirse
  están ahora arriba de la página; antes «Entrar a la batalla» quedaba debajo de los mazos.
- **Corregido**: con un mazo propio elegido la partida en red no empezaba nunca
  (`onlineDeck.ts` usa entonces la primera baraja del juego).
- **Corregido**: al retomar una partida en el turno del rival, este movía antes de que la
  escena estuviera lista y la carta robada no se veía volar.
- **Pruebas** (`RUN_LIVE_PVP=1`): partida completa entre dos navegadores por el servidor real,
  con reconexión y revancha. Las dos pruebas estaban anticuadas: comparaban cartas y semilla
  que viajan ocultas desde la mejora 136.
- **Publicado y comprobado** en la web real (`98a6152`): dos navegadores por el enlace, en la
  misma partida. Actions en verde.
- **Corregido después, pendiente de publicar**: la primera visita recargaba la página al
  instalarse el juego y se perdía la sala recién creada (`services/liveUpdate.ts`: ni en la
  primera visita ni con sala abierta); y tras esa recarga cada uno veía su propio escenario.
  No se publica mientras el propietario esté jugando: una versión nueva recarga la página.
- **Limitaciones**: en red solo barajas del juego (ni mazos propios ni híbridos).

## Imagen y sonido: el tablero respira (23 de diciembre de 2026, Claude) — VIGENTE

Fase 8 del plan completa. La fase 7 (`7d6a350`) está **publicada**; esta va detrás.

- **Puerta del menú a la batalla** (`src/layout/Threshold.tsx`, `thresholdStore.ts`): el
  campo de tu facción partido por una grieta de luz. `ScenePrecompile` avisa cuando los
  materiales están compilados y entonces se abre: el tirón de carga queda detrás. El cara
  a cara no empieza hasta que se abre. No sale al recargar ni con movimiento reducido, y
  si nadie avisa se abre sola. `LoadingArt` sustituye a «Abriendo la crónica…».
- **El tablero respira**: `FieldAir.tsx` (sombras de nubes en 15 campos, bruma en 11 que
  se aparta de las unidades), `LiveFlame.tsx` (llamas vivas), `idlePose.ts` (nueve formas
  de esperar según la criatura), `FactionTrail.tsx` (motas de la facción al elegir).
- **Casillas con luz** (`cellLight.ts`): la losa ya no se pinta entera de azul o verde; la
  luz corre por el canto y se ve el suelo. Punto = mover, punta = desplegar.
- **Estandartes** (`FactionBanner.tsx`): paño que ondea con la Esencia de cada bando, en
  lugar del rombo liso.
- **Caldera**: columnas de basalto con su textura y resplandor de lava desde abajo
  (`lavaUnderlight.ts`). **Humo con volutas** (`smokeTexture.ts`) en los once campos que lo
  usan. Ojo: liberar una geometría compartida a mitad de carga hacía desaparecer las
  columnas en una de cada dos entradas; por eso `basaltPrism()` se guarda para la sesión.
- **Mano inicial**: las cartas devueltas vuelan al mazo (`CardsHome.tsx`) y el mazo se
  baraja. Se quitaron tres avisos que decían lo mismo a la vez; los consejos ya no salen
  en el recuadro rojo de los errores.
- **Subir de rango** (`RankCeremony.tsx`): nota `rango` en `settle()` y ceremonia encima
  del resumen, 3,4 s y sin estorbar los botones.
- **Retrato del comandante**: se raja y late en rojo con 8 de Vida o menos; brilla al ir
  cuatro por delante. **Ficha**: palabras clave animadas y botón «Fondo» (2560 × 1440,
  `utils/wallpaper.ts`). **Menús**: detrás, la tierra de tu última facción.
- **Sonido**: voces de criatura propias (`tools/audio/criaturas.py` → `audio/criaturas`),
  un sonido por palabra clave, campana al superar un piso de la Torre, fundido de música.
  Sin la grabación una criatura calla: no hay rugido sintetizado de repuesto.
- **Fallo corregido**: un `selectedDeckId` guardado que ya no existe empezaba partidas sin
  fin y dejaba la pantalla en blanco. Ahora vuelve al primer mazo.
- Pruebas nuevas: `idlePose`, `lastFaction`, `wallpaper`, voces y rango; e2e `umbral.spec.ts`.

## Progresión y extras, y la batalla en la ventana del propietario (23 de diciembre de 2026, Claude) — VIGENTE, PUBLICADO

Fase 7 del plan completa. Todo lo anterior (hasta la presentación definitiva, `09cafec`)
está **publicado** desde el 23 de diciembre.

- **Fallo grave corregido**: la batalla exigía 1180 px de ancho. En la ventana real del
  propietario (unos 975 px) el panel derecho, con **«Finalizar turno»**, quedaba fuera de
  la pantalla y la mano inicial salía cortada. Entre 761 y 1179 px los paneles se
  estrechan y todo cabe. Prueba: `e2e/ventana-portatil.spec.ts`.
- **Progreso** en `src/progress/` (clave local `cronicas-nexo-progreso`): misiones del día,
  temporadas por estación, desafío por escaramuza, medallas por escenario, primera
  victoria, semana, victorias de siempre por facción y comandante. `settle()` se llama al
  anotar cada partida. No hay castigo por faltar ni nada que comprar.
- **El rango de facción ya no puede bajar**: salía del historial, que solo guarda
  cincuenta partidas. Ahora sale de `factionWins`.
- **Mazos temáticos** (`themeDecks.ts`): 28, con nombre y lema; la lista se calcula por
  tema y curva, siempre igual. Se recogen en Mazos al ser Campeón (10 victorias) y
  descubren las cartas que falten.
- **Narrador** (`narrator.ts`, `Narrator.tsx`): frase del lugar al empezar y una por giro
  (mitad del Nexo, último aliento, empate, partida larga). Espera a que no haya
  animaciones. Interruptor en Ajustes.
- **Laurel de rango** (`RankLaurel.tsx`) alrededor del retrato en batalla, frase y
  perfil. Nunca en una carta ni en el tablero.
- Decisiones tomadas sin el propietario: el reto diario sigue dando el sobre y las
  misiones dan Esquirlas; las temporadas repiten premios cada año para que nadie los
  pierda; si un desafío no sale, no se dice nada; el mapa del mundo es el Atlas y no una
  página más.

## La presentación definitiva, con los vídeos del propietario (23 de diciembre de 2026, Claude) — VIGENTE

- La versión de «marionetas» **fue rechazada** («movimientos extraños, nada reales»).
  Esta la sustituye: **96 s** a 1080p con los **nueve vídeos que el propietario hizo con
  Gemini**, ilustraciones de cartas en movimiento (volcán, ventisca, Duna, aurora,
  corsario, grulla, ballena, coral, oso…), el Santuario en 3D, el sobre y el asedio.
- Decisiones del propietario: sus vídeos tienen **prioridad y salen todos**; nada que
  cueste dinero; **letras sin dorado**: marfil y luz, con la esencia y el nombre de la
  facción («me gusta el toque nuevo»). El título final y el de la puerta van igual.
- Archivos: `public/assets/intro/nexo-1080.mp4` (80 MB) y `nexo-ligera.mp4` (36 MB, 720p,
  para ventanas pequeñas y ahorro de datos). Nombre nuevo para que nadie vea la versión
  vieja guardada en su navegador.
- Cómo se hace, en `tools/intro/`: `planos.py` y `templo.py` ruedan el 3D con Blender;
  `clips.py` pasa los vídeos a 30 fps y 1080p; `partitura.py` y `orquesta.py` sintetizan
  la música y mezclan debajo el sonido propio de cada vídeo; `montaje.mjs` lleva el guion
  (`PLANOS`, `GOLPES`, `ROTULOS`, `NEGROS`), los efectos y los rótulos; `codifica.py` da
  los MP4. Los fotogramas intermedios viven en el temporal y **no** se guardan: para
  cambiar un plano 3D hay que rodarlo otra vez (la sala, el título y el remolino, unos
  40 minutos cada uno).
- Los originales del propietario están en `tools/local/gemini/` (ignorado por Git).
  **Vendrán más**: `6-barco.mp4` iría en lugar del corsario (28,8 s) y `7-carga.mp4` al
  empezar la batalla (72 s). Cada vídeo nuevo ocupa el sitio de una ilustración.
- El sonido no se ha podido escuchar: solo se han medido niveles (−11,5 dB de media,
  −0,5 dB de pico) y que cada golpe cae en su imagen.

## Saira, Maera y las láminas alternativas (23 de diciembre de 2026, Claude) — VIGENTE

- **Saira, Flecha del Ocaso** (Centauros, Nexo 34): la primera unidad que mueves cada
  turno gana Retirada; poder «Última luz», 3 de daño y roba 1. **Maera, la del Farol**
  (Corsarios, Nexo 34): la primera presa de cada turno deja Niebla donde cayó y cura 2;
  poder «Luz entre la bruma», Niebla bajo los suyos, roba 1 y cura 2. Sus retratos eran
  propuestas guardadas; Sairon y Marek siguen siendo los principales.
- **Láminas alternativas (6.7)**: 27 ilustraciones terminadas que no llevaba ninguna
  carta, en `public/assets/cards/variantes/`. Se descubren con Esquirlas (lo mismo que
  forjar una carta de esa rareza) en la ficha, se alternan cuando se quiera y tienen sala
  en el Álbum. Es solo visual. `withBase` resuelve la lámina elegida, así que cambia a la
  vez en tablero, mano, historial y menús; dentro de la partida no se puede cambiar.
- Descartadas como variante: las cuatro de Corsarios con setas por medio (error de origen
  ya anotado en `SEIS-FACCIONES-EN-CURSO.md`) y las que repetían personaje en Hongos.
- 6.8 y 6.9 cerradas sin hacer, con su motivo en el plan.
- Pruebas: `artVariants.test.ts`, `alt-commanders.test.ts`. Visto a 975 × 810 y 1920 × 1080.

## Ghorza, elegir comandante en Mazos y diez láminas limpias (23 de diciembre de 2026, Claude) — VIGENTE

- **Ghorza, Memoria de la Pila** (Orcos, Nexo 34): la primera unidad propia destruida
  cada turno cura 2; poder «Pasar lista», roba según los umbrales de Trofeos y cura 3.
  Es alternativa: Ghorak sigue siendo el principal. Pruebas en `alt-commanders.test.ts`.
- En **Mazos** se puede elegir comandante (antes solo en Jugar, y Mazos enseñaba siempre
  al de serie). La imagen del mazo para compartir usa el elegido. Jugar explica ahora
  también su poder, no solo la pasiva.
- **Láminas con letreros pintados**: nueve cartas antiguas de Furia y Arcano llevaban
  marcos y textos en inglés dentro del dibujo («Magma Drake», «Lava-Stalker»,
  «The Cosmic Archmage»…) y «Reparto del botín» el aviso «Guárdala como…». Recortadas
  por dentro del marco y limpiadas. Los originales están en el historial de Git.
  «Erupción Volcánica» sigue siendo un grabado en blanco y negro: buena candidata a
  lámina nueva del propietario.
- Repasadas las franjas inferiores de las 1.455 láminas: no queda ningún otro letrero.
- Pruebas: tipos, estilo y 1.903 unitarias en verde. Visto a 975 × 810 y 1920 × 1080.

## Mazos híbridos y la Leyenda de cada pueblo (23 de diciembre de 2026, Claude) — VIGENTE

- **Híbridos (46)**: en el editor se elige un pueblo aliado. Límites en
  `deck-validation.ts`: 12 cartas de acción y 10 fuentes suyas; la facción del mazo es
  siempre la del comandante. El sello del mazo compartido enseña los dos emblemas.
- **Leyendas (49)**: `src/game/legends.ts` señala una mítica existente por pueblo, con
  su sobrenombre. Sala propia en el Álbum, filtro en la Galería y distintivo en la
  ficha. No cambia reglas ni probabilidades.
- El **instalador** (150) queda aparcado por decisión del propietario hasta que el
  juego esté definitivo.
- Pruebas: tipos, estilo y 1.900 unitarias en verde; e2e de mazos.

## Ficha de carta rehecha, y el coste que se imprimía mal (23 de diciembre de 2026, Claude) — VIGENTE, PUBLICADO (`2e5f561`)

- El propietario mandó tres capturas de la ficha ampliada: «mejorar muchísimo más,
  que sea más atractiva, fantasía». Además estaba rota: su ventana mide unos
  **975 × 810 px** (portátil al 150 %) y ahí la botonera tapaba el título, las reglas
  pisaban la ilustración y el dorso era un panel vacío. **Desde ahora toda pantalla
  se comprueba también a 975 × 810.**
- Ahora es una vitrina a pantalla completa en el mundo de la facción: la carta es un
  objeto sobre una peana de runas, con marco de oro, que entra girando desde su dorso
  y se inclina con el ratón; a la derecha, cifras en medallones, reglas en pergamino y
  cada palabra clave explicada. Las 130 ilustraciones cuadradas tienen su propio marco.
  Se pasa de carta con ‹ › o las flechas en Galería, Álbum y Mazos.
- Código: `CardInspector.tsx`, `src/components/inspector` (`InspectorWorld`,
  `CardShowcase`, `cardWalk`). Orfebrería modelada en Blender: `tools/interfaz`
  (`piezas.py` → `empaqueta.py`; `pergamino.py`) → `public/assets/interface/*-v1.webp`.
- **Fallo serio corregido**: 1126 de las 1387 cartas imprimían solo la parte genérica
  del coste (el Coloso de la Necrópolis cuesta 6 y ponía 4), porque la lista de
  facciones de `Card.tsx` se quedó en las seis primeras. El motor siempre cobró bien.
  Una prueba compara ahora el coste impreso y el real de todo el catálogo.
- Textos: seis cartas decían «propuesta pendiente» en nombre y cita (Escarabajo de la
  Costra Verde, Marca del Último Contagio, Chispazo por la Puerta de Atrás, Jabalí
  Cohete Desbocado, Alonso el Gastador del Vado y Pasillo de Picas); unas 250 citas
  salían con comillas dobles; 13 subtipos seguían en inglés.
- Galería con la cabecera viva de los modos y filtros legibles; «Carta por descubrir»
  con la misma sala; la sala de duelo cabe entera a 975 × 810.

## Portada y modos de juego, por fuera y por dentro (23 de diciembre de 2026, Claude) — VIGENTE

- El propietario pidió «mejorar mucho la interfaz del comienzo, donde están los
  modos de juego, y entrar en cada uno». Ahora:
  - **Portada**: la pintura del Nexo se mueve (cascadas, mar, nubes, fuego, magia)
    y debajo hay seis puertas con emblema 3D y su estado real: reto de hoy, piso de
    la Torre, jornada de la Liga, lecciones, escenarios y sobres por abrir.
  - **Jugar**: sala de duelo. Los dos comandantes a pantalla completa sobre el
    escenario elegido, dificultad, escenario, carácter y reglas en el centro, y las
    28 facciones para elegir por ti o por el rival. Todo cabe sin bajar.
  - **Torre**: camino a la cima con la cara de cada rival; modalidades ilustradas.
  - **Liga**: el partido de la jornada es un cara a cara.
  - **Aprender y Atlas**: cabecera con pintura viva y emblema. En el mapa del Atlas
    los rótulos ya no se pisan.
- Los textos de estas páginas eran de 7 a 11 px: el mínimo sube a unos 12,5–13 px.
- Código: `src/components/living` (pintura viva: imagen fija + mapa `-vida.png`, WebGL 2,
  0,6–0,8 ms por fotograma; se para fuera de pantalla, con movimiento reducido o
  calidad baja), `ModeHero`, `FactionFaces` (selector común de Jugar, Torre y Liga),
  `src/pages/home/ModeGates`, `src/pages/play`, `src/pages/tower`, `src/utils/commanderArt.ts`.
- Arte: nada nuevo pintado. Emblemas hechos en Blender (`tools/emblemas`); mapas de
  movimiento, caras y recortes desde las láminas existentes (`tools/pinturas`).
- Corregido de paso: «26 facciones»/«25 jornadas» en la Liga y «Diecinueve
  territorios» en el Atlas (son 28 y 27; ahora salen del catálogo); el «· prueba» de
  seis mazos y cinco comandantes que ya son facciones completas (los `id` no
  cambian); y el texto «ARCHIVO: rufian…» impreso en la carta Rufián de Primera Línea.
- Pruebas: `e2e/portada-modos.spec.ts` y `e2e/expansion-selection.spec.ts` (reescrita).
- Publicado (`d6654ca`), con Actions en verde.

## Descubrir una carta: una escena por facción (23 de diciembre de 2026, Claude) — VIGENTE

- Al propietario no le gustaban las rayas del fondo. Ahora hay 28 escenas
  propias que nacen del borde de la carta: lava que se agrieta (Furia), rosetón de
  vidriera (Orden), agujero negro (Vacío), dragón dorado (Jade), calendario de
  piedra (Quinto Sol), engranajes (Forja), alas (Alba), cadenas que se rompen
  (Grillete)… Cuanto más rara es la carta, más pantalla ocupa.
- Código en `src/components/reveal`: `revealScenes.ts` (las escenas, en GLSL),
  `revealRenderer.ts` (WebGL 2), `revealParticles.ts` (hojas, plumas y ascuas por
  delante) y `RevealEffect.tsx`. Con movimiento reducido es una imagen quieta; sin
  WebGL queda el fondo desenfocado. Si el equipo va justo baja la resolución de la
  escena. Medido: 158–168 fotogramas por segundo en este equipo.
- Las láminas antiguas (480 px) ahora crecen hasta el 62 % del alto.
- Corregidas 55 citas de Alba y Grillete que salían con comillas dobles «« »».
- Pruebas: `e2e/revelado-facciones.spec.ts` compila y pinta las 28.

## Obstáculos nuevos en los 28 escenarios (23 de diciembre de 2026, Claude) — VIGENTE

- El propietario pidió obstáculos «mucho mejor dibujados o creados». Ahora hay
  56 modelos propios hechos en Blender: una ruina y un parapeto por escenario
  (obsidiana con lava en la Caldera, león y tejado en Jade, yelmo caído en la
  Acrópolis, cañón y gaviones en los Tercios, cráneo de saurio en Colosos…).
- Al derribar una ruina se deshace trozo a trozo. Si un modelo no llega a
  descargarse, se ve una silueta sencilla y la partida sigue.
- Sustituyen a los escaneados (guardados en `assets-source/obstaculos-escaneados`),
  a las coberturas de figuras geométricas y al remate de facción de las ruinas.
- Cómo se generan: [OBSTACULOS-3D.md](../OBSTACULOS-3D.md). Vistos los 28 dentro del
  juego a 1366 × 768 y varios a 1920 × 1080.

## Vídeo de apertura nuevo (23 de diciembre de 2026, Claude) — SUPERADO por «La presentación definitiva»

- El propietario encontraba el anterior «cutre y triste». Rehecho desde cero:
  15 figuras recortadas de sus láminas y 11 láminas enteras, articuladas con
  huesos y telas, luz sobre el relieve, fuego, niebla, cascotes, cámara lenta en
  el duelo de Kaela contra el Arcángel, cartas de las que sale su criatura y
  final con todos los héroes. Música original sintetizada (sin muestras ajenas).
- Archivos: `public/assets/intro/cronica-1080.mp4` (49 MB) y `cronica-ligera.mp4`
  (24 MB, 720p). Cambian de nombre para que ningún navegador enseñe el viejo.
- Para volver a generarlo: `tools/local/presentacion-2` (fuera de Git). Escenas en
  `main.js`, motor en `motor.js`, música en `musica.py`, recortes en `recorta.py`;
  `node render.mjs 0 2844 1 final 5` tarda un minuto y se une con `ffmpeg`.
- Publicado.

## Reglas opcionales, Aprender y solo PC (23 de diciembre de 2026, Claude) — VIGENTE

- **El juego es solo para PC.** Decisión del propietario: la versión móvil se
  olvida para siempre (ver AGENTS.md). Las pruebas `e2e/*mobile*` ya no corren.
- **Fase 4 terminada.** Página `/aprender`: una partida de ejemplo por facción,
  cuestionario con título y marco, y «Cómo funciona» en la ficha de cada carta
  (`src/learning`).
- **Fase 5 terminada, con 6.2, 6.4 y 6.6.** Trece reglas opcionales, todas
  apagadas de serie, en Ajustes → Reglas opcionales. Viajan dentro de la partida
  (`MatchState.rules`); sin ellas la partida es idéntica a la de siempre y hay
  una prueba que lo fija. La IA las usa y no mira la reacción preparada del
  rival (`hidePreparedReaction`), igual que los consejos y el plan de turno.
  No se aplican en Liga, Torre, lecciones ni partidas entre personas.
- Pruebas: 30 del motor (`optionalRules.test.ts`), con la IA acabando partidas
  con las trece a la vez, y `e2e/reglas.spec.ts`.
- **Siguiente:** rehacer desde cero el vídeo de apertura. Al propietario el
  actual le parece flojo: quiere las figuras de las cartas animadas y un tono
  mucho más épico. Después, el resto de las fases 6 a 12.

## Fases 1, 2 y 3 del plan, y vídeo de apertura (23 de diciembre de 2026, Claude) — VIGENTE

El propietario encargó hacer el plan entero sin preguntar y, además, un vídeo
de presentación al abrir el juego. Hecho en este tramo:

- **Fase 1.** Las 524 cartas nuevas con habilidades reales y pruebas, sobres de
  facción, Esquirlas y forja, siluetas, álbum por estanterías, taller de mazos,
  premios por retos, logros y Liga, y las facciones Alba y Grillete completas.
- **Presentación en vídeo** (`src/intro`, 84,5 s, montada con el arte, los
  medallones y la música del juego). Sale la primera vez, se salta con
  cualquier tecla y se puede volver a ver desde Ajustes. Los generadores están
  en `tools/local/presentacion`, fuera de Git.
- **Fase 2.** `src/game/aiStrategy.ts`: Difícil y Maestro planean el turno,
  protegen lo valioso, farolean y aprenden de cómo juegas (memoria local).
  Maestro gana el 78,6 % de las partidas contra el Maestro anterior.
- **Fase 3.** Ataques claros de un toque, plan de turno (`src/battle/orders.ts`),
  previsión de lo que saltará y de a quién toca una carta
  (`src/battle/foresight.ts`), reanudar la animación a medias.
- **Fase 4, a medias.** Consejo del experto con motivo
  (`src/game/expertAdvice.ts`), glosario visto y tabla de contrarios.

Decisiones tomadas sin preguntar, por si el propietario quiere cambiarlas: el
sobre «general» es ahora de la facción jugada; abandonar no da sobre; «el rival
aprende» viene encendido y la dificultad adaptable, apagada.

Fallos encontrados de paso y corregidos: Alba y Grillete no salían en la portada
y su suelo propio no se usaba; las cartas vistas del rival se contaban dos
veces; Maestro no se podía elegir en Jugar.

## Plan de acción único (23 de diciembre de 2026, Claude) — VIGENTE

El propietario pide reunir todo lo pendiente en un solo plan para que otra
conversación lo haga entero, sin parar y sin preguntar. Está en
[PLAN-DE-ACCION-UNICO-2026-12-23.md](../PLAN-DE-ACCION-UNICO-2026-12-23.md):

- unos 150 puntos en 12 fases, empezando por los sobres, las cartas
  bloqueadas y el editor de mazos;
- reúne las 🔴 y 🟡 de la checklist, F1–F100 y los asuntos sueltos;
- el **multijugador queda aparcado** (135 y F87–F91).

**Quien retome el trabajo debe empezar por ese plan.**

**Actualización del mismo día:** el trabajo de `cronicasss` ya está **copiado
a este proyecto, sin commit**: 85 archivos modificados y 1761 nuevos. `tsc` y el lint
pasa. Lo siguiente (pruebas, revisión, commits y subida) está en el punto 1.1
del plan.

## Sobres y cartas por descubrir: decisiones y trabajo encontrado (23 de diciembre de 2026, Claude) — VIGENTE

El propietario ha contestado a la propuesta de los sobres:

- victoria, 2 sobres; derrota, 1;
- editor de mazos, sí;
- no inventar más cartas: algunas de las que ya hay en cada facción quedan
  bloqueadas hasta salir en un sobre.

Al buscar sus ilustraciones apareció **trabajo grande sin guardar en Git** en
`Desktop\Cronicas-facciones\cronicasss`. Es una copia de este repositorio
que solo tiene el remoto `cronicas-nube`, y contiene:

- 524 cartas nuevas;
- 581 ilustraciones convertidas;
- las facciones Campeones del Alba y Proscritos del Grillete;
- sobres de facción, Esquirlas y editor de mazos.

Todo el detalle está en [CARTAS-POR-DESCUBRIR.md](../CARTAS-POR-DESCUBRIR.md).
**No se ha tocado nada; queda a la espera de la orden de trabajo larga del
propietario.** Al traerlo, hacerlo a este repositorio y nunca a
`cronicas-nube`.

## Enjambre descartado (23 de diciembre de 2026, Claude) — VIGENTE

Decisión del propietario: **olvidar la facción Enjambre** («La Corte de
Quitina»). No se da de alta ni se vuelve a proponer. `docs/FACCION_ENJAMBRE.md`
queda marcado como histórico. La carta «Enjambre de Moscas» de Plaga es otra
cosa y sigue en el juego.

## El parte de combate ya no tapa las cartas (12 de diciembre de 2026, Claude) — VIGENTE

El propietario mandó dos capturas del duelo. Lo que quería enseñar era que el
parte de abajo tapaba cosas; el «0 de daño» salía porque el golpe aún no había
llegado.

- **Parte entre las cartas.** En escritorio el parte mide como mucho el hueco
  entre las dos cartas del duelo (`CombatReport.module.css`). Antes, a lo ancho,
  tapaba «VIDA 4 → 1», «¡Contraataca!», «Vínculo vital», «Guardia» y
  «Perforar». Si el parte queda estrecho (consulta de contenedor ≤ 660 px), se
  quitan los retratos, que ya están grandes al lado, y los nombres pasan a dos
  líneas en vez de cortarse.
- **Rareza en la placa.** «Tu bando · Rara» va en una sola línea; en una
  tercera fila se salía de la placa (`CombatDuel.tsx`).
- **Combo encima del parte.** El aviso «Combo ×N» queda por encima del borde
  y ya no tapa «A distancia · Alcance».
- **Golpe en camino.** Mientras la embestida o el proyectil aún no han llegado,
  el parte dice «Lanza el golpe…» y «El golpe va en camino…» con la cifra de
  Ataque, en vez de «0 de daño», «Sale ileso» y «No recibe daño». Se hace con
  `awaitingHit` y `hitIncoming` en `presentation.ts`; el director le pasa la
  cola pendiente.
- **Pruebas.**
  - Nueva prueba unitaria del golpe en camino.
  - `e2e/parte-choque.spec.ts` comprueba que el parte no se solapa con ninguna
    de las dos cartas a 1366 × 768.
  - Pasan tsc, lint, vitest (1654) y la compilación.
  - Pasan las e2e del combate (combat-effects, duelos-y-poderes, parte-choque y
    battle-ui).
- **Decisión del propietario (12 dic.).** La franja clara que cruza el centro
  del tablero (la columna de luz del Nexo propio, `NexusCrown.tsx`) se queda
  como está: no atenuarla ni quitarla.

## Peticiones con capturas del propietario (11 de diciembre de 2026, Claude) — VIGENTE

Hecho y probado (checklist 255–262):

- **Cristales de Esencia que estallan** al gastarse, con ocho estilos según la facción. Se ven en el tablero y en el panel «Reserva de Esencia». Prueba `e2e/esencia-estallido.spec.ts`.
- **Botón «Rematar»**: no atacaba. La escena del golpe de gracia reiniciaba su temporizador con cada redibujado. Ahora sale la escena y el ataque se hace solo. El botón es más vistoso. Prueba `e2e/rematar.spec.ts`.
- **Panel «Qué hace»**:
  - la firma de facción va en un medallón con el emblema de la facción;
  - los cambios de las unidades van en píldoras pequeñas con su símbolo.
- **Marcador de daño y sello de baja** con cifras rectas y más presencia.
- **Avisos de efecto** opacos; el contraataque lleva su propio término.
- **Menú**:
  - tema nuevo, con melodía sobre cuatro acordes de fondo; solo el menú usa acordes;
  - campanilla al elegir una opción y roce al pasar el ratón.
  - Las páginas Jugar y Torre ya no suenan doble.
- **Estadísticas**: el daño causado ya no suma el daño sobrante. Una partida de Colosos marcaba 1192.
- **Análisis de cuatro partidas** en [ANALISIS-PARTIDAS-2026-12-11.md](../ANALISIS-PARTIDAS-2026-12-11.md). Lo principal: la IA casi no ataca el Nexo rival. Queda pendiente de que decida el propietario.

Decisiones del propietario:

- **La Liga contra la IA deja de estar aparcada** (checklist 263). Decidido:
  - 26 facciones, todos contra todos y a una vuelta;
  - los 8 primeros juegan la copa, con cruces por sorteo, eliminación directa y cada cruce al mejor de 3;
  - si el jugador no se clasifica, ve la copa simulada.
- Se detalla en [LIGA-CONTRA-IA.md](../LIGA-CONTRA-IA.md).

Después, la misma noche:

- **264, hecho**: las fichas de facción de Ilustraciones llevan el retrato de su comandante, el emblema y el recuento de ilustraciones.
- **265, propuesta**: cartas por descubrir en sobres de facción. Está en [CARTAS-POR-DESCUBRIR.md](../CARTAS-POR-DESCUBRIR.md) y espera las respuestas del propietario. Él prepara 520 ilustraciones nuevas, 20 por facción.
- **263, Liga, en curso**. Hecho:
  - la lógica (`src/league/league.ts`): calendario por el método del círculo, clasificación con desempates y copa sorteada al mejor de 3;
  - la simulación IA contra IA (`simulate.ts`, unos 40 ms por partido);
  - la temporada guardada (`src/store/league.ts`);
  - la pantalla (`src/pages/LeaguePage.tsx`).

  Una temporada simulada entera llega a campeón en 6,5 s (`RUN_LEAGUE_FULL=1`).

  Falta:
  - enlazarla al menú (`/liga`) y a la batalla (`?liga=1`, con `src/league/battle.ts` ya probado);
  - la prueba de navegador.

  No se ha enlazado aún para no tocar la batalla durante la batería completa de pruebas.

**Liga terminada y publicada** (mismo día, más tarde):
- tiene su entrada «Liga» en el menú, con el icono de copa, en la ruta `/liga`;
- el partido propio se juega en `/battle?liga=1`. El rival y el escenario (el del local) los pone el calendario;
- la partida lleva una marca (`leaguePreparation`), así que recargar no crea otra;
- al terminar se anota una sola vez y el diálogo ofrece «Volver a la Liga».

Pruebas:
- batería completa e2e antes del enlace: 251 pasan y 0 fallan;
- después del enlace: `e2e/liga.spec.ts` (empezar, jugar, ganar y ver la jornada 2 con 3 puntos), Torre, inicio, lecciones, battle-ui, rematar e ilustraciones, 16 de 16;
- vitest: 1640 pasan;
- build: correcta.

**Repaso de la Liga** (11 dic., madrugada; el propietario pidió «haz mejoras por orden de prioridad, no pares»):
- **Fallo arreglado:** «Continuar partida» en la portada abría un partido de Liga a medias como escaramuza y se perdía. Ahora va a `/battle?liga=1`.
- **Copa a la vista:**
  - la copa simulada avanza una partida cada 0,9 s (`CUP_STEP_MS`) y el cruce recién jugado destella;
  - semifinales y final muestran «Por decidir» hasta que se juegan;
  - al acabar la liga se dice tu puesto final y si entraste en la copa;
  - el botón de jugar ya no espera a que termine la simulación del resto.
- **Portada:**
  - bloque de la Liga con los 26 emblemas y cómo va tu temporada;
  - Novedades del 11 de diciembre.
- **Móvil:** la clasificación muestra puesto, facción, PJ, G y puntos, y el partido se pone en columna. La prueba mide el borde derecho real, porque la página recorta con `overflow-x: clip` y el ancho de desplazamiento no lo detecta.
- **Pruebas:**
  - `e2e/liga-copa.spec.ts`: liga entera por código hasta la copa y la copa hasta el campeón;
  - `e2e/liga.spec.ts`: jornada, portada y móvil;
  - más Torre, lecciones, battle-ui, rematar e inicio, 12 de 12;
  - vitest: 1640 pasan;
  - build: correcta.
- Publicado en `origin`.

**97 · campos nuevos, otro paso:**
- Capturas a 1600 × 900 de los siete campos nuevos, con una prueba temporal ya borrada.
- En la Caverna del Micelio, los diez huecos mostraban un plano morado liso. Nuevo `src/battle/scenarios/MyceliumChasms.tsx`:
  - fondo con brillo radial que respira;
  - dos hebras finas de micelio por hueco;
  - siete esporas que suben;
  - tres mallas instanciadas, quietas con movimiento reducido.
- El abismo de la Puerta Profunda no se toca: su nota dice que se dejó oscuro a propósito.
- Pruebas:
  - vitest de `src/battle`;
  - e2e de hongos (cruces y humo), scenery-renewal, scenario-preload y battle-ui, en verde.

**Diez mejoras de golpe** (11 dic.; el propietario pidió «sigue con el orden de prioridades y haz unas 10 de golpe, las que veas más importantes»):

1. Una temporada guardada que ya no encaja (facciones cambiadas o guardado dañado) se descarta al cargar y el historial se conserva (`isUsableSeason`, `merge` del store).
2. Tu calendario: los 25 partidos con resultado y diferencia de Nexo, con la jornada en curso marcada.
3. La ficha del rival junto a «Jugar el partido»: puesto, puntos, racha y cómo acabó vuestro partido de liga.
4. Al empezar se elige comandante: los dos de cada facción, con `setCommander`, igual que en Jugar.
5. Resumen de tu temporada al acabar la liga: puesto, victorias, mejor racha, mejor victoria y hasta dónde llegaste en la copa (`seasonSummary`).
6. El diálogo de final de un partido de Liga dice cómo quedas: «Liga: vas N.º con P puntos» o el marcador del cruce de copa (`leagueStandingNote`).
7. Abandonar la temporada pide confirmación dentro de la página, no con la ventana del navegador.
8. Accesibilidad de la Liga:
   - la tabla tiene título oculto, cabeceras y abreviaturas;
   - las rachas se leen en palabras;
   - los avisos se anuncian (`role="status"`);
   - el foco se ve.
9. «Cómo funciona la Liga», dentro de la propia pantalla: puntos, desempates, casa y fuera, copa y guardado. No hay página de ayuda general de modos.
10. **Fallo encontrado y arreglado:** la e2e del remate de `duelos-y-poderes` fallaba siempre.
    - Causa: con las cifras más grandes del marcador del 11 dic., la placa «Golpe veloz» quedaba cortada 2 px a 1366 × 768.
    - Arreglo: `.fighter .traits` tiene `min-height: 50px`.
    - La prueba admite el equipo cargado: 120 s en total y 15 s por paso.
    - Pasa 3 de 3, y el archivo entero 17 de 17.

Pruebas:
- e2e de la Liga, ampliadas: calendario, ficha, nota de Liga, confirmación de abandono, reglas y resumen;
- vitest: 1646 pasan;
- build: correcta.

Pendiente:

- Decidir si se hace más agresiva la IA.
- Las respuestas sobre las cartas por descubrir.

**Segundo bloque de mejoras** (11 dic., tarde). El propietario pidió «más mejoras pendientes del plan, 20 de golpe». En la pregunta eligió:

- de progresión, solo **Historia por carta (111)**;
- de ambiente, **Diálogos de rivalidad (52)** y **Nexo por facción (48)**;
- la pregunta de IA la saltó, así que no se tocó nada de IA (28, 30, 33, 36).

Después dijo que se ausentaba: «no pares de trabajar… no me hagas preguntas».

1. **111 · Historia por carta.** `src/game/cardStories.ts` tiene 91 historias originales, una por carta mítica.
   - Se abren en el inspector de la Galería tras jugar la carta 3 partidas (`STORY_UNLOCK_PLAYS`, `cardStoryState`).
   - Hasta entonces dice «Juégala N partidas más».
   - El resto de cartas sigue con su registro de «Tus partidas».
   - Pruebas: vitest y la e2e `historia-carta`.
2. **52 · Diálogos de rivalidad.** `src/game/rivalries.ts` tiene 22 parejas.
   - `openingChronicle` en `store/match.ts` abre la crónica con «⚔ Rivalidad · título» y una frase de cada comandante.
   - Comprobado en el navegador con Tercios contra Centauros.
3. **48 · Nexo por facción.** Ya existía (`nexusForms.ts`, commit 240bb09); se añade el nombre del Nexo como `title`, en el tablero y en el duelo.
4. **Liga, partido a medias.** Si el partido de la jornada está empezado y sin terminar:
   - la Liga muestra «Lo dejaste a medias en el turno N»;
   - el botón pasa a «Continuar el partido».
   - La e2e de la Liga lo cubre.
5. **Limpieza (252).** Fuera las 14 texturas procedurales sin uso y 2 ayudantes huérfanos de `textures.ts` (unas 990 líneas).
6. **Barrido de páginas.** `e2e/barrido-paginas.spec.ts` recorre las 11 páginas sin batalla: errores de consola, peticiones fallidas, respuestas 4xx/5xx e imágenes rotas. Todas limpias.
7. **Revisiones 43, 44 y 56.** Están en [REVISIONES-2026-12-11](../REVISIONES-2026-12-11.md):
   - sin parecidos de arte;
   - 622 ilustraciones cuadradas y 179 verticales 2:3;
   - Enjambre con cuatro choques de nombres o temas, y sin sus ilustraciones en el proyecto.
8. **Comprobado sin cambios.** El cuadro de copa en móvil ya pasaba a una columna.

Pruebas:

- **Batería completa** antes de subir las diez mejoras: 254 pasan.
  - Falló «obstáculos de Caldera» por tiempo, con el equipo cargado; sola pasa 15 de 15.
- **Tras este bloque:**
  - tsc, eslint y build limpios;
  - vitest: 1652 pasan;
  - e2e de barrido, historia, liga, copa, battle-ui, duelos (17), crónica, galería, inspector y obstáculos: todas pasan.

**Ampliación de la 111 y un fallo de idioma.**

- Los 32 comandantes tienen su historia (`COMMANDER_STORIES` en `cardStories.ts`). Se despliega en Mazos, bajo el comandante del mazo elegido: «Historia de Kaela».
- **Fallo:** en la lista de cartas de Mazos, el tipo y la rareza salían en inglés («unit · common»). Ahora usa `CARD_TYPE_LABELS` y `RARITY_LABELS`: «Unidad · Común».
- Un barrido de texto en las 11 páginas no encontró más palabras en inglés.
- Prueba: la e2e `historia-carta` cubre las dos cosas.

**Arreglo de la comprobación de GitHub.** El flujo «Comprobar» fallaba desde la mejora 92 (b18adfd): `eslint .` revisaba `public/assets/basis/basis_transcoder.js`, que es código compilado de terceros. Se añadió esa carpeta a `ignores` de `eslint.config.js` y la comprobación vuelve a pasar (commit f5d3556).

Publicado: bd0f0e1 y f5d3556 en origin; GitHub Pages desplegó bien.

No hecho y por qué:

- **Rendimiento de combate.** Lo dejo sin tocar: las mediciones anteriores (9 y 10 dic.) no encontraron una causa única y los intentos no mejoraron de forma medible.
- **Lo que decide el propietario:**
  - reglas nuevas (57–66);
  - IA (26, 28, 30, 33, 36);
  - progresión aparte de la 111;
  - Enjambre;
  - cartas por descubrir;
  - F1–F100.

## Mejoras seguidas sin el propietario (10 de diciembre de 2026, noche, Claude) — HISTÓRICA (11 dic.: ya publicada)

El propietario se fue y pidió: «haz mejoras sin parar una tras otra y ya
las subimos todas de golpe». Por eso estos bloques van en **commits locales
sin subir** a `origin` hasta que vuelva. Se respeta lo de siempre: nada de
equilibrio, ideas F1–F100, Prioridad 4, descargas ni archivos sin permiso.

- **97 · zócalos de los campos nuevos (🟡).** Capturas a 1600 × 900 de los
  ocho campos nuevos desde cuatro ángulos (temporal `zz-campos`, borrada).
  - Nuevo `src/battle/scenarios/supportMaps.ts` (`useSupportMaps`): clona la
    textura del suelo del escenario (ya precargada) con repetición 3 × 3 para
    el zócalo y 1 × 0,35 para los costados de las rutas.
  - `NewFactionRoutes` (Centauros, Minotauros, Orcos, Colosos) y
    `MyceliumCrossroads` la usan con un tono propio (`stone`) en vez del
    color plano casi negro.
  - e2e de scenery-renewal y humo de Minotauros, Centauros y Hongos en
    verde; vitest de `src/battle` en verde.
- **Prueba intermitente `game-flow`.** La página Jugar es un fragmento
  aparte; con otra prueba usando la CPU, su título tardaba más de 5 s. Ahora
  espera hasta 20 s (y la galería, 20 s a sus 742 cartas). Probado en
  paralelo con `battle-ui`: las dos pasan.
- **Tirón de compilación en combate.** `fluidez.spec.ts` (RUN_FLUIDITY=1,
  DIAG_PROGRAMS=1) mostraba dos programas nuevos al atacar: el polvo de
  `ArenaReaction`, que empieza oculto, en sus variantes de pantalla y de
  reflejo.
  - `arenaDustWarmup()` en `ArenaReaction.tsx` y se añade a
    `PrepareCombatEffects`.
  - `PrepareCombatEffects` compila también con un `WebGLRenderTarget` puesto,
    para las variantes que dibuja el agua que refleja (espacio de color
    lineal y sin tono).
  - Resultado: 0 programas nuevos durante el combate (antes 2). Los
    fotogramas de más de 50 ms siguen (p95 ~64 ms a 1920 en la AMD
    integrada, 22–30 por combate): con la CPU ociosa casi todo el tiempo, el
    límite es la GPU, no la compilación. Queda para mirar más adelante.
- **Fichas que se volvían a dibujar sin cambiar.** Contando renders de
  `BoardCard` durante un hechizo con la mesa llena (32 fichas): **522**, y en
  todos cambiaba solo `onPiece`. Sus dependencias (partida, selección,
  ataques…) cambiaban en cada render de `BattlePage` y anulaban el `memo`.
  - Nuevo `src/utils/useStableCallback.ts`: identidad fija que llama a la
    versión más reciente (ref actualizada en `useLayoutEffect`).
  - `onPiece`, `onCell` (64 `BoardCell` memorizadas) y `onNexus` lo usan.
  - Resultado: **2 renders** de `BoardCard` en el mismo hechizo.
  - `fluidez.spec.ts` gana dos diagnósticos: `DIAG_PROGRAMS` también lista
    los programas compilados durante el hechizo (ninguno) y `DIAG_SPELL_CPU`
    perfila el tramo más largo sin descanso del hechizo.
  - Vitest completo (1605), tsc, eslint y 26 e2e de tablero (battle-ui,
    drag-and-drop, game-flow, obstacles, marea-targeting, commander-power,
    camara-atajos) en verde.
  - Prueba unitaria nueva: `useStableCallback.test.ts`.
- **1,5 MB menos de JavaScript.** `preloadBattleAssets.ts` hacía
  `import('@react-three/drei')`: un import dinámico del paquete entero no se
  puede podar, así que el chunk `drei` pesaba 1,5 MB e importaba de forma
  estática hls.js (0,5 MB, solo para `useVideoTexture`, que el juego no usa).
  - Nuevo `src/battle/dreiLoaders.ts`, que reexporta solo `useGLTF` y
    `useTexture`; la precarga lo importa a él.
  - `npm run build`: JS total de 4.965 KB a 3.446 KB; desaparecen los chunks
    `drei` y `hls`. El nuevo `Texture-*.js` (500 KB) es el renderizador de
    three, que antes iba dentro de `drei`.
- **Fallo de IA: Quinto Sol y el Sacrificio.** Barrido nuevo
  `ai-rejections-sweep.test.ts` (`RUN_AI_REJECTIONS=1`, ~1 min): 26
  facciones × 2 rivales × normal/difícil × 2 semillas, contando jugadas que
  el motor rechaza.
  - Antes: solo Sol, 19 rechazos `target-required` con Tzitzimitl, Portador
    del Cuchillo, Colibrí del Sur y Corazón Ofrecido (Sacrificio sin unidad
    propia). En partida real el jugador veía «Necesitas una unidad propia que
    sacrificar» y la crónica apuntaba una acción fallida.
  - `actionForCard` y la rama de desplazamiento de `chooseCardAction`
    (`ai.ts`) consultan ahora `canPlayHandCard`, la misma comprobación que
    usa el planificador de difícil y la mano del jugador.
  - Después: 0 rechazos y ninguna partida sin terminar. Regresión fija en
    `ai.test.ts` (falla sin el arreglo). No cambia cartas ni equilibrio.
  - Vitest de `src/game`: 1160 pasan.

## Prioridad 2: IA que planifica secuencias (10 de diciembre de 2026, Claude) — VIGENTE

El propietario pidió seguir sin parar por prioridad. Plan: 27, 222, 235,
88, 86 y 76.

- **27 · planificador para todas las facciones en difícil.**
  - En `chooseNextAiAction` (`ai.ts`), `general` activa
    `planTacticalAction` con `difficulty === 'hard'` para toda facción que no
    sea una de las cuatro especialistas (Tercios, Marea, Duna y Goblins), que
    siguen igual desde normal.
  - En `aiTactics.ts`, `canPlanCard` acepta cualquier carta sin Chispa para
    esas facciones.
  - Mismo presupuesto: `BATTLE_TACTICAL_BUDGET`, 54 simulaciones y 28 ms.
  - Medición emparejada con `ai-tactical-ab`, ahora configurable con
    `TACTICAL_AB_FACTIONS`, `TACTICAL_AB_DIFFICULTY` y
    `TACTICAL_AB_ISOLATION=0`. En difícil, 3 semillas, 8 facciones y 6
    rivales, en los dos asientos:
    - victorias de 86 a 104 en 270 partidas;
    - fury 12→13, arcane 18→20, order 21→21, orcos 21→22, enanos 4→5,
      centauros 2→10, minotauros 7→7, corsarios 1→6;
    - acciones rechazadas de enanos, de 16 a 0;
    - tiempo por decisión: p50 0,53 ms, p95 5 ms, máximo 20 ms.
  - Sin cambios en cartas ni en normal o fácil: no es equilibrio, es
    mejorar la IA.
  - Prueba nueva: `ai-sequence-planning.test.ts`, tres partidas completas
    en difícil sin jugadas ilegales.
  - Vitest de `src/game`: 1129 verdes. 🟢
- **222 · iconos de estado flotantes.** Nuevo `src/battle/StatusSigils.tsx`.
  - `activeSigils` saca los estados activos de la ficha: descarta los
    caducados y los escudos de 0, sin repetir y en orden fijo.
  - `StatusSigils` los pinta como sprites de 0,3 en fila sobre el standee
    (`CARD_STAND_RISE * 2 + 0,26`), con una `CanvasTexture` por estado:
    círculo de color y glifo blanco. Llevan `depthTest` desactivado para que
    no los tape nada y oscilan, salvo con movimiento reducido.
  - Los símbolos de la etiqueta HTML siguen igual.
  - Revisado con capturas: a escala 0,17 eran demasiado pequeños y se
    subieron a 0,3.
  - Prueba: `StatusSigils.test.ts`. e2e `battle-ui`, `duelos-y-poderes` y
    `mobile`, 43 verdes. 🟢
- **235 · la mejor jugada se repite sola.**
  - `store/match.ts`:
    - `bestPlayEvents` guarda `replayable(events)` cuando
      `updateBestPlay` cambia la mejor jugada (no se guarda en disco);
    - `replayEvents(play)` reúne la repetición a cámara lenta de antes;
    - `replayLastPlay` y el nuevo `replayBestPlay` la usan.
  - `BattlePage`: si la mejor jugada es tuya, hay eventos y no hay
    movimiento reducido, el temporizador del resumen lanza
    `replayBestPlay` a los 1,4 s, una vez (`bestReplayedFor`). Al vaciarse
    la cola vuelve `finishKey` y el resumen sale a los 2 s, como antes.
  - Pruebas: caso nuevo en `match.test.ts` y e2e nueva
    `best-play-replay.spec.ts`. Verdes `nexus-collapse`,
    `records-and-decks` y `lecciones`.
  - `game-flow` volvió a fallar solo en paralelo, en la página de mazos;
    por separado pasa dos veces. 🟢
- **88 · medido, no compensa (⚪).** Triángulos por fotograma: Fundición
  234 000 (obstáculos 158 000), Laberinto 174 000, Puerta Profunda 170 000,
  Bastión Orco 73 000. Sería poco incluso con LOD. `meshoptimizer` solo
  llega como dependencia de `@types/three`, otra razón para no usarlo en
  producción.
- **86 · remedido, sigue 🔴.** Nuevo `e2e/medir-llamadas.spec.ts`, que solo
  corre con `RUN_DRAWCALLS=1`: llamadas y mallas visibles por escenario.
  - Llamadas: 225 (Valle de Colosos) a 421 (Acrópolis).
  - Mallas: casillas 78–164, decorado 14–110 y resto ~105.
  - Lo que más ahorraría es instanciar `BoardCell`: 24 variantes de
    `DetailedTileMaterial`, color y emisivo por casilla, clic, ratón encima,
    peligros y marcas. Es un rediseño del núcleo del tablero; no se hace a
    ciegas.
  - Los remates de la 99 suman 3–8 mallas por ruina; si se agrupa la
    decoración, entran ahí.
- **76 · guía por facción (🟢).** `FACTION_LESSONS` y `factionLessonMatch`
  en `src/game/tutorialLessons.ts`. Se generan desde los datos (mazo inicial,
  comandante, descripción), no a mano:
  - 5 fuentes, el poder listo, una unidad propia junto al Nexo rival, un
    defensor débil y el Nexo rival a 8. La guía de Orcos da 5 Trofeos,
    porque su poder los gasta.
  - Selector en `PlayPage`; `LessonPanel` las muestra como «Guía de facción».
  - Pruebas: `tutorialLessons.test.ts` comprueba con el motor, para las 26,
    que la fuente, el poder y el golpe al Nexo son legales desde el principio
    y que la IA difícil gana la guía. Nuevo e2e `e2e/guia-faccion.spec.ts`;
    `lecciones.spec.ts` ajustado al nuevo enlace.
  - Vitest completo: 1597 pasan, 9 omitidas. e2e de lecciones, guía,
    battle-ui y game-flow en verde.
- **244 · ambiente por escenario (🟢).** En `src/services/audio.ts`:
  - `SCENARIO_AMBIENCE` cubre los 26 escenarios: retoque de aire y eco,
    suceso principal propio y `extra`, una segunda capa con su propio reloj
    (`extraTimer`).
  - 9 sucesos nuevos sintetizados en `playRichDetail`: bird, hoof, stomp,
    bell, bubble, anvil, creak, whisper y howl.
  - `ambienceFor(theme, faction, scenario)`; `useSoundtrack` y
    `startAmbientMusic` reciben el escenario.
  - Prueba: ningún escenario repite huella sonora. En el navegador, 35 s con
    sonido en 4 escenarios, sin errores. Falta que el propietario lo escuche.
- **87, 89 y 92 · medidos (10 dic.).** `e2e/medir-llamadas.spec.ts`
  (`RUN_DRAWCALLS=1`) ahora también informa de quién proyecta sombra y de la
  memoria de texturas por imagen única.
  - Sombras:
    - Fundición: obstáculos 16 mallas / 158 000 triángulos; decorado
      28 / 47 000.
    - Jade: decorado 65 / 27 500.
    - El mapa se rehace solo con movimiento (`ShadowScheduler`).
    - 89 ⚪: hornear cambiaría la caída de sombras sobre las casillas. Un
      proxy simplificado en una capa solo de sombras sería la vía, pero
      necesita simplificar mallas (lo mismo que la 88).
  - Texturas:
    - 53–71 MB, unas 40 imágenes únicas. Las clonadas por casilla comparten
      `Source`, así que no se duplican.
    - Caras de carta: 640² en su mayoría; ≤35 MB con el tablero lleno.
    - 87 ⚪: el atlas no ahorra dibujos.
    - 92: queda 🟡, a decisión del propietario, porque pide instalar un
      codificador.
- **142 · rama y PR por bloque:** cambia cómo se publica (Pages sale de
  `main`); se pregunta al propietario antes de aplicarlo.
- **25:** sigue esperando la decisión del propietario sobre cartas de Enanos.
- **92 · KTX2 (🟢, autorizado por el propietario el 10 dic.).**
  - Dependencias de desarrollo: `ktx2-encoder`, `@gltf-transform/*` y
    `sharp`. Solo para preparar archivos; no viajan con el juego.
  - `tools/comprimir_ktx2_obstaculos.mjs`: convierte todo a ETC1S (normales
    en modo normal_map, calidad 255). Solo toca los `*-scan.glb`
    versionados; los 3 GLB sin versionar no se tocan.
  - Juego: `src/battle/ktx2.ts` con un `KTX2Loader` compartido;
    `detectSupport` usa un contexto WebGL de prueba, así que funciona
    también en la precarga. El transcoder está copiado de three en
    `public/assets/basis/`; si se actualiza three, hay que volver a
    copiarlo.
  - Verificado en la Fundición: las texturas llegan como BC7 (formato
    36492) y la diferencia media con el original es 0,14 de 255.
  - Pruebas: vitest de `src/battle`, y e2e de `scenario-preload` y
    `battle-ui`, en verde.
- **Orden de trabajo (propietario, 10 dic.): «hazlo por prioridad».** La 26
  está en Aparcado: no se toca (se midió el punto de partida y no se cambió
  nada). Se sigue por Prioridad 3.
- **103 · Argon revisado (🟢).** De `COMPARATIVA_BATALLA_ARGON_2026-12-01.md`
  solo faltaba la superficie viva; huellas y anillo de paso ya existían.
  - Nuevo `src/battle/WetPuddles.tsx`: hasta 6 charcos por semilla en
    `WET_SCENARIOS`, en una sola malla instanciada, más una onda al mover o
    desplegar encima.
  - Las casillas se fijan por semilla y diseño del tablero; el charco que
    queda bajo un obstáculo no se dibuja.
  - Material: un oscuro o un metal espejo no se veían sobre las losas
    mojadas. Se usa un brillo claro del color del cielo con degradado
    radial (verificado con capturas en la Costa y la Cripta).
  - Pruebas: vitest completo con 1602 pasan, y e2e de battle-ui,
    scenery-renewal y obstacles en verde.
- **99 · modelos nuevos integrados (🟢, con permiso del propietario).**
  - Comprimidos a KTX2 con `tools/comprimir_ktx2_obstaculos.mjs` y
    renombrados `ancient-ruin-scan.glb` (4,7→2,5 MB) y
    `volcanic-ruin-scan.glb` (1,9→0,9 MB). Son de `generate_obstacles.py`
    con rocas CC0 de Poly Haven y texturas propias.
  - `SCENARIO_VARIANTS` en `obstacleScans.ts`: ruina antigua en Acrópolis,
    Corte Solar y Bastión del Alba; ruina volcánica en Caldera. Sale en las
    casillas con `(x + y)` impar (`usesVariant`); `scanKindFor` recibe la
    posición. La precarga pide también la variante.
  - A la roca lunar de la volcánica se le puso `baseColorFactor` 0,30/0,25/0,23:
    salía blanca sobre el basalto.
  - `colossus-fossil` probado en el Valle y **descartado**: su cráneo redondo
    con ojos parecía un muñeco junto a los escaneos. Sigue local sin subir,
    igual que `assets-source/*` y `tools/blender/*`.
  - Capturas revisadas en Caldera, Acrópolis, Corte Solar, Alba y Valle.
    Vitest completo (1605), tsc, eslint, y e2e de obstacles y
    scenario-preload (17) en verde.

## Ideas a futuro guardadas (10 de diciembre de 2026, Claude) — VIGENTE

- Las 100 ideas nuevas que Claude propuso en el chat quedan en
  `docs/IDEAS-FUTURAS-2026-12-10.md`, numeradas F1–F100.
- Decisión del propietario: no entran en la lista por prioridad ni se
  empiezan por iniciativa propia, pero no se olvidan. Se pregunta antes de
  hacer cualquiera.
- La checklist enlaza el documento en «Ideas a futuro (preguntar antes)».
- La lista vigente sigue siendo la de prioridades 1 a 4, más lo aparcado y
  lo descartado. La prioridad 4 la decide el propietario.

## Prioridad 3 de arte y ambiente: 99 en parte (10 de diciembre de 2026, Claude) — VIGENTE

El propietario pidió empezar en orden la prioridad 3: 99, 103, 191, 210,
228, 105, 106, 108 y 109.

- **99 · remate de facción en las ruinas.** Nuevo
  `src/battle/terrain/FactionRuinOrnament.tsx`.
  - `FACTION_ORNAMENT` asigna a cada una de las 26 facciones uno de seis
    remates: estandarte de cola de golondrina, cristales, piedra rúnica,
    brasero con llama de dos capas aditivas, tótem con gema o ídolo.
  - Va con el `accentColor` de la facción del escenario
    (`factionForScenario`), en la esquina delantera de la casilla, a escala
    1,85 y sin proyectar sombra.
  - `TerrainMarks` lo añade a la ruina escaneada y a la de respaldo.
  - Motivo: escenarios como Bastión del Alba, Acrópolis, Corte Solar y
    Ciudadela compartían la misma ruina `stone-scan`.
  - Revisado con capturas a 1920 × 1080 en Alba, Acrópolis, Caldera y
    Bastión Orcos. Una primera versión era demasiado pequeña y quedaba
    oculta tras la roca.
  - Prueba: `FactionRuinOrnament.test.ts`.
  - Sigue 🟡: integrar `ancient-ruin`, `colossus-fossil` y `volcanic-ruin`
    necesita que el propietario autorice subirlos.
- **103 · los remates se mueven** (`useFrame` en `FactionRuinOrnament`).
  - El estandarte ondea; la llama titila (escala con tres frecuencias);
    los cristales giran y flotan; la gema del tótem gira; el ídolo flota;
    las runas y el ídolo laten (`emissiveIntensity`).
  - La fase depende de la casilla, para que no se muevan a la vez.
  - Con movimiento reducido, `frameloop="demand"` los deja quietos.
  - Comprobado en el navegador leyendo la escena: las transformaciones
    cambian en 400 ms en Acrópolis y Caldera.
  - Sigue 🟡: falta revisar Argon.
- **191 · emblema de poder por facción.** Nuevo `src/battle/PowerEmblem.tsx`,
  añadido en `EventEffects` junto a `CommanderPulse` (sin movimiento
  reducido).
  - Columna de luz aditiva de 1,2 de alto sobre el altar y, encima, el
    emblema de `FACTION_ORNAMENT` en grande: sube de 0,9 a 2,15, gira 270°
    y se apaga en el último tercio. Dura al menos 1,4 s.
  - Solo materiales básicos aditivos: sin luces ni sombras.
  - Revisado con capturas de Marea (ídolo) y Orden (estandarte). La
    primera versión dejaba el emblema dentro de la columna y tapaba el
    Nexo; se acortó la columna y se bajó su intensidad. Arcano se saltó
    porque su poder pide objetivo.
  - e2e `duelos-y-poderes` en verde. 🟢
- **210 · cascotes que se acumulan.** Nuevo `src/battle/BackdropCrumble.tsx`,
  junto a `ArenaReaction` en `Board3D`.
  - Con una baja o daño al Nexo (`arenaReactionFor ≥ 0,75`), 5 cascotes
    caen con rebote en el borde más cercano al suceso; si es el Nexo, a los
    lados del altar, porque detrás el propio Nexo los tapaba.
  - Se quedan toda la partida. Una sola `instancedMesh` de 60 piezas
    (una llamada de dibujo); al llenarse, se reutilizan las más antiguas.
  - Con movimiento reducido aparecen ya en el suelo.
  - Revisado con capturas antes y después de atacar al Nexo en Caldera.
  - Prueba: `BackdropCrumble.test.ts`. e2e `battle-ui` y
    `duelos-y-poderes`, 19 verdes. 🟢
- **228 · cristales de Esencia en el campo.** Nuevo
  `src/battle/EssenceCrystals.tsx`, uno por jugador en `Board3D`.
  - Hasta 12 cristales (octaedros) en arco hacia fuera del altar
    (`crystalSlot`), con `accentColor` de la facción de cada fuente.
  - Disponibles: flotan a 0,32 y giran. Agotados: oscurecidos, tumbados en
    el suelo. Con movimiento reducido no giran.
  - Una `instancedMesh` por jugador con color por instancia y material
    básico: dos llamadas de dibujo en total, sin luces.
  - La reserva HTML no cambia. Revisado con capturas en Caldera y Bastión
    del Alba (6 fuentes propias, 2 agotadas; 4 del rival).
  - Prueba: `EssenceCrystals.test.ts`. e2e `battle-ui` y `mobile`, 26
    verdes. 🟢
- **105 · clima por escenario.** `BattleSkies` recibe `scenario`;
  `SCENARIO_WEATHER` da clima propio a 16 escenarios que compartían losa y
  `weatherFor` cae al de la losa en el resto.
  - Comprobado leyendo la escena: Umbral `#b06ae0`×170, Micelio
    `#b8f27a`×180, Puerto `#e6f4ff`×260 y Corte Solar con el de piedra.
  - Prueba: `BattleSkies.test.ts` (ningún clima se repite en los 26). e2e
    `scenery-renewal` y `new-faction-routes` en verde. 🟢
- **106 · ciclo de luz.** `DaylightCycle` en `BattleSkies`: una
  `hemisphereLight` («ciclo-de-luz») y la exposición del renderizador siguen
  `daylightAt(turno)`.
  - Puntos: turno 1 amanecer (0,45, exp. 1); 7 mediodía (0,1, exp. 1,04);
    14 atardecer (0,8, exp. 0,88); 22 o más noche azul (0,95, exp. 0,68).
  - Interpolación lineal entre puntos y transición de unos dos segundos al
    cambiar de turno. Al desmontar, la exposición vuelve a 1.
  - El fondo pintado no se ve afectado; el tablero sí.
  - La primera versión (solo la luz, sin exposición) no se notaba: medido,
    el rojo medio del tablero bajaba de 192 a 172. Ahora baja a 164 de
    noche y el atardecer es visiblemente más cálido.
  - Pruebas en `BattleSkies.test.ts`; e2e `battle-ui`,
    `scenery-renewal` y `duelos-y-poderes` en verde. 🟢
- **108 · motivo musical por facción.** En `src/services/audio.ts`:
  - `FACTION_MOTIF` da a cada una de las 26 facciones modo (`MODES`: 14
    escalas), fundamental, onda, corte del filtro y segunda voz. Las 26
    combinaciones son distintas.
  - `ambienceFor(theme, faction)` mezcla ese motivo con el perfil del
    escenario, que conserva aire, bordón, detalle, eco y ritmo de frase.
  - `startAmbientMusic(theme, faction)` y `useSoundtrack(…, faction)`;
    `BattlePage` pasa la facción del comandante propio. El menú no cambia.
  - Comprobado en el navegador: con música activa suena `caldera` con
    Furia y la consola no da errores. Prueba en `audio.test.ts`.
  - Sigue 🟡: es síntesis, sin música grabada.
- **109 · victoria por facción.**
  - `EventEffects` recibe `winnerFaction` (del comandante de
    `state.winner`). `VictoryClimax` usa su `accentColor`: el motor marca
    las victorias por ataque o poder como `shadow-victory`, así que antes
    salían casi siempre moradas.
  - El evento solo dura 900 ms. Por eso `Board3D` (`Scene`) guarda el
    evento de victoria y, mientras `phase === 'finished'`, mantiene
    `PowerEmblem` 4,2 s sobre el Nexo derribado: tamaño 1,3, sin columna,
    `base` 0,45 y `rise` 0,3. A `PowerEmblem` se le añadieron `size`,
    `name`, `column`, `base` y `rise`.
  - Revisado con capturas de Orden y Furia. Proyectado a pantalla, el
    emblema queda en y ≈ 185 de 900. Las dos primeras versiones no se
    veían: la columna lo tapaba en blanco y, después, subía bajo la
    cabecera.
- Pruebas finales del bloque:
  - Vitest 1564 verdes y 9 omitidas;
  - e2e `battle-ui`, `duelos-y-poderes` y `game-flow` en verde.
  - `game-flow` falló una vez en paralelo con otras e2e, antes de llegar a
    la batalla. Sin los cambios pasa, y con ellos pasó dos veces seguidas:
    fallo intermitente.
- Estado de la prioridad 3:
  - 🟢 191, 210, 228, 105, 106 y 109;
  - 🟡 99 (faltan los modelos sin subir), 103 (falta revisar Argon) y 108
    (falta música grabada).
- Pruebas:
  - Vitest de batalla 194;
  - e2e `obstacles`, `scenery-renewal` y `new-faction-routes`, 23 verdes.

## Audio: los cuatro paquetes de Kenney que faltaban (10 de diciembre de 2026, Claude) — VIGENTE

- El propietario dio en Chrome el permiso de descargas múltiples para
  kenney.nl y pidió integrarlos. Se bajaron RPG Audio, Interface Sounds, UI
  Audio y Music Jingles (290 OGG, todos CC0). Los zips quedan en
  Descargas, fuera del repositorio.
- Solo se suben los 21 archivos que usa el juego (288 KB), cada carpeta con
  su `LICENSE-Kenney-CC0.txt`:
  - `public/assets/audio/rpg`: `bookFlip1-3`, `bookOpen`, `handleCoins`
    (×2) y `knifeSlice` (×2);
  - `public/assets/audio/interface`: `confirmation_001-004`;
  - `public/assets/audio/ui`: `click1-5`;
  - `public/assets/audio/jingles`: `jingles_HIT15` y `jingles_HIT03`.
- `audioSamples.ts`:
  - cada capa lleva ahora `files` (rutas bajo `assets/audio/`) en vez de
    un nombre con cinco variantes fijas. Los golpes de Impact Sounds siguen
    igual mediante `impact(name)`;
  - asignaciones nuevas:
    - `draw`: papel (`bookFlip`);
    - `resource`: monedas;
    - `reveal`: libro que se abre;
    - `ui`: clic de UI Audio, en lugar del golpe genérico;
    - `turn`: `confirmation`;
    - `attack-slash` suma el corte de una hoja;
    - `victory` y `defeat`: fanfarrias de orquesta.
- **Elección de las fanfarrias:** no se pudieron escuchar. Se analizaron
  en el navegador las 34 de las series «Hit» y «Pizzicato» (duración,
  acorde final mayor o menor y si la melodía sube o baja).
  - Victoria: HIT15 (1,16 s, acorde mayor, sube).
  - Derrota: HIT03 (0,75 s, acorde menor, baja).
  - **El propietario debe escucharlas**; cambiarlas es tocar dos rutas en
    `SAMPLE_CUES`.
- En `audio.ts`, con fanfarria grabada ya no suena la sintetizada debajo
  (chocaban dos melodías). Si la grabación no carga, suena la sintetizada
  de la entrada «Audio jingles».
- Pruebas:
  - `audioSamples.test.ts`: cada archivo existe y cada carpeta tiene
    licencia; señales con grabación; la fanfarria sintetizada se calla
    cuando hay grabación;
  - en el navegador, los 104 archivos cargan y se decodifican;
  - Vitest 1553;
  - e2e `duelos-y-poderes`, `foto-final` y `settings`, 20 verdes.

## Mejora 92 (en parte): texturas de los obstáculos a la mitad de peso (10 de diciembre de 2026, Claude) — VIGENTE

- Los 19 `public/assets/obstacles/*-scan.glb` ya llevaban texturas de
  1024 × 1024, pero en JPEG de calidad casi máxima (unos 700 KB cada una).
- Nuevo `tools/recomprimir_texturas_glb.py` (Python con PIL, sin
  dependencias nuevas):
  - reconstruye el GLB con las texturas recomprimidas;
  - color base a calidad 84, normales a 92 sin submuestreo, el resto a 88;
  - solo sustituye una textura si pesa menos.
- Resultado: de 76 MB a 38 MB en total. Por ejemplo, Centauros pasa de
  8582 a 3770 KB y Orcos de 7449 a 3342 KB. `stone`, `moss`, `ice` y
  `glaze` apenas cambian (ya eran ligeras).
- Calidad:
  - PSNR mínimo por textura, 33,8 dB (Orcos); la mayoría, por encima de
    35;
  - capturas en el juego (1920 × 1080, calidad alta) de Bastión Orcos y
    Llanura de Centauros, antes y después: PSNR de pantalla de 37,7 y
    42,7 dB, y sin diferencia visible en los obstáculos (lo que cambia son
    las partículas animadas).
- Pruebas:
  - Vitest de batalla 192;
  - e2e `scenario-preload`, `scenery-renewal` y `new-faction-routes`, 10
    verdes.
- Sigue 🟡: KTX2/Basis necesitaría `toktx` o similar, que no está
  instalado. Los .glb sin subir (`ancient-ruin`, `colossus-fossil`,
  `volcanic-ruin`) no se han tocado.

## Mejora 98: rutas y accesos al Nexo de cada mapa; 107 ya existía (10 de diciembre de 2026, Claude) — VIGENTE

- **98:** nuevo `src/game/map-routes.test.ts`.
  - Con el motor real (`getValidMoves`, `getValidAttacks`), un Sabueso de
    Brasa (terrestre, movimiento 2) sale de cada casilla de
    `getValidDeploymentPositions` y busca, por anchura, el menor número de
    turnos hasta poder golpear el Nexo rival.
  - Exige, en los 9 `BoardLayoutId`, que todas las salidas lleguen y que
    los dos bandos tarden lo mismo. Además, 40 semillas del mapa estándar
    aleatorio sin cortar el acceso.
  - Con `MAP_ROUTES_REPORT=<fichero>` escribe esta tabla:

    | Trazado | Salidas | Turnos (mejor) | Turnos (peor) |
    |---|---|---|---|
    | standard (semilla 1) | 8 | 4 | 5 |
    | corsair-harbor | 6 | 4 | 5 |
    | dwarven-gate | 6 | 4 | 5 |
    | mycelium-crossroads | 6 | 4 | 5 |
    | centaur-steppe | 6 | 6 | 7 |
    | minotaur-maze | 6 | 4 | 5 |
    | orc-bastion | 6 | 6 | 7 |
    | colossus-valley | 6 | 4 | 5 |
    | goblin-illustrated | 6 | 4 | 5 |

  - **Para el propietario:** Centauros y Orcos tardan dos turnos más que
    el resto. No se toca: rutas y equilibrio son decisión suya.
- **102 (mazo físico en todos los escenarios):** `e2e/deck-dock.spec.ts`
  recorre además los 26 escenarios (`TERRAIN_STYLE`) a 1366 × 768.
  - Crea la partida con `boardLayoutForScenario`: con el trazado estándar
    en un escenario de ruta propia, el juego empezaba otra partida y la
    prueba medía con el mulligan abierto. Ahora exige que no esté.
  - 30 verdes.
  - Capturas con `RUN_SHOTS=1`: la primera tanda salió en parte con el
    marcador de carga (el decorado llega después del tablero), así que con
    `RUN_SHOTS` la prueba espera ahora 12 s antes de capturar. Revisadas
    las 26 con el decorado cargado: el mazo queda a la izquierda del
    tablero sin chocar con nada. 🟢
- **107 (música adaptativa) ya estaba hecha:** `setBattleTension` añade
  una capa grave con pulso que crece con los turnos y la Vida del Nexo
  más tocado (`useBattleTension` en `BattlePage`). Se marca 🟢.
- **26 (IA de Goblins y Tercios):** ya tienen lógica propia (chispas,
  formación, descarga). Lo pendiente venía de su porcentaje de victorias,
  que está aparcado; no se toca.

## Mejora 32 (en parte) y dos arreglos de batalla (10 de diciembre de 2026, Claude) — VIGENTE

- **32: la IA ya no se atasca detrás del terreno.**
  - Las unidades mueven en línea recta. Con agua o ruina justo delante,
    `chooseMove` no encontraba ningún paso «útil» y Enanos y Centauros se
    quedaban quietos para siempre.
  - Ahora, si ningún paso acerca a la fila del Nexo rival, cuenta como
    útil un paso lateral cuya casilla de delante esté libre
    (`freesColumn` en `ai.ts`).
  - Nuevas posiciones en `ai-puzzles.test.ts`: 26 facciones × (ruina,
    agua), con el jugador pasando; la IA debe rematar en tres turnos por
    los dos ejecutores. Total: 208.
  - Banco de regresión actualizado: solo cambia el turno final de Enanos
    (46 → 32) y Centauros (34 → 36); mismos ganadores y Nexos.
  - **Cobertura (segundo commit):** si el rival tiene alguna unidad con
    `range > 1`, `covered(cell)` desempata a favor de la casilla con
    cobertura, a igual avance, en las dos ordenaciones de `chooseMove`.
    Nueva posición «se parapeta ante tiradores» (sin tirador elige otra
    casilla). El banco cambia solo en Olimpo: mismo ganador, Nexo 33 → 32,
    turno 19 → 21.
  - Queda 🟢.
- **Arreglo: `compileAsync` lanzaba un error sin capturar.**
  - `ScenePrecompile` (mejora 85) e `ImpactDebris` usan ahora
    `gl.compile` dentro de `try`.
  - El sondeo de `compileAsync` lee `currentProgram.isReady()`; si el
    material se libera antes, fallaba con «reading 'isReady'». Se vio en
    la e2e de Laberinto (`new-faction-routes`).
- **Arreglo: la placa de habilidad del duelo salía cortada a 1366 × 768.**
  - Con tres avisos de resultado, la placa «Golpe veloz» quedaba 13 px
    por debajo del borde de su lista desplazable. La e2e del remate solo
    pasaba si medía a mitad de animación (fallaba o pasaba según el
    momento, en cualquier commit).
  - `--outcome-room` pasa de 42 a 62 px con tres avisos y de 72 a 90 px
    con cuatro; asentada, la placa acaba 3 px por dentro.
- Pruebas:
  - Vitest 1541;
  - propiedades del motor con `PROP_GAMES=150`;
  - e2e `duelos-y-poderes`, `battle-ui`, `mobile`, `new-faction-routes`
    y `game-flow`, 52 verdes.

## Mejora 91 cerrada y 86 medida (10 de diciembre de 2026, Claude) — VIGENTE

- **91: el escenario ya se carga por partes.** Medido con Playwright
  (calidad media), en milisegundos desde que se abre `/battle`:

  | Escenario | Tablero en el DOM | Vista y obstáculos | Decorado del escenario |
  |---|---|---|---|
  | Puerto Corsarios (servidor en frío) | 5040 | 5524 | 17 949 |
  | Bosque (servidor en caliente) | 1855 | 2072 | 7999 |

  - El `Suspense` de `scenario-stage` muestra `LoadingStage` mientras el
    tablero ya se puede jugar.
  - Con la precarga de la entrada anterior, los obstáculos llegan a la
    vez que la vista.
  - Queda 🟢.
- **86 (agrupar losas): medida y aplazada.**
  - 246 llamadas de dibujo en Caldera, 297 en Puerto Corsarios y 240 en
    Bosque, en calidad alta;
  - de ellas, entre 70 y 96 son mallas de casillas;
  - agruparlas ahorraría como mucho un tercio, pero obliga a rehacer
    `BoardCell` (variantes de losa, resaltados, clics), con riesgo para el
    aspecto, y la cifra actual es cómoda. Sigue 🔴 con la nota.
- **36 (rival espejo):** `startMatch` impide a propósito jugar contra el
  propio mazo (comentario explícito en `match.ts`). Cambiarlo es decisión
  del propietario; no se toca.
- Las pruebas de medición eran temporales y no se han subido.

## Mejora 91 (en parte): la precarga incluye los modelos de obstáculos (10 de diciembre de 2026, Claude) — VIGENTE

- `src/battle/terrain/obstacleScans.ts` reúne lo que antes estaba
  repartido:
  - `TERRAIN_STYLE` (antes en `Board3D`);
  - `SCANNED_STYLES` y `SCENARIO_SCANS` (antes en `TerrainMarks`);
  - `scanKindFor`, `obstacleScanPath` y `ALL_SCAN_KINDS`.
  - `TerrainMarks` y `Board3D` lo importan, sin cambiar su
    comportamiento.
- `preloadBattleAssets` (desde Jugar, en un momento libre) hace ahora
  también `useGLTF.preload` del modelo de obstáculos del escenario
  elegido. Antes, las casillas con ruina quedaban en `Suspense` hasta
  descargarlo al entrar.
- `obstacleAssets.test.ts` usa el módulo en vez de leer el fuente con
  expresiones regulares, y comprueba que cada escenario resuelve un
  modelo publicado.
- La e2e de `scenario-preload` exige además `corsair-scan.glb` antes de
  entrar.
- Pruebas:
  - Vitest de batalla 192, más la batería completa;
  - e2e `scenario-preload`, `scenery-renewal` y `new-faction-routes`, 10
    verdes.
- **Sigue 🟡:** falta la carga del escenario por partes (primero el
  tablero y luego la decoración lejana).

## Mejora 95: coste de hechizo, poder y destrucción del Nexo por separado (10 de diciembre de 2026, Claude) — VIGENTE

- `e2e/medir-efectos.spec.ts` es una medición dirigida: se salta salvo
  con `RUN_EFFECTS_PERF=1`.
  - Monta Marea contra Tercios a 1366 × 768, en calidad media y ritmo
    cinematográfico.
  - Mide 4 s de fotogramas (`requestAnimationFrame`) en reposo, tras
    Resaca súbita, tras el poder de comandante y tras el ataque que
    destruye el Nexo.
  - Antes de cada tramo espera a que se vacíe `pendingAnimations`, para
    no medir la animación anterior.
  - Añade la tabla a `tools/captures/medir-efectos.md` (carpeta ignorada).
- **Hallazgo y arreglo:**
  - el peor fotograma de la destrucción del Nexo era de unos 480 ms,
    repetible;
  - un perfil de CPU (CDP `Profiler`) dio 391 ms en `getEngine`:
    `duckMusic` (que llama el golpe final en `useEventDirector`) pedía el
    motor de audio antes de mirar `mix.muted`, así que con el juego
    silenciado creaba el `AudioContext` y su reverb justo en ese momento;
  - ahora `duckMusic` sale antes si está silenciado. `setBattleTension`
    ya estaba protegido por `useBattleTension`.
- **Medida tras el arreglo** (servidor de desarrollo):

  | Tramo | Peor fotograma | Fotogramas de más de 50 ms |
  |---|---|---|
  | Reposo | 16,5 ms | 0 |
  | Hechizo | 203 ms | 8 |
  | Poder | 147 ms | 4 |
  | Destrucción del Nexo | 141 ms (antes ~480 ms) | 8 |

- **Lo que queda** en esos picos de unos 150–200 ms:
  - render de React en modo desarrollo (`jsxDEV`, que no existe en la
    versión publicada);
  - compilación de sombreadores de los efectos que se crean en ese
    momento (`getProgram`, `getProgramInfoLog`).
  - No se puede medir contra la versión compilada con esta e2e, porque
    importa `/src/store/match.ts` del servidor de desarrollo.
- Pruebas:
  - Vitest 1488;
  - e2e `duelos-y-poderes`, 17 verdes.
- **Seguimiento (06:50):** perfil del tramo del hechizo.
  - No se compila ningún programa nuevo: la precompilación de la mejora 85
    cubre el hechizo.
  - El primer perfil mostraba `WebGLRenderer.setSize` con 109 ms. Era un
    efecto de la prueba: el hechizo era la única carta, la mano vacía se
    pliega (`handBar[data-tucked]`), el lienzo pasa de 534 a 658 px de
    alto y se reasignan los búferes. En partida solo pasa al jugar la
    última carta, o al plegar la mano con H.
  - La medición da ahora 3 cartas más en la mano. El hechizo sigue en
    unos 200 ms, repartidos entre React en modo desarrollo y subidas a la
    GPU; sin medir la versión compilada no se puede separar lo que solo
    ocurre en desarrollo.

## Mejora 93: perfilado automático en CI (10 de diciembre de 2026, Claude) — VIGENTE

- `src/game/perf-profile.test.ts` solo corre con `PERF_PROFILE=1`, así
  que `npm run test` lo salta. Mide:
  - decisiones de `chooseNextAiAction` en las 26 facciones (200 pasos
    por partida, los dos lados): mediana, p95 y peor caso, con una tabla
    por facción plegable;
  - el ritmo del motor (`applyAction` por segundo);
  - el tamaño de `dist/assets` (JS y CSS, y los cinco JS más grandes).
  - Lo escribe en `GITHUB_STEP_SUMMARY`.
  - Solo falla si una decisión pasa de 1,5 s.
- `.github/workflows/comprobar.yml`: paso «Perfilado automático» después
  de build y lint.
- **Medida local:**
  - 4875 decisiones, mediana 0,0 ms, p95 0,9 ms, peor 5,5 ms;
  - motor a unas 29 000 acciones por segundo;
  - JS 3056 KB en 73 archivos (el mayor, drei, con 858 KB) y CSS 370 KB.
- Probar en local:
  `GITHUB_STEP_SUMMARY=resumen.md PERF_PROFILE=1 npx vitest run src/game/perf-profile.test.ts`

## Audio: sintonías de victoria y derrota (10 de diciembre de 2026, Claude) — VIGENTE

- `src/services/audio.ts` · `voicesForCue('victory' | 'defeat')`, solo
  síntesis y sin archivos nuevos:
  - **victoria:** arpegio mayor de cuatro notas que sube y se abre en un
    acorde de tres voces con bajo y un destello agudo que barre;
  - **derrota:** caída menor de tres notas que se posa en un acorde grave
    con un zumbido de diente de sierra.
  - Las dos duran unos 1,47 s, dentro del límite de 1,5 s de las pruebas.
  - Pasan por el limitador de la mezcla que ya existía.
  - Se siguen disparando desde `useEventDirector` con el evento `victory`.
- Prueba nueva en `audio.test.ts`: 6 voces o más, más de 1,2 s y acorde
  final de 3 voces o más que empiezan a la vez.
- Vitest 1488.
- Sin escuchar en este bloque: el propietario debería oírlas al jugar
  (encaja con la mejora 104, «Revisar el audio jugando»).

## V9 (159): el robo del turno ya volaba; queda cubierto por una prueba (10 de diciembre de 2026, Claude) — VIGENTE

- La nota «solo con hechizos de robo» estaba desfasada:
  - `drawInternal` emite el evento `draw` en todos los robos, también el
    de inicio de turno (`engine.ts`, cierre de turno);
  - `BattleDeckDock` lo anima (`deck-drawn-card`) y `HandFan` marca la
    llegada (`data-arriving`).
- Nueva e2e en `deck-dock.spec.ts`: la IA, sin mano, cierra su turno sola
  y el robo del jugador vuela y llega; la mano crece en uno. 5 verdes.
- No hay cambios de código del juego.

## V96 (246): control de intensidad de efectos (10 de diciembre de 2026, Claude) — VIGENTE

- Preferencia `effectsIntensity` (`EffectsIntensity` = 1 | 0,6 | 0,3; 1
  por defecto) con `setEffectsIntensity`.
- Ajustes: selector «Intensidad de efectos» (Alta, Media o Baja), con
  descripción, debajo de «Calidad visual».
- `Board3D` recibe la prop `effectsIntensity`:
  - presupuesto de partículas = intensidad × (1, o 0,5 si caen los FPS),
    sobre `BudgetSparkles` de la mejora 90;
  - `CameraRig` multiplica la magnitud del temblor por la intensidad.
  - Con movimiento reducido ya no había temblor; eso no cambia.
- Pruebas:
  - e2e nueva `intensidad-efectos.spec.ts`: se elige «Baja», se guarda
    0,3 y `/battle` carga sin errores de página;
  - `mobile.spec` 24 y `scenario-options` en verde;
  - Vitest 1487.
- Novedades: la línea de Ajustes menciona la intensidad de efectos.

## Mejora 85 completa: precompilar toda la escena (10 de diciembre de 2026, Claude) — VIGENTE

- `src/battle/ScenePrecompile.tsx`:
  - llama a `gl.compileAsync(scene, camera)` en `requestIdleCallback`
    (con 1,5 s de tope; si no hay `requestIdleCallback`, a los 600 ms);
  - se monta dentro del `Suspense` del escenario en `Board3D`, así que
    solo corre con el escenario ya cargado;
  - lleva `key={scenario}` para repetirse al cambiar de escenario.
- **Medida** con Playwright (calidad media): contando `linkProgram`
  después de cargar, al pulsar V (vista cenital) y arrastrar la cámara:

  | Escenario | Sin precompilar | Con precompilar |
  |---|---|---|
  | Puerto Corsarios | 12 compilaciones tardías | 0 |
  | Caldera | 0 | 0 |
  | Bosque | 0 | 0 |

  Al cargar se compilan de 6 a 17 programas más, en un momento libre.
- La prueba de medición era temporal y no se ha subido.
- Pruebas:
  - Vitest de batalla, 191;
  - e2e `battle-ui`, `scenario-options`, `scenario-preload`,
    `scenery-renewal` y `duelos-y-poderes`, 23 verdes.

## Mejora 29: búsqueda a dos turnos en finales (10 de diciembre de 2026, Claude) — VIGENTE

- `aiTactics.ts` · `replyNexusDamage(estado, yo, simulate?)`:
  - simula el cierre de turno y suma el daño directo del rival al Nexo
    propio más el mejor avance de una sola pieza;
  - es la lógica que ya usaba `danger` (solo para Duna), sacada a una
    función compartida; `danger` la usa sin cambiar su resultado.
- `ai.ts` · `chooseEndgameDefense` (`ENDGAME_NEXUS` = 10):
  - si la respuesta rival sería letal, prueba cada `attack-piece` y elige
    el que deja menos daño (entre iguales, el mejor `targetScore`);
  - no actúa si hay un `attack-nexus` que gana ya, ni en dificultad fácil;
  - en `chooseBaselineAiAction` va antes de la elección normal de
    ataques;
  - en `chooseNextAiAction` el planificador táctico (Marea, Goblins,
    Tercios y Duna) no sustituye esa defensa.
- **Hallazgo:** `runAiTurn` (simulaciones y pruebas) tiene su propio
  ejecutor `actWithPiece` y no pasa por aquí. La partida real
  (`useAiTurn`) usa `chooseNextAiAction`, así que la prueba nueva juega
  decisión a decisión como la partida real (`playAiTurn`). Por eso el
  banco `ai-regression` no cambia.
- **Posición de prueba** (`ai-puzzles.test.ts`, 26 pruebas más; 156 en
  total):
  - la IA tiene el Nexo a 2 y un solo ataque, entre un sabueso a 1 de
    Vida que la mataría y un tiranosaurio congelado;
  - antes, las 26 facciones mataban al tiranosaurio; ahora las 26 matan
    al sabueso.
- Pruebas:
  - Vitest 1487;
  - `PROP_GAMES=150` en verde;
  - e2e `ia-fluidez` y `new-faction-routes`, 8 verdes.
- Una línea nueva en las novedades.
- No es un cambio de equilibrio: corrige un fallo de juego en finales.
- **Ampliación (05:55):**
  - al repetir las cinco posiciones de la mejora 37 con el recorrido
    real, Marea, Goblins y Tercios fallaban la de «dos unidades contra una
    amenaza que una sola no tumba»;
  - `chooseEndgameDefense` valora ahora también el segundo ataque de otra
    pieza propia;
  - las posiciones de la 37 se comprueban con los dos ejecutores
    (`playAiTurn` y `runAiTurn`); la de la 29, solo con el real;
  - 156 pruebas de posiciones en verde, Vitest 1487, `PROP_GAMES=150` y
    e2e `new-faction-routes` y `game-flow` (9) en verde.
  - Nota: `e2e/ia-fluidez.spec.ts` se salta por defecto (es de
    medición); los «8 verdes» anotados en la mejora 37 eran sobre todo de
    `new-faction-routes`.

## Mejora 137: desconexiones durante una resolución (10 de diciembre de 2026, Claude) — VIGENTE

- **Revisado:**
  - el anfitrión aplica cada intención de forma atómica (`applyAction`) y
    retransmite el estado entero;
  - al reconectar, el invitado pide `resync` y recibe el estado actual;
  - por tanto no hay resoluciones «a medias» que reconciliar.
- **Hueco encontrado:** con el canal caído, `sendIntent` hacía un
  broadcast que se perdía sin rastro y `doAction` devolvía `true` igualmente.
- **Arreglo:**
  - `sendIntent` devuelve `boolean`;
  - si `room.getStatus() !== 'connected'`, no envía nada y pone
    `OFFLINE_INTENT_MESSAGE` en el mensaje de la batalla;
  - `doAction` del invitado devuelve ese resultado, así que la selección
    no se limpia como si la jugada hubiera salido;
  - el cambio de mano inicial y el orden de cartas (scry) conservan la
    selección si no se envió.
- Pruebas:
  - nueva prueba en `useNetworkSync.test.tsx` (sin conexión no envía y
    avisa; con conexión envía);
  - Vitest 1461;
  - e2e `game-flow` en verde;
  - las e2e en vivo de multijugador se saltan (el servicio está aparcado).

## Mejora 147: telemetría local opcional (10 de diciembre de 2026, Claude) — VIGENTE

- `src/store/perfLog.ts` (persist `cronicas-nexo-telemetria`, últimas 30):
  - `summarizePerf(fpsPorSegundo, pausas)` da la media y el percentil 10;
    descarta las visitas de menos de 10 s;
  - `perfSummaryLine` da el texto para Ajustes.
- `PerfTelemetry` en `Board3D`:
  - solo existe con «Mostrar rendimiento» activado;
  - además del contador en pantalla, acumula los FPS de cada segundo y
    las pausas;
  - al desmontarse, registra `{ escenario, calidad, segundos, media,
    tramo bajo, pausas }`.
- `src/pages/settings/PerfLogPanel.tsx`: va bajo el interruptor de
  Ajustes, con el resumen, «Descargar medidas» (JSON) y «Borrar».
- Nada se envía fuera del navegador.
- Pruebas:
  - `perfLog.test.ts` (2);
  - e2e nueva `telemetria-local.spec.ts`: partida ya empezada (con el
    cambio de mano abierto el lienzo está en pausa y no mide), 13 s en el
    tablero, vuelta a Ajustes, resumen guardado y luego borrado;
  - e2e de Ajustes y móvil, 27 verdes;
  - Vitest 1460.
- En la vista previa no se pudo medir: el panel estaba oculto y en
  segundo plano no se dibujan fotogramas. Por eso se comprobó con
  Playwright.

## Mejora 145: encuesta tras la partida (10 de diciembre de 2026, Claude) — VIGENTE

- `src/store/matchSurvey.ts` (persist `cronicas-nexo-encuesta`):
  - cada entrada guarda `{ seed, answer: 'si' | 'regular' | 'no', won, at }`;
  - una respuesta por semilla (responder otra vez sustituye la anterior);
  - conserva las últimas 100;
  - `surveyTally` cuenta las respuestas.
  - No se envía a ningún sitio.
- `src/pages/battle/MatchSurvey.tsx`:
  - va en `MatchResultDialog`, encima de «Descargar registro», con
    `aria-pressed` y botones de 32 px;
  - estilos `.survey` en `BattlePage.module.css`.
- Una línea nueva en las novedades de Inicio.
- Pruebas:
  - `matchSurvey.test.ts` (2);
  - la e2e de `foto-final` (derrota a 1366 × 768) comprueba ahora además
    que se responde y se guarda con la semilla, y que «Volver al inicio»
    sigue a la vista;
  - e2e `foto-final` y `records-and-decks`, 12 verdes.
- Pendiente si el propietario lo quiere: mostrar el recuento en Ajustes.

## Mejora 90: presupuesto global de partículas (10 de diciembre de 2026, Claude) — VIGENTE

- `src/battle/particleBudget.ts`:
  - `ParticleBudgetContext` (1 por defecto) y `PARTICLE_BUDGET_LOW` = 0,5;
  - `budgetedCount(n, presupuesto)` nunca devuelve menos de 1.
- `src/battle/BudgetSparkles.tsx`: `Sparkles` de drei con el presupuesto
  aplicado.
- Los 16 `<Sparkles>` de `Board3D` y los 14 escenarios usan ahora
  `BudgetSparkles`; ya no se importa `Sparkles` directamente.
- `Board3D` envuelve la escena con el proveedor:
  - el presupuesto es 0,5 cuando `PerformanceMonitor` declina (el mismo
    `resolutionFactor` que ya bajaba la resolución) y vuelve a 1 al
    recuperarse;
  - los recuentos por calidad (alta/media/baja) siguen igual y el
    presupuesto se aplica encima.
- Pruebas:
  - `particleBudget.test.ts`;
  - Vitest de batalla, 191;
  - e2e `battle-ui`, `scenario-options`, `scenario-preload`,
    `scenery-renewal` y `new-faction-routes`, 14 verdes;
  - la vista previa carga `/battle` sin errores nuevos.
- No se ha forzado una caída real de FPS para verlo en pantalla.

## Mejora 100: obstáculos en la versión publicada (10 de diciembre de 2026, Claude) — VIGENTE

- Comprobado:
  - las 82 rutas literales de `/assets/…` del código están en Git;
  - los 19 tipos de obstáculo escaneado (`scannedStyles` +
    `scenarioScans` + `colossos` en `TerrainMarks.tsx`) tienen su
    `-scan.glb` en Git;
  - en https://sefiro888.github.io/cronica-de-claude/ los 19 responden
    con HTTP 200.
- Los `.glb` nuevos sin subir (`ancient-ruin`, `colossus-fossil` y
  `volcanic-ruin`) no los pide el código, así que su ausencia no deja
  ningún escenario sin obstáculos.
- `src/battle/terrain/obstacleAssets.test.ts` (20 pruebas):
  - lee las dos tablas de `TerrainMarks.tsx`;
  - exige que cada modelo exista en `public/` y esté en `git ls-files`.

## Mejora 71: comentarista de momentos clave en la crónica (10 de diciembre de 2026, Claude) — VIGENTE

- `src/game/commentary.ts` · `commentaryFor(antes, después, yo)` compara
  el estado antes y después de cada acción y devuelve un texto solo si:
  - un Nexo pierde 6 o más de Vida de una vez;
  - un Nexo baja de más de 10 a 10 o menos (solo esa primera vez);
  - caen 2 unidades («Doble baja») o 3 o más («Barrido»); las
    estructuras no cuentan.
  - Calla si la partida ya tiene ganador (de eso se ocupa el resumen).
- `src/store/match.ts` `dispatch` añade la línea a la crónica, con 🎙 y
  sin bando, justo después de la jugada.
- Una línea nueva en las novedades de Inicio (y otra por el arreglo de la
  IA de la mejora 37).
- Pruebas:
  - `commentary.test.ts` (2);
  - `chronicle.test.ts`, con una acción real: un ataque al Nexo que lo
    deja a 10;
  - Vitest 1435;
  - e2e `cronica`, `game-flow` y `records-and-decks`, 12 verdes.

## Mejora 37: la IA en posiciones difíciles; arreglado el remate de Enanos y Centauros (10 de diciembre de 2026, Claude) — VIGENTE

- `src/game/ai-puzzles.test.ts`: 5 posiciones × 26 facciones (130
  pruebas), con la IA jugando `runAiTurn`:
  1. remata al Nexo rival (1 de Vida) con una unidad en la fila de
     ataque;
  2. avanza una casilla y remata;
  3. elimina la unidad que le ganaría el turno siguiente (su Nexo a 2).
  4. suma dos ataques para el remate (añadida después);
  5. usa dos unidades contra una amenaza que una sola no tumba (añadida
     después).
  - En total, 130 pruebas: las cinco posiciones pasan en las 26 facciones
    tras el arreglo.
- **Fallo encontrado:** Enanos y Centauros no jugaban la posición 2.
  Terminaban el turno sin mover, aunque el movimiento era legal.
  - Causa: la regla de asedio de `chooseMove` (`SIEGE`) solo deja cruzar
    a la mitad rival con escolta, con una presa adyacente o desde el
    turno 16, y el Nexo rival no contaba como presa.
- **Arreglo:**
  - si el Nexo rival tiene 10 de Vida o menos, se simula
    mover → `attack-nexus` en cada destino;
  - un destino que da la victoria cuenta como útil y se prefiere a los
    demás.
  - Es un error corregido, no un ajuste de equilibrio.
- Pruebas:
  - Vitest 1380;
  - el banco `ai-regression` no cambia (las partidas de referencia no
    llegan a esa situación);
  - `PROP_GAMES=150` en verde;
  - e2e `ia-fluidez` y `new-faction-routes`, 8 verdes.

## Mejora 143: plantilla de PR (10 de diciembre de 2026, Claude) — VIGENTE

- `.github/pull_request_template.md` incluye:
  - las comprobaciones habituales: tsc, eslint, vitest y las e2e de lo
    tocado;
  - `mobile.spec.ts`, que no corre en CI;
  - las pruebas de propiedades si se tocan reglas, y el banco de la IA;
  - la vista previa y los tres documentos de registro;
  - `releaseNotes.ts`;
  - las reglas del propietario: sin marcos, sin equilibrio por porcentaje
    y archivos que no se suben.
- La 142 («Rama y PR por bloque») sigue pendiente: ahora se publica
  directamente en `main`, como pidió el propietario.

## Mejora 94: memoria tras varias partidas, medida sin fugas (10 de diciembre de 2026, Claude) — VIGENTE

- **Método:** en la vista previa entré y salí de `/battle` varias veces
  sin recargar (con `pushState`), y en paralelo:
  - envolví `createTexture`/`deleteTexture` y `createBuffer`/`deleteBuffer`
    de WebGL2: parecía que quedaban +39 texturas y +78 búferes por visita;
  - registré los contextos WebGL creados: tras 3 visitas, los 3 tenían
    `isContextLost() === true` y no quedaba ningún canvas en el DOM.
- **Conclusión:** R3F fuerza la pérdida del contexto al desmontar y el
  navegador libera esos recursos sin llamar a `delete*`, así que aquel
  contador era un falso positivo. La memoria JS se mantiene en 98–113 MB
  en cuatro visitas (ruido normal).
- Las caras de carta ya usan `FaceTextureCache`, con cuenta de usos y
  liberación diferida.
- No hay cambios de código.

## Mejora 136: lo que ve el invitado en multijugador (10 de diciembre de 2026, Claude) — VIGENTE

- **Fugas encontradas en `guestMatchView`:**
  - se enviaba la semilla real. Con ella y la lista pública del mazo
    (`deriveSeed(seed, 1)` más `shuffleSeeded`), el invitado podía
    reconstruir todo el orden de robo del anfitrión;
  - los estados del azar de combate y de Chispa adelantaban tiradas;
  - los eventos `draw` del anfitrión llevaban el `instanceId` real, que es
    la posición en la lista del mazo (`player-card-17`), y en algún caso
    el `cardId`. Delataban la carta robada.
- **Arreglo:**
  - `seed` pasa a ser `deriveSeed(seed, GUEST_SEED_SALT)`, estable durante
    la partida. Todos los usos fuera del motor (claves, marcas, registro,
    sincronización) solo necesitan identificar la partida;
  - `combatRandomState` y `sparkRandomState` se envían vacíos;
  - los robos del anfitrión llegan sin `targetId` ni `cardId`.
- **Revisado a continuación (queda 🟢):**
  - `BoardDecision` solo lleva identificadores de fichas del tablero;
  - `pendingSpark` señala la carta que se está jugando, que ya es pública;
  - en `PlayerState` solo `hand` y `deck` son ocultas, y ya se tapan;
    `discard` y `resources` son públicas.
- Las e2e en vivo de multijugador se saltan sin el servicio, que está
  aparcado.
- Pruebas: `guestPrivacy.test.ts` (2); Vitest 1302; multijugador
  unitario, 22 verdes.

## Mejora 138: recuperar guardados rotos (10 de diciembre de 2026, Claude) — VIGENTE

- **Pruebas en la vista previa:**
  - JSON inválido en `cronicas-nexo-match` y en las preferencias: ya se
    recuperaba (Inicio, Ajustes y la batalla cargan; la batalla empieza
    una partida nueva).
  - JSON válido con forma rota (`players: {}`, `board: null`): **Inicio
    salía en blanco**, porque `resumableMatch` leía `nexusHealth` de un
    Nexo inexistente.
- **Arreglo en `match.ts`:**
  - `isRestorableMatch` exige turno, semilla, fase, bando activo, tablero
    como lista y los dos asientos con `nexusHealth` numérica, `hand` y
    `deck`;
  - si no lo cumple, `restorePersistedMatch` descarta la partida guardada
    con todo su registro;
  - las listas (historial, crónica, registro, Vida y efectos) que no sean
    listas, y `turnBoards` si no es un objeto, vuelven a su valor inicial.
- Verificado: con el mismo guardado roto, Inicio carga. Después se
  restauraron los guardados de la vista previa.
- No se ha tocado la caché del navegador ni el *service worker*, si
  existe; queda pendiente si hiciera falta.
- Ampliado en otro commit al historial (`records.ts`): `restoreRecords`
  descarta lo que no sea una lista y los registros sin `id`,
  `finishedAt`, `deckId`, `won`, `turns` o `seed`. Las preferencias ya
  completaban los campos que faltan con sus valores por defecto.
- Pruebas: `matchRestore.test.ts` (3); Vitest 1299; e2e `game-flow`,
  `home`, `battle-ui`, `records-and-decks`, `quality-of-life` y
  `new-faction-routes`, 31 verdes.

## Mejora 116: diario del comandante (10 de diciembre de 2026, Claude) — VIGENTE

- `src/store/commanderDiary.ts`: `diaryEntries(records, comandante, 8)`
  convierte el historial en entradas en primera persona. Cada una dice el
  resultado, el rival («otra persona» en PvP), el turno, los minutos, el
  daño y el mejor golpe si existe `highlight`.
- `DecksPage` incluye el panel `CommanderDiary` («Diario de {comandante}»)
  para el comandante del mazo elegido. Sin partidas, no se muestra.
- `releaseNotes.ts`: añadida una línea con jugadas memorables, diario y
  rango.
- Verificado en la vista previa con dos registros inyectados (después se
  restauró el historial).
- Pruebas: `commanderDiary.test.ts`; Vitest 1296; e2e de Mazos e Inicio,
  15 verdes.

## Mejora 114: rango por facción (10 de diciembre de 2026, Claude) — VIGENTE

- `src/store/factionRank.ts`:
  - rangos con las victorias necesarias: Recluta 0, Iniciado 1, Adepto 3,
    Veterano 6, Campeón 10 y Leyenda 20;
  - cuenta solo victorias contra la IA (no PvP) con los mazos de esa
    facción;
  - `factionRankLine` lo resume en una frase.
- `PlayPage` lo muestra encima de los preparativos (`data-testid`
  `faction-rank`).
- Es solo un reconocimiento: no toca cartas, reglas ni equilibrio.
- Verificado en la vista previa: «Tu rango con Furia: Recluta · 0
  victorias · falta 1 para Iniciado».
- Pruebas: `factionRank.test.ts` (2); Vitest 1295; e2e de `/play`, 44
  verdes.

## Mejora 122: jugadas memorables (10 de diciembre de 2026, Claude) — VIGENTE

- `MatchRecord` añade el campo opcional `highlight` (carta, daño y turno).
- `buildMatchRecord` lo rellena desde `bestPlay` de la tienda, solo si la
  mejor jugada de la partida fue tuya.
- `memorablePlays(records, 6)` ordena por daño y, a igual daño, por la más
  reciente.
- `DecksPage` incluye el panel `MemorablePlays` tras los logros. Si no hay
  ninguna jugada, no se muestra.
- Las partidas guardadas antes no traen `highlight` y no aparecen.
- Verificado en la vista previa con dos registros inyectados (después se
  restauró el historial): orden 11 y 7, con su arte.
- Pruebas: `memorablePlays.test.ts` (2); Vitest 1293; e2e
  `records-and-decks`, `decks-inspect` y `mobile`, 36 verdes.

## Mejora 144: notas de versión en Inicio (10 de diciembre de 2026, Claude) — VIGENTE

- `src/pages/home/releaseNotes.ts`: lista `RELEASE_NOTES`, la más
  reciente primero, con frases para jugadores.
- `HomePage` termina con un `<details>` plegado («Novedades · fecha»), así
  que no cambia la distribución de la página.
- **Para quien siga:** al publicar algo visible para el jugador, añade una
  línea o una entrada nueva arriba en `RELEASE_NOTES`.
- **Aviso sobre la vista previa:** el servidor de desarrollo se quedó
  sirviendo una versión intermedia de `HomePage.tsx`, editada sin el
  import, y la página salía en blanco. `touch` del archivo lo resolvió. Si
  la vista previa sale en blanco tras editar con scripts, revisa la consola
  antes de buscar el error en el código.
- Verificado en la vista previa: 9 puntos, 720 px y sin desbordamiento.
- Pruebas: Vitest 1291; e2e de Inicio, `world-interface`, `mobile` y
  `game-flow`, 32 verdes.

## Mejora 121: estadísticas por carta (10 de diciembre de 2026, Claude) — VIGENTE

- `src/store/cardStats.ts` (persistido como
  `cronicas-nexo-estadisticas-cartas`):
  - `cardsPlayedBy(matchLog, bando)` devuelve las cartas jugadas con
    éxito desde la mano, sin repetir;
  - `addCardStats` suma partidas y victorias;
  - `cardStatLine` lo resume en una frase.
- `useMatchRecorder` lo anota una vez al terminar cada partida, junto al
  historial. Los abandonos no se cuentan aquí.
- `CardInspector` acepta `playRecord`, que se pinta como `MetaItem`
  «Tus partidas»; la Galería se lo pasa.
- Verificado en la vista previa con un dato inyectado (4 partidas, 3
  victorias): «La jugaste en 4 partidas · ganaste 3 (75 %)».
- Pruebas: `cardStats.test.ts` (2); Vitest 1291; e2e de Galería,
  inspector e historial, 43 verdes.

## Mejora 117: logros ocultos; la 146 ya existía (10 de diciembre de 2026, Claude) — VIGENTE

- `achievements.ts`: campo `hidden` y ayudante `secret`. Mientras no se
  consigue, el logro sale como «Logro oculto · Sigue jugando para
  descubrirlo» con ❔ y sin barra.
- Los cinco logros ocultos, calculados con lo que ya guarda cada
  `MatchRecord` (el historial va de la más reciente a la más antigua):
  - **Revancha:** ganar con la semilla de una derrota anterior.
  - **Noctámbulo:** terminar entre las 0 y las 5.
  - **Reloj de arena:** ganar en 180 s o menos.
  - **Remontada:** ganar justo tras tres derrotas seguidas.
  - **Asedio paciente:** ganar una partida de 1800 s o más.
- El aviso de logro y el recuento «X / N» de Inicio los tratan como al
  resto, así que el total pasa de 12 a 17.
- **146:** compartir e importar un mazo como código ya estaba en
  `DecksPage`; solo se marca como hecha.
- Pruebas: 3 nuevas en `achievements.test.ts`; Vitest 1289; e2e
  `records-and-decks`, `decks-inspect` y de Inicio, 15 verdes.

## Mejora 141: semilla visible en la crónica (10 de diciembre de 2026, Claude) — VIGENTE

- `HistoryLog` recibe `seed` (`match.seed`). Abierta, muestra «Semilla N»
  y «Copiar enlace».
- El enlace es `origin + withBase('/battle') + ?seed=N` y se copia con el
  portapapeles.
- En GitHub Pages el enlace directo funciona porque el flujo copia
  `index.html` a `404.html`.
- Verificado en la vista previa: «Semilla 7», igual que en el estado
  guardado.
- Pruebas: Vitest 1286; e2e de la crónica, 13 verdes.

## Mejora 9: tamaño mínimo de las etiquetas al alejar la cámara (10 de diciembre de 2026, Claude) — VIGENTE

- **Diagnóstico:**
  - las etiquetas `Html` usan `distanceFactor` 8.6, así que su escala
    efectiva es 8.6 / (2·tan 22°·d);
  - ×0,96 en el encuadre de partida (d = 11);
  - ×1,52 en el mínimo (7);
  - ×0,66 en el máximo (16,2): el nombre de 12 px bajaba a unos 8 px, y
    menos en la fila del fondo.
- **Arreglo:** `LabelZoomFloor`, en la escena junto a `OrbitControls`.
  - Cada fotograma mide la distancia de la cámara a su objetivo y fija
    `--label-zoom` en el contenedor, solo si cambia más de 0,02.
  - `--label-scale` es ahora `calc(tamaño elegido × --label-zoom)`.
  - `labelZoomFor` mantiene la escala efectiva en ×0,8 como mínimo.
- No hay techo: el móvil acerca la cámara a propósito (`MOBILE_DISTANCE`
  7,4). El giro ya estaba limitado (ángulo polar de 0,72 a 1,03).
- Verificado en la vista previa con la rueda:
  - alejando del todo, `--label-zoom` vale 1,218 y la etiqueta mide 82 px
    (unos 63 px sin el suelo);
  - acercando del todo vuelve a 1.
- Pruebas: `labelZoom.test.ts` (2); Vitest 1286; e2e de etiquetas,
  `mobile`, `battle-ui` y `battle-inspection`, 31 verdes.

## Mejora 35 descartada tras medir (10 de diciembre de 2026, Claude) — VIGENTE

- Medí `runAiTurn` completo en las 26 facciones (30 pasos por partida):
  - el peor caso es Marea, con 10 ms;
  - le siguen Furia (6 ms) y Corsarios (4 ms);
  - la media es de 0 a 2 ms.
- En partida `useAiTurn` además reparte el turno en pasos con pausas.
  Mover la IA a un Web Worker no se notaría, así que queda ⚪.
- La medición fue una prueba temporal que no se ha guardado. Si algún día
  la IA busca más hondo, conviene repetirla.

## Mejora 21: ritmo de cadenas largas y una prueba inestable corregida (10 de diciembre de 2026, Claude) — VIGENTE

- `eventTiming.ts`: `chainScale(event, backlog)`.
  - Con 6 o más eventos detrás en la cola, aprieta daño, bajas, escudos,
    congelaciones, robos y Esencia: factor 6/(cola+1), como mínimo ×0,6.
  - Nunca toca ataques, hechizos lanzados ni invocaciones. Se respeta el
    choque lento que pidió el propietario.
- `useEventDirector`: lo aplica solo fuera de un duelo presentado
  (`exchangeRef`).
- Los efectos visuales calculan su vida desde la duración base del evento,
  así que no se cortan.
- **Prueba inestable corregida:** «el remate deja visibles…» de
  `duelos-y-poderes.spec.ts` fallaba una de cada dos veces. Medía la placa
  mientras aún entraba animada; ya asentada encaja con margen (placa
  499–555 dentro de la arena 53–587). Ahora espera con `expect.poll`
  (5 s) sin aflojar la condición. Tres de tres en verde.
- Pruebas: 2 nuevas en `eventTiming.test.ts`; Vitest 1284; e2e
  `battle-ui`, `foto-final`, `game-flow` y `duelos-y-poderes` en verde.

## Mejora 82: mano ampliada (10 de diciembre de 2026, Claude) — VIGENTE

- Preferencia `largeHand` (desactivada por defecto), con su interruptor
  en Ajustes.
- `HandFan` recibe `large` y pone `data-large`.
- En escritorio con ratón, la carta bajo el cursor sube 96 px y crece
  ×1,55. La franja no cambia de alto, así que el encaje de la pantalla y
  sus pruebas siguen igual. La carta elegida no crece más, para no tapar
  la fila de despliegue.
- Verificado en la vista previa a 1024 px de ancho: matriz ×1,55, 158 px
  de ancho y la carta entera dentro de la pantalla.
- Pruebas: Vitest 1282; e2e `battle-ui`, `drag-and-drop`, `mobile`,
  `scenario-options` y `quality-of-life`, 37 verdes.

## Mejora 74: glosario con animación (10 de diciembre de 2026, Claude) — VIGENTE

- `src/components/GlossaryAnimation.tsx` y su `.module.css`: escenas SVG
  de 3 × 3 casillas, con los dos Nexos como barras, hechas solo con CSS.
- Términos animados: impulso, golpe veloz, guardia, volador, perforar,
  vínculo vital, aturdir, alcance, adyacencia, congelar y escudo.
- Con movimiento reducido quedan quietas.
- `GlossaryPanel` coloca la escena dentro del `dd` para que el HTML siga
  siendo válido. Sale en la batalla y en la Galería.
- Verificado en la vista previa: hay 11 escenas, todas animadas y dentro
  de su tarjeta.
- Pruebas: `GlossaryAnimation.test.tsx` (2), Vitest 1282 y e2e del
  glosario (9) verdes.

## Mejora 78: tablero de turnos pasados en la crónica (10 de diciembre de 2026, Claude) — VIGENTE

- `src/battle/ui/turnBoards.ts`:
  - guarda una foto compacta (carta, bando, casilla, Vida y los dos
    Nexos) tras cada acción;
  - la clave es el turno en que se jugó, así que queda la del final de
    cada turno;
  - conserva solo los 40 últimos turnos.
- `match.ts` añade el campo `turnBoards`. Se reinicia con cada partida y se
  guarda con la partida; las partidas guardadas antes empiezan vacías.
- `HistoryLog`: «Turno N ▸ tablero» despliega `TurnBoardView`, una
  cuadrícula de 8 × 8 con la inicial y la Vida de cada ficha.
- Verificado en la vista previa: tras dos turnos aparecen los tableros 1
  y 2, y el 2 muestra las 2 fichas.
- Pruebas: Vitest 1280; e2e de la crónica y `battle-ui`, 15 verdes.
- La batería e2e completa de esta noche dio 218 verdes y 1 fallo: el
  encaje a 1366 px de `duelos-y-poderes`. Repetida sola pasa, así que es
  inestable bajo carga.

## Mejora 34: banco de regresión de la IA por facción (10 de diciembre de 2026, Claude) — VIGENTE

- `src/game/ai-regression.test.ts`: cada uno de los 26 mazos iniciales
  juega una partida fija de IA contra IA (semilla 900 + índice; rival en
  índice + 7, con 80 pasos como máximo).
- El ganador, el turno y la Vida de los Nexos se guardan en
  `src/game/__snapshots__/ai-regression.test.ts.snap`.
- Es determinista: dos ejecuciones seguidas coinciden.
- Si un cambio en la IA o en las cartas altera una partida, la prueba
  falla. Revisa la diferencia y, si el cambio es buscado, actualiza con
  `npx vitest run -u src/game/ai-regression.test.ts`.
- No es un objetivo de equilibrio: el equilibrio sigue aparcado.
- Estado inicial: 13 victorias del primer jugador, 11 del segundo y 2
  partidas sin terminar en 80 pasos.

## Mejora 77: atajos configurables; la vista de jugadas pasa a J (10 de diciembre de 2026, Claude) — VIGENTE

- **Corrección:** la vista de jugadas de la mejora 73 usaba V, que ya era
  la vista cenital (`CameraHotkeys.tsx`). Ahora va en J por defecto.
- Preferencia `keyBindings`:
  - acciones `endTurn`, `tuckHand`, `overview` e `inspect`;
  - valores por defecto E, H, J e I;
  - `setKeyBinding` rechaza lo que no sea una letra, las teclas
    reservadas (`RESERVED_KEYS`: N, C, Z, V, 1–9) y las letras ya usadas.
- Editor en Ajustes: «Atajos de teclado en la batalla», con un aviso si la
  letra no está libre y un botón «Restablecer».
- `HowToPlay` muestra las letras elegidas.
- **Corrección móvil:** los botones del recomendador (mejora 70) medían
  29 px de alto y fallaba `mobile.spec.ts` («objetivos táctiles» en
  `/play`). Ahora tienen 36 px como mínimo, igual que el editor de
  atajos. Esa e2e no corre en CI; conviene pasarla tras tocar botones.
- Verificado en la vista previa: V se rechaza con aviso y T se acepta.
- Pruebas:
  - `keyBindings.test.ts`: 2 pruebas.
  - Vitest: 1253.
  - e2e de atajos, Ajustes y móvil: verdes (`mobile.spec.ts`: 24).

## Mejora 81: marcas de planificación (10 de diciembre de 2026, Claude) — VIGENTE

- `BoardCell` atiende `onContextMenu` (sin menú del navegador) y pinta
  `PlanMarker`, un rombo violeta que no capta clics.
- `BattlePage` guarda las marcas atadas a `match.seed`, así que se borran
  solas al empezar otra partida. En modo foto no se puede marcar.
- Anotado en la guía (`HowToPlay`).
- Verificado en la vista previa: un clic derecho pone la marca y otro la
  quita.
- Vitest: 1251. e2e `battle-ui`, `battle-inspection` y `drag-and-drop`:
  verdes.

## Mejora 24: elegir el carácter del rival (10 de diciembre de 2026, Claude) — VIGENTE

- Preferencia `rivalPersonality`: `auto` (por defecto), `aggressive`,
  `guarded` u `opportunist`. Selector «Carácter» en «Jugar».
- `useAiTurn` pasa a la IA una copia del estado con `aiPersonality`. En
  `chooseMove`, la personalidad elegida manda sobre la de la facción solo
  para el asiento `ai`. La partida guardada no cambia.
- Pruebas:
  - Nueva en `ai-personality.test.ts`: con `aiPersonality: 'guarded'`,
    Furia decide igual que Orden.
  - Vitest: 1251.
  - e2e `decks-inspect`, `game-flow` y auditoría móvil: verdes.

## Mejora 31: por qué jugó así la IA (10 de diciembre de 2026, Claude) — VIGENTE

- `src/game/aiExplain.ts` (`explainAiAction`) redacta el motivo a partir
  del resultado de la jugada, no de la búsqueda interna de la IA:
  - una baja, con o sin su unidad en pie;
  - un desgaste;
  - paso libre al Nexo, con la Vida que te queda;
  - avanzar o replegarse;
  - un hechizo contra tu unidad con más Ataque.
- `store/match.ts` lo añade a la entrada de la crónica como «— por qué: …».
  El historial corto no cambia.
- Pruebas:
  - `aiExplain.test.ts`: 3 pruebas.
  - Vitest: 1250.
  - e2e `cronica`, `drag-and-drop`, `game-flow` y `records-and-decks`: 13
    verdes.

## Mejora 70: recomendador de primera facción (10 de diciembre de 2026, Claude) — VIGENTE

- `src/pages/factionAdvice.ts` (`ADVISOR`) combina 3 estilos × 2
  complejidades. Cada combinación lleva a una de las seis facciones
  básicas (Furia, Vacío, Orden, Arcano, Naturaleza, Sombra), sin repetir.
- `FactionAdvisor.tsx` es un desplegable en «Jugar» con un botón «Elegir
  este mazo».
- Atención: `factionAdvice.ts` no puede llamarse `factionAdvisor.ts`,
  porque en Windows chocaría con `FactionAdvisor.tsx` (solo cambia la
  mayúscula).
- Verificado en la vista previa: Defender + Sencilla → Orden.
- Pruebas:
  - `factionAdvice.test.ts`: 1 prueba.
  - Vitest completo y e2e de mazos, `centauros-smoke` y auditoría móvil:
    verdes.

## Mejora 80: paleta de cartas con Ctrl+K (10 de diciembre de 2026, Claude) — VIGENTE

- `src/layout/CardPalette.tsx` se monta en `AppShell` fuera de la batalla.
  - Ctrl+K o Cmd+K abre la paleta; las flechas eligen e Intro abre la
    carta.
  - `searchCards` ignora tildes y pone primero los nombres que empiezan
    por el texto.
- La Galería acepta `?carta=<id>` y abre esa carta en el inspector. Al
  cerrarla con Esc o con el botón, se limpia la URL.
- Verificado en la vista previa: «dragon» → Dragón de Escarcha se abre;
  Esc cierra y vuelve a `/gallery`.
- Pruebas:
  - `CardPalette.test.ts`: 2 pruebas.
  - Vitest: 1246.
  - e2e de Galería e inspector: 6 verdes.

## Mejora 72: resumen del rival antes de jugar (10 de diciembre de 2026, Claude) — VIGENTE

- `src/pages/rivalSummary.ts` calcula, para el mazo rival elegido:
  - sus tres unidades más fuertes (Ataque + Vida);
  - sus tres palabras clave más repetidas.
- `PlayPage` lo muestra bajo el selector de rival, junto al comandante y
  su poder. Con «Al azar» no sale nada.
- Verificado en la vista previa con Oriel (Dragón de Escarcha 5/7…,
  Guardia ×4).
- Pruebas:
  - `rivalSummary.test.ts`: 1 prueba.
  - Vitest: 1243.
  - e2e que pasan por `/play`: 9 verdes.

## Mejora 75: consejo concreto al perder (10 de diciembre de 2026, Claude) — VIGENTE

- `src/pages/battle/defeatAdvice.ts` elige una sola causa, por este
  orden:
  - un golpe final de 10 o más de Vida;
  - una carta rival que fue el MVP con mucho daño o muchas bajas;
  - una derrota antes del turno 11;
  - un Nexo rival con 8 o menos de Vida.
- `MatchResultDialog` lo muestra bajo la gráfica como «Para la próxima: …».
- Pruebas:
  - `defeatAdvice.test.ts`: 4 pruebas.
  - e2e nueva en `foto-final.spec.ts`: derrota a 1366 × 768 con el
    consejo visible y «Volver al inicio» dentro de la pantalla. Las 3
    pruebas de ese archivo: verdes.

## Mejora 69: consejo la primera vez que aparece una mecánica (10 de diciembre de 2026, Claude) — VIGENTE

- `src/battle/mechanicTips.ts`: `KEYWORD_TIPS` explica las siete palabras
  clave con el mismo texto que las reglas de las cartas.
- Cuando una aparece por primera vez en el tablero (de cualquier bando, o
  prestada), `BattlePage` muestra «Nueva mecánica · …» durante 7 s (los
  avisos normales duran 3,6 s).
- Lo ya visto se guarda en `cronicas-nexo-consejos-vistos`.
- Ampliado a mecánicas de campo con `FIELD_TIPS` / `nextFieldTip`:
  - Niebla: −1 al daño a distancia; se disipa al comenzar el turno de quien
    la creó.
  - Despojos: un Orco que llega los devora y gana +1/+1.
  - Puertas: una cerrada corta el paso; se abre o cierra una vez por turno.
  - Lo ya visto se guarda en `cronicas-nexo-consejos-campo`.
  - e2e de Corsarios, Enanos, rutas y `battle-ui`: 16 verdes.
- Pruebas:
  - `mechanicTips.test.ts`: 2 pruebas.
  - Vitest: 1238.
  - e2e de batalla (`battle-ui`, `battle-inspection`, `duelos-y-poderes`,
    `goblins-spark`, `minotauros-smoke`): 26 verdes.

## Mejora 10: alto contraste en el tablero (10 de diciembre de 2026, Claude) — VIGENTE

- Preferencia nueva `highContrastPieces` (por defecto desactivada) con su
  interruptor en Ajustes.
- `Board3D` recibe `highContrast` y marca el visor con `data-contrast`.
- Las reglas al final de `Board3D.module.css` ponen nombres, cifras y
  estados sobre negro opaco con borde blanco de 2 px.
- Verificado en la vista previa: las cifras salen con fondo negro y borde
  blanco.
- Vitest: 1236. e2e `battle-ui`: verde.

## Mejoras 73 y 83 (10 de diciembre de 2026, Claude) — VIGENTE

- **73. Vista de jugadas (tecla J; al principio era V, que chocaba con la vista cenital).**
  - En `BattlePage.tsx`, `playsOverview` / `overviewPlays` alternan con V.
  - Sin nada seleccionado, ilumina la unión de las casillas de movimiento y
    de los objetivos de ataque (incluido el Nexo) de todas tus unidades.
  - Se apaga sola al seleccionar algo.
  - Anotada en la guía (`HowToPlay.tsx`).
  - Verificada en la vista previa: se iluminan a la vez las casillas de dos
    unidades.
  - e2e `battle-ui` y `battle-inspection`: verdes.
- **83. Confirmación configurable.** Ya existía: «Avisar al ceder el
  turno» en Ajustes y confirmación al abandonar. Solo se marca como hecha.

## Mejora 22: el MVP cuenta los efectos automáticos (10 de diciembre de 2026, Claude) — VIGENTE

`recordContributions` (`src/game/contributions.ts`) ignoraba las acciones
sin fuente, como `end-turn`. Por eso el daño de estructuras al comenzar el
turno, el veneno y otros efectos automáticos no sumaban para el MVP. Ahora,
si la acción no nombra la fuente, cada evento de daño se atribuye a la
pieza de su `cardId` en el tablero, prefiriendo la que está en la casilla
de origen (`from`).

- Prueba nueva en `contributions.test.ts`.
- Vitest completo: 1236.

## Audio: golpes grabados (10 de diciembre de 2026, Claude) — VIGENTE

El propietario autorizó descargar bibliotecas de audio («la respuesta es
sí»). Se descargaron desde Chrome los packs CC0 de Kenney. Solo llegó
**Impact Sounds**: Chrome dejó pasar la primera descarga y frenó las
siguientes (RPG Audio, Interface Sounds, UI Audio y Music Jingles), casi
seguro por el permiso de «descargas automáticas múltiples» del sitio, que
debe dar el propietario.

- Archivos y licencia:
  - `public/assets/audio/impacts/`: 90 OGG (932 KB).
  - `LICENSE-Kenney-CC0.txt`: CC0, sin atribución obligatoria.
  - El zip original queda en Descargas, fuera del repositorio.
- Módulo nuevo `src/services/audioSamples.ts`:
  - `SAMPLE_CUES` asigna capas grabadas a ataques (por tipo), impacto,
    destrucción, aterrizaje, pasos, escudo, hielo, trueno y clic de interfaz.
  - Cada golpe elige una de cinco variantes al azar y varía su velocidad
    ±6 %.
  - Las muestras se cargan en segundo plano al crear el motor de audio. Si
    no cargan, suena el sintetizador como antes.
  - Con grabación, el sintetizador queda debajo a 0,22 solo para el timbre
    de facción.
- Pruebas:
  - `audioSamples.test.ts`: 4 pruebas (archivos existentes, respaldo,
    una fuente por capa).
  - El doble de WebAudio gana `playbackRate`.
  - En el navegador, las 90 muestras se decodifican.
  - Vitest completo: 1235. e2e `duelos-y-poderes`: 17 verdes.
- Siguiente en audio:
  - Bajar los otros cuatro packs (hay que permitir en Chrome las descargas
    múltiples de kenney.nl).
  - Fanfarrias de victoria y derrota con Music Jingles.
  - Música de fondo grabada (falta una fuente CC0; OpenGameArt bloquea las
    consultas automáticas).

## Mejora 41: Orcos según su dosier; mejora 41 terminada (10 de diciembre de 2026, Claude) — VIGENTE

Las 8 cartas complementarias de Orcos (dosier en
`tools/datos/dosieres-borradores.json`, ids `orcos-*`) ya siguen su texto.
`dossierRules.json` tiene 110 cartas. La mejora 41 queda cerrada para las
seis facciones nuevas.

- Motor:
  - Decisión nueva `spoils`: la Chamana de la Ceniza puede quemar unos
    Despojos al comenzar tu turno (opcional) para curar 2 al Nexo.
  - `returnFromThePile`: con 10 Trofeos, El Que Vuelve de la Pila vuelve
    del descarte a unos Despojos libres al comenzar tu turno y los devora.
  - Golpe al Caído reutiliza `bonus-damage-wounded-target` (2, o 4 si ya
    estaba dañada) y `unit-only`, que ahora también rechaza estructuras.
  - Carne para la Horda destruye la aliada elegida y abre la decisión
    `orc-buff` (hasta dos Orcos, +2/+2 permanente). La IA sacrifica a su
    aliada más débil.
  - La Última Carga quema todos los Trofeos: +1 de Ataque por cada 3 y
    Perforar para todas las unidades este turno.
  - Pozo de Despojos: una vez por turno, cualquier muerte deja además
    Despojos en una casilla libre junto al pozo.
  - Arena de Desafíos: +1 de Ataque y −1 al contragolpe recibido. Decisión
    de diseño: «adyacente» a la arena incluye las diagonales. Los ataques
    van en línea recta, y con adyacencia ortogonal la propia arena taparía
    siempre el tiro, así que la carta nunca se activaría.
  - La pasiva `corsair-start-heal-adjacent` pasa a llamarse
    `start-heal-adjacent-ally`, porque la usan también la Hoguera del
    Campamento y otras facciones.
- Pruebas:
  - `orcos-dossier.test.ts`: 8 pruebas.
  - Vitest completo: 1231.
  - Propiedades del motor con 150 partidas: sin fallos.
  - e2e `new-faction-routes`: 8 verdes.

## Mejora 41: Minotauros según su dosier (10 de diciembre de 2026, Claude) — VIGENTE

Las 20 cartas complementarias de Minotauros ya siguen su dosier.
`dossierRules.json` tiene 102 cartas.

- Motor:
  - `growAfterSurvivingHit`: el Heredero del Asta Rota gana +1/+1
    permanente la primera vez cada turno que sobrevive a un golpe. Campo
    `growUsedTurn`.
  - Tumba de los Campeones (`first-ally-death-heal-nexus`): la primera
    unidad propia que muere cada turno cura 1 al Nexo.
  - Razón `ally-buff` (+1/+1 permanente) para el Corazón del Laberinto.
  - Pasivas nuevas: `entry-ally-attack`, `entry-ally-shield`, `slow-target`
    (solo contra una unidad enemiga) y `allies-pierce-until-end` (Perforar
    prestado, que caduca con el turno).
  - El Corredor de Bronce reutiliza `centaur-first-move-buff`.
- Pruebas:
  - `minotauros-dossier.test.ts`: 20 pruebas.
  - El umbral de «cartas medibles» de `card-behaviour.test.ts` baja a 70,
    porque las cartas del dosier tienen sus propias pruebas.
  - Vitest completo: 1222.
  - Propiedades del motor con 150 partidas: sin fallos.
  - e2e `minotauros-smoke`: verde.

## Mejora 41: Centauros según su dosier (10 de diciembre de 2026, Claude) — VIGENTE

Las 20 cartas complementarias de Centauros ya siguen su dosier.
`dossierRules.json` tiene 82 cartas.

- Motor:
  - Razón `ally-move`: Movimiento extra hasta el final del turno, guardado
    como `movementModifier` negativo.
  - Ayudante `addAlliesMovement`.
  - Pasivas nuevas: `entry-ally-heal`, `entry-ally-move`,
    `entry-allies-move`, `target-move-until-end`, `ally-reposition`,
    `grant-retreat-turn` (campo de pieza `grantedRetreatTurn`, que también
    vale para `queueCentaurRetreat`), `allies-move-until-end`,
    `start-allies-move` y `enemy-unit-only` (para limitar el objetivo a
    unidades).
  - Renombrados a nombres genéricos: `corsair-start-heal-choice` →
    `start-heal-ally-choice` y `corsair-first-entry-health` →
    `first-entry-health`.
- Pruebas:
  - `centauros-dossier.test.ts`: 19 pruebas para 20 cartas.
  - La del Veterano descuenta la ganancia por moverse que ya da la facción
    o el comandante, comparando con una unidad de alcance 2 sin la
    habilidad.
  - Vitest completo: 1203.
  - Propiedades del motor con 150 partidas: sin fallos.
  - e2e `centauros-smoke`: verde.

## Mejora 41: Enanos según su dosier (10 de diciembre de 2026, Claude) — VIGENTE

Las 20 cartas complementarias de Enanos ya siguen su dosier mediante
`dossierRules.json`, que tiene 62 cartas.

- Motor:
  - Elección nueva de tipo `enemy` con `candidateIds` (Atalaya de Piedra:
    en un empate de cercanía elige el jugador).
  - Razón `ally-shield` para escudar a una aliada (Portador, Muralla, Cerco
    de Escudos con dos elecciones). Las elecciones de aliada excluyen las ya
    elegidas.
  - Pasivas nuevas: `entry-self-shield`, `entry-adjacent-ally-shield`,
    `dwarf-open-gates-move`, `choose-allies-shield`, `dwarf-safe-path`,
    `dwarf-oath`, `repair-target-structure`,
    `dwarf-start-scry-closed-gate`, `start-strike-nearest-enemy` y
    `start-repair-self`.
  - Se reutilizan `dwarf-entry-gate`, `dwarf-closed-gate-attack`,
    `entry-heal-structure`, `target-permanent-buff`, `grant-keyword` y
    `shield-all-allies`.
- `corsair-entry-ally-attack` se ha renombrado a
  `entry-adjacent-ally-attack`, porque también lo usa el Heraldo del
  Portón.
- Abrir las Puertas abre las dos puertas propias cerradas más cercanas a la
  aliada elegida. Es automático porque no existe una elección de puertas;
  pendiente de mejorar si el propietario lo pide.
- Pruebas:
  - `enanos-dossier.test.ts`: 20 pruebas.
  - `data.test.ts` admite reglas breves si la carta tiene palabra clave
    («Guardián.»).
  - En `card-costs.test.ts` hay un tablero nuevo con una estructura propia.
  - Vitest completo: 1184.
  - Propiedades del motor con 150 partidas: sin fallos.
  - e2e `enanos-smoke` y `enanos-puerta-profunda`: verdes.

## Mejora 41: Corsarios según su dosier (9 de diciembre de 2026, Claude) — VIGENTE

Las 22 cartas complementarias de Corsarios tenían habilidades adaptadas casi
al azar (Niebla al entrar o Saqueo repartidos). Ahora usan el texto y los
efectos de su dosier, mediante `src/game/dossierRules.json`, que tiene ya 42
cartas: Hongos y Corsarios.

- Motor (`engine.ts`):
  - Elección nueva de tipo `ally` (razones `ally-attack`, `ally-heal`,
    `ally-mist`).
  - Las elecciones de movimiento respetan `adjacent`/`anchor` y
    `excludePieceId`.
  - `applyMistArrival` reúne el favor de Marek y el escudo del Astillero.
  - `applyMistRaid` (Mil Tormentas) actúa al atacar piezas y al Nexo.
  - Artillero: daño previo desde la Niebla. Cazador: roba al destruir.
  - Navegante: elección opcional de Niebla en la casilla abandonada, una vez
    por turno.
  - Muelle: +1 de Vida permanente a la primera unidad que entra.
  - Inicio de turno: Faro, Taberna, Cocinero y Observatorio.
  - Hechizos: Abordaje (solo sobre una aliada en Niebla), Señal, Escape,
    Emboscada (+1 de daño si el objetivo está en Niebla) y Última Travesía.
  - Saqueo nuevo: `corsair-loot-ally-attack` y `corsair-loot-scry`, en la
    lista `CORSAIR_LOOT`.
- Fallo real de la IA corregido (`ai.ts`, `settleDecisions`): las elecciones
  que abre un ataque o un movimiento bloqueaban el turno de la IA y la partida
  se quedaba parada. Prueba nueva `ai-progress.test.ts`: una partida IA
  contra IA por mazo inicial, comprobando que cada turno avanza.
- Nota de reglas: la Niebla propia caduca al comenzar tu turno, antes de los
  efectos de inicio. El Observatorio solo roba con Niebla rival o creada
  durante ese mismo turno. Se ha respetado el texto.
- Pruebas:
  - `corsarios-dossier.test.ts`: 22 pruebas, una por carta.
  - Vitest completo: 1164.
  - Propiedades del motor con 200 partidas: sin fallos.
  - Lint: limpio.
  - e2e `corsarios-smoke`: verde.
- Pendiente de la 41: Enanos, Centauros y Minotauros (20 cartas cada una) y
  Orcos (8). Después, audio (antes de descargar nada se pide permiso con
  nombre, licencia y tamaño).

## Avisos de combate y duelo más lento (9 de diciembre de 2026, Claude) — VIGENTE

Petición del propietario: mejorar los avisos «Resistencia 5 → 4 −1» y
«Destruida» y que el choque carta contra carta sea más lento y espectacular
para que dé tiempo a leerlo todo.

- `CombatDuel.tsx`: el aviso de Vida es ahora `HealthTicker`
  (`data-testid="health-ticker"`). Es una pastilla en una línea: la cifra
  vieja queda tachada, la nueva entra grande y el daño va en una insignia
  roja. La baja es `DeathSeal` (`data-testid="death-seal"`): un sello carmesí
  con calavera que entra de golpe.
- `BattlePlate`: lleva `data-keyword`. Los avisos grandes del tablero tienen
  más tamaño y la cifra en su propia insignia, y «baja» se ve como sello
  carmesí.
- Ritmo:
  - La presentación previa pasa de 900 a 1500 ms (Normal) y de 1450 a
    2200 ms (Cinemático).
  - El golpe se estira ×1,5 en Normal, que antes no se estiraba, y algo más
    en Cinemático.
  - Hay una pausa de lectura nueva tras el golpe (`duelReadDuration`: 1700 ms
    en Normal, 2600 ms en Cinemático, 0 en Rápido). Un clic la adelanta
    («Clic para continuar»).
  - Con movimiento reducido no hay pausas.
- El «Combo ×N» va prendido al borde superior del parte de combate, porque
  suelto tapaba el relato.
- Pruebas:
  - Vitest completo: 1116.
  - Lint: limpio.
  - e2e de `duelos-y-poderes` y `battle-spectacle-shots`: verdes. Ajustados
    `eventTiming.test.ts` y la comprobación de Vida del e2e de Fimbul/Duna.
- `types.ts` incluye ya los tipos preparados para Corsarios (decisión
  `ally`, `excludePieceId` y contadores por turno). Aún no se usan; Corsarios
  sigue pendiente en la mejora 41.

## Supabase: proyecto del multijugador caído (9 de diciembre de 2026, Claude) — HISTÓRICA, resuelta el 23 dic.

> Decisión del propietario (9 de diciembre de 2026): «supabase olvídalo hasta que yo te diga». No proponerlo ni retomarlo hasta que lo pida.

- `src/multiplayer/supabaseClient.ts` apunta a `cawihzwnibqxrplkhpbm.supabase.co`, cuyo dominio ya no resuelve: era un proyecto gratuito, se pausó y se borró. **El multijugador no puede conectar.**
- Plan acordado, aplazado por decisión del propietario («dejalo más adelante»):
  1. El propietario crea o inicia sesión en su cuenta de Supabase y conecta el conector oficial de Supabase (MCP) en Claude.
  2. Claude crea el proyecto (si pide confirmar un coste, se enseña antes), las tablas y las reglas RLS, y cambia `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (o los valores por defecto).
  3. Claude prueba una sala entre dos navegadores y publica.
- Usos futuros posibles: guardado en la nube, clasificación de la Liga y ranking de cartas.
- Aviso: el plan gratuito pausa los proyectos tras una semana sin uso.

## Mejora 41: Hongos según su dosier (9 de diciembre de 2026, Claude) — VIGENTE

- Diagnóstico: las 110 cartas de Corsarios (22), Hongos, Enanos, Centauros, Minotauros (20 cada una) y Orcos (8) entraron el 1 de diciembre con habilidades repartidas por `tools/integrate-faction-complements.py` entre las que el motor ya sabía hacer. Casi ninguna coincidía con su dosier (`tools/datos/siete-facciones-borradores.json`, `docs/DISENO-CARTAS-*.md`).
- Mecanismo: nuevo `src/game/dossierRules.json` (id → `rules` + `effects`) que `cards.ts` aplica encima de `factionComplements.json` al cargar. El generador no se toca. **Si se vuelve a ejecutar el script, las reglas del dosier siguen mandando.**
- **Hongos (20 cartas) hecho.** Motor nuevo:
  - Elecciones de red `mycelium-attack`, `mycelium-move` y `mycelium-repair` (estructuras), más `mycelium-link` en el movimiento.
  - Pasivas `mycelium-entry-attack`, `mycelium-entry-move`, `mycelium-entry-repair`, `mycelium-self-entry-shield`, `mycelium-start-scry-connected`, `start-heal-nexus` y `mycelium-start-buff-choice`.
  - Hechizos `mycelium-canto`, `mycelium-link`, `mycelium-draw-large-network` y `heal-all-own`.
  - La Gran Conexión reutiliza `mycelium-power-buff` con valor 2.
- La IA sabe apuntar Canto y Enlace a una aliada. El diálogo táctico rotula cada elección («Elige quién gana +1 de Ataque este turno», etc.).
- Pruebas: `src/game/hongos-dossier.test.ts` (18, una por carta). Vitest 144 archivos / 1116 pruebas, lint limpio, 200 partidas del agitador, e2e `hongos-cruces-micelio` y `hongos-smoke` en verde.
- **Pendiente de la 41:** Corsarios, Enanos, Centauros, Minotauros y Orcos, con el mismo método (comparar dosier y actual, reutilizar efectos existentes, añadir lo mínimo al motor, una prueba por carta).

## Mejora 148: pruebas de propiedad del motor (9 de diciembre de 2026, Claude) — VIGENTE

- Nuevo `src/game/engine-properties.test.ts`. Un agitador con semilla (mulberry32) juega partidas mezclando turnos completos de la IA y acciones al azar de todos los tipos, muchas ilegales a propósito: casillas fuera del tablero, ids inexistentes, el jugador sin turno, objetivos del bando equivocado, Ofrendas, poderes, devorar, romper obstáculos.
- Propiedades comprobadas tras CADA acción:
  - Una acción rechazada no cambia el estado y siempre explica el porqué.
  - Una acción aceptada deja un estado legal: tablero, casillas únicas, Vida > 0, cartas y comandantes conocidos, Nexo ≥ 0, ningún NaN, coherencia entre ganador y fase.
  - Ninguna carta se evapora ni se duplica. Se cuentan las hundidas (`sunkenUnits`) y se siguen las cartas que vuelven con etiqueta nueva (Indrayani, Karma).
  - El turno no retrocede y solo avanza con fin de turno.
  - Determinismo: repetir las mismas acciones da el mismo estado, y `createMatch` con la misma semilla da la misma partida.
- Por defecto, 26 partidas × 500 pasos (unas 2400 acciones aceptadas, unos 4 s). A mano: `PROP_GAMES=400 PROP_STEPS=800` (unos 22 s) en verde. `PROP_STATS=1` imprime el recuento.
- Los dos avisos iniciales eran de la propia prueba (hundidas y renombres), no del motor.
- Pruebas: Vitest 143 archivos / 1098 pruebas, lint limpio.

## Mejora 254 cerrada: comportamiento carta a carta (9 de diciembre de 2026, Claude) — VIGENTE

- Nuevo `src/game/card-behaviour.test.ts` (18 pruebas):
  - Unas 130 cartas con efectos de datos (daño, robar, descartar, curar unidad o Nexo, escudo, Ataque temporal o permanente, congelar, aturdir, silenciar, refrescar movimiento o ataque, destruir, ralentizar, daño al Nexo, rebote, derribo de estructuras, palabra clave prestada) se juegan en un tablero controlado y se mide el resultado exacto. La cifra aplicada debe aparecer en el texto.
  - Las 200 instantáneas, en tres tableros: ninguna puede jugarse sin cambiar nada. Las 9 situacionales (Estampida del rebaño, La caza en manada, Puesta de primavera, Banquete tras la batalla, Eclipse, Karma, Cuenta de los días, Plano maestro, Santiago y cierra España) tienen escenario propio con su condición.
  - Efectos al atacar: Elemental de Tormenta, Dragón de Escarcha, Basilisco del Caos, Berserker Ignívoro, Heraldo de la Ruina y Draco de Magma.
- Fallos reales corregidos en `engine.ts` (`resolveEntryEffects`): el Leviatán de las Simas no empujaba al entrar, y la Tejedora de Algas no ralentizaba al entrar (solo lo hacían los hechizos). El texto de la Tejedora dice ya «durante su próximo turno», que es lo que dura.
- Pendiente, fuera de la 254: las 521 pasivas con lógica propia solo tienen comprobación de que su id se usa en el motor y la de coste. Medirlas una a una entra en la 148 (pruebas de propiedad).
- Pruebas: Vitest 142 archivos / 1094 pruebas, lint limpio, e2e `marea-targeting` en verde.
- Siguiente según el propietario: 148, luego 41, y después el audio general (música, ataques, todo; hoy suena «rayante y mecánico»). Para el audio quiere bibliotecas descargadas: confirmar licencias y pedir permiso antes de descargar.

## Parte de combate en grande y previsión sin retraso (9 de diciembre de 2026, Claude) — VIGENTE

- Petición del propietario: la previsión al apuntar («Ataca… / daño / Sin contragolpe») tardaba en salir, y durante el choque faltaba información clara para los dos bandos.
- Causa del retraso: el duelo anterior se quedaba 1,8 s en pantalla tras vaciarse la cola (`useEventDirector`) y `BattlePage` ocultaba la previsión mientras existiera `director.exchange`. Ahora la previsión solo cede ante un duelo con la cola ocupada (`queueBusy`); si el jugador apunta mientras el duelo se apaga, la previsión manda y el duelo se retira.
- Nuevo `src/pages/battle/CombatReport.tsx` (+ `.module.css`): panel ancho (hasta 900 px) abajo al centro dentro del duelo. Cabecera «Tu bando ataca / El rival ataca» y tipo de ataque (cuerpo a cuerpo, a distancia con alcance, al Nexo); retrato, Ataque y Vida antes → después de cada lado con su veredicto; cifra grande de daño (Ataque en la fase de presentación) y flecha de contragolpe; fila de efectos (golpe decisivo, Desafío, habilidades de `combatTraits` de ambos lados, escudo absorbido, Perforar al Nexo, Vínculo vital, contragolpe o por qué no lo hay); relato `duelStory` debajo. Sustituye al relato suelto y al cartel «Desafío · condición cumplida» de `CombatDuel`.
- El mazo propio (`BattleDeckDock`) se oculta mientras dura un duelo: tapaba el parte.
- Pruebas: Vitest 141 archivos / 1076 pruebas, lint limpio; e2e `parte-choque`, `duelos-y-poderes` (18), `battle-spectacle-shots`, `deck-dock` en verde. Capturas en `tools/captures/duelos-y-poderes/duelo-*.png`.

## Mejora 254: cartas fieles a su texto y a su coste (9 de diciembre de 2026, Claude) — VIGENTE

- **Costes**: `src/game/card-costs.test.ts` juega las 742 cartas jugables en una partida sin descuentos, con exactamente su coste en fuentes de su facción.
  - Todas se juegan gastando justo eso, y con una Esencia menos se rechazan. Ninguna fallaba.
  - La mano y el cobro usan la misma función (`handCardCost` / `handCardPayment`).
  - Prueba incluida: tableros con objetivos especiales y resolución de la Chispa de Goblins.
- **Textos**: `src/game/card-text-fidelity.test.ts` vigila tres cosas:
  - que las palabras clave del texto coincidan con las activadas, en los dos sentidos y con sinónimos;
  - que todo efecto pasivo declarado se consulte en el motor;
  - las cartas corregidas en este bloque.
- **Cartas corregidas**:
  - **Esqueleto Guerrero**: no resucitaba nunca. Ahora, al morir, si a su dueño le quedan 2 de Esencia de Sombra sin usar, las gasta y vuelve a su casilla con toda su Vida. Se ha reescrito el texto para que lo diga exactamente.
  - **Arquera del Nilo**: el daño extra con Juicio no se aplicaba. Ahora cuenta en el ataque, en el contragolpe, en la previsión y en la cifra que se ve, mediante `judgementAttackBonus` en `duna.ts`.
  - **Altar de Combustión**: los voladores enemigos ya no pueden pasar por encima.
  - **Coheteador, Jinete de jabalí y Acorazado de latas**: les faltaban, respectivamente, Volador, Impulso y Guardia (`expansionSeeds.json`).
  - **Fénix Pavesa** (Volador) y **Altar de Combustión, Gólem Azur, Guardián Escarchado, Oso Forestal, Guardián del Robledal, Paladín Glorioso y Lancero del Alba** (Guardia): tenían esas habilidades sin decirlo. Ahora el texto las menciona. No cambia cómo juegan.
- Las cifras fijas programadas por carta se revisaron a mano en una muestra; todas coinciden.
- Pendiente para cerrar la 254: una prueba de comportamiento carta a carta de las 748.
- Pruebas: Vitest 1076 pasadas, lint limpio. La batería e2e completa está en curso antes de publicar.

## Modos descartados, Liga aparcada y mejoras fundamentales (9 de diciembre de 2026, Claude) — VIGENTE

- **Decisión del propietario**: de los modos nuevos solo se hará la **Liga contra la IA**, cuando la IA esté entrenada. El diseño está en [LIGA-CONTRA-IA.md](../LIGA-CONTRA-IA.md): todos contra todos, 3 puntos por victoria y 0 por derrota, y clasificación de cartas por facción y de toda la liga. Las mejoras 124–128 y 130–134 pasan a ⚪.
- **Nueva mejora urgente 254**: cada carta hace lo que dice su texto y cuesta exactamente la Esencia que marca.
- **Mejoras fundamentales, en el orden propuesto**:
  1. **Reglas fiables**: 254, 41 y 148.
  2. **IA competente**: 34, 27, 32 y 26.
  3. **Partida clara y con buen ritmo**: 9, 21, 73, 83, 69 y 75.
  4. **Estabilidad y rendimiento**: 91, 94 y 138.
  5. **Validación con personas**: 40, 96 y 104.
  - El equilibrio por porcentaje de victorias sigue aparcado (mejoras 25 y 39).
- Recuento: 🟢 114, 🟡 15, 🔴 108, ⚪ 17. Total: 254.

## Barra principal e inicio rediseñados; fuera Aventuras y Laboratorio (9 de diciembre de 2026, Claude) — VIGENTE

- **Decisión del propietario**: borrar los modos Aventuras y Laboratorio («no me gustan»). Los modos nuevos (liga, etc.) se harán más adelante.
  - Borrados `AdventurePage`, `AdventureRoute`, `LaboratoryPage`, `game/adventure*`, `store/adventure*` y sus pruebas e2e; quitadas rutas, enlaces y el código de aventura en `BattlePage`, `HomePage` y `store/match.ts`.
  - El tipo `mode: 'adventure'` se conserva solo para que una partida antigua guardada se descarte y empiece una escaramuza normal.
- **Barra de navegación** (`layout/AppShell`): letra de inscripción Cinzel (`@fontsource/cinzel`, licencia OFL, variable `--epic`), cada sección es una gema en rombo que se enciende, rombos separadores entre grupos (jugar · mundo · colección), «Jugar» como placa de oro forjado con destello, filo dorado inferior con gema central y brillo que lo recorre, anillo de runas girando en el emblema. Iconos nuevos para Atlas y Galería. Altura 88 px (móvil 118 px).
- **Cifras del inicio** (`pages/home/HomeStats.tsx`): medallones con cifras grandes en oro que suben desde cero al aparecer (valor final siempre en el texto para lectores y pruebas), panel «Tu crónica» con anillo de acierto, barra de logros, racha en verde/rojo y el reto del día como sello.
- Pruebas: lint y tsc limpios, Vitest 1066 pasadas, e2e de inicio, móvil y poderes 44 pasadas. La batería completa previa (bloque de poderes) dio 224 pasadas y 0 fallos.
- Publicado junto con el bloque «Poderes de facción explicados».

## Poderes de facción explicados (9 de diciembre de 2026, Claude) — VIGENTE (publicado)

Continúa el bloque «Combate y poderes mejor explicados»: ahora los contadores de facción bajo el título del turno también se explican.
- `pages/battle/factionPowerHints.ts` (función pura, con pruebas) calcula cada lectura:
  - Mandato, mareas, Extinción, Cuenta del Sol, Hybris, Runo, Juicio y Trofeos;
  - para cada una: qué es, qué hace ahora y qué falta para el siguiente paso, con tono bueno, aviso o neutro.
- `FactionPowers.tsx`:
  - cada contador es un botón que abre un panel con esa explicación; se cierra con la × o con Esc;
  - cuando una lectura cruza un umbral sale un aviso grande durante 3,4 s. Los umbrales son: Mandato que cambia de manos, Hybris en 6, Juicio activado, nuevo bono de Runo, umbral de Trofeos, Extinción que empieza o es inminente;
  - la marea y la Cuenta del Sol no avisan, porque cambian a menudo;
  - el aviso espera mientras haya animación (cola de eventos, foco de hechizo, duelo o cartel de evento) para no taparse con ellas.
- Pruebas:
  - `factionPowerHints.test.ts` (nuevo) y `FactionPowers.test.tsx` (actualizado);
  - e2e `duelos-y-poderes.spec.ts`: el aviso del Mandato tras el hechizo y el panel de la Hybris;
  - capturas en `tools/captures/duelos-y-poderes/poder-explicado-1366.png` y `aviso-mandato-*.png`.

## Tráiler y dosieres de Héroes y Villanos (9 de diciembre de 2026, Claude) — VIGENTE

Trabajo fuera del repositorio; no cambia código ni hay nada publicado.
- **Tráiler**: carpeta `Desktop\Trailer-Cronicas-del-Nexo` con:
  - guion de unos 2 minutos;
  - 21 prompts de vídeo para Gemini (Veo), en 7 días de 3 vídeos más un día de reserva;
  - 12 planos del juego para grabar con `Win+Alt+R`;
  - guía de montaje en CapCut y prompt del logotipo;
  - 178 referencias en PNG copiadas de `public/assets`: Nexo y mundo, 32 escenarios, 32 comandantes, 79 míticas y 26 sigilos.
  - 12 comandantes solo existen a 480 px; van marcados `--baja-resolucion` y el guion no los usa.
- **Dosieres nuevos** en `Desktop\Cronicas-facciones\dosieres`: `FACCION_CAMPEONES.md` (Gesta/Leyenda y Juramento) y `FACCION_PROSCRITOS.md` (Infamia, Precio por su cabeza y Deserción).
  - Cada uno trae 61 cartas y 2 comandantes para elegir.
  - Decisión del propietario: personajes inventados, uno por facción de origen, sin repetir y sin las reglas de su facción.
  - Comprobado que ningún id choca con `src/game`. Se renombraron los nombres que chocaban con comandantes existentes o con nombres de mitos.
- **Identidad de facciones para Codex**: carpeta `Desktop\Identidad-Facciones`, preparada para que Codex diseñe cartas nuevas sin conocer el juego.
  - `LEEME.md`, `REPARTO-DEL-MAZO.md` (control de personajes, caras y posturas) y `GUIA-PROMPTS-ARTE.md`.
  - 26 carpetas, cada una con `FICHA.md` (identidad, ejemplos y lista de cartas existentes), unas 12 imágenes de ejemplo y, si existe, `dosier-original.md`.
  - Se quitaron de los ejemplos las ilustraciones antiguas con texto dentro.
- Pendiente: el propietario genera los vídeos poco a poco. Si al grabar el juego aparece algún fallo visual, lo anotará en `03-GRABAR-PARTIDAS.md`.

## Combate y poderes mejor explicados (9 de diciembre de 2026, Claude) — HISTÓRICA

Pedido del propietario: más información de qué pasa cuando una carta choca con otra y poderes más llamativos y mejor explicados. También decidió **aparcar el equilibrio de facciones** (no retocar cartas ni IA por porcentajes).
- Parte de choque al apuntar (`pages/battle/ClashForecast.tsx`):
  - atacante y defensor cara a cara, con Ataque, Vida, daño y qué le pasa a cada uno;
  - notas del porqué (`clashNotes` en battleHints.ts): contragolpe o su ausencia (a distancia, sin Ataque), escudo, Perforar, Vínculo vital, Aturdir;
  - sobre las cartas del tablero queda solo el veredicto principal, porque antes se montaban.
- Relato del duelo (`duelStory` en presentation.ts), franja abajo al centro:
  - antes del golpe: «Ataque X contra Vida Y»;
  - después: daño y caída, escudo, contragolpe y Perforar;
  - la Vida a 0 se cuenta ya como caída. «¡Golpe final!» pasa a «¡Golpe mortal!» en unidades.
- Poder de comandante:
  - la regla sale en grande bajo el nombre en la entrada, con el sello «Poder único · una vez por partida»;
  - el panel «Qué hace» abre con la regla y es más ancho.
- Pruebas: vitest 1077; tsc y lint limpios; 63 e2e de combate, poderes y móvil pasan; nueva `e2e/parte-choque.spec.ts`.

## Tercera tanda de ideas visuales y plan de asedio (9 de diciembre de 2026, Claude) — HISTÓRICA (publicada)

Hecho (commits en `main`):
- V56 niebla en los bordes (`EdgeMist.tsx`, textura de bruma propia: `glowTexture` con mezcla normal no se ve; no se monta en calidad baja).
- V44 contadores 3D (`CounterStack.tsx`): escudo en fichas azules y huevos del Nido en fichas de hueso, a los costados de la carta.
- V29 línea de apuntado (`AimLine.tsx`): arco de luz del atacante al objetivo de `attackPreview`; parte queda tras el cartel de previsión.
- V75 flechas fantasma del turno rival (estado derivado `rivalTrail` en la escena; `e2e/resumen-rival.spec.ts`).
- V35 carta que vuela al descarte (`DiscardFlight`), V90 MVP en pedestal giratorio (ResultHero.module.css), V17 derrape y chispazo al ser empujada, V67 órbita de cámara en el golpe final (NexusFocus).
- V28 marcada ya existente (escarcha, maldición y contagio sobre la carta).
- Punto 25, plan de asedio en `ai.ts` (`SIEGE`, solo Enanos y Centauros):
  - no despliega estructuras delante de unidades propias;
  - descarta pasos que ni acercan ni dan presa;
  - cruza el centro con al menos una escolta a 2 casillas, o desde el turno 16.
  - Medido contra las 25 facciones (2 semillas, ambos asientos): Centauros pasa del 9 % al 17 %; Enanos se queda en el 2 % con todas las variantes (escolta 2, paciencia 22 y 24, priorizar tropa). **Decisión del propietario:** retocar el Ataque de las cartas de Enanos.
  - Pruebas en `ai-personality.test.ts`. El script de medida quedó fuera del repositorio.

Pruebas: vitest 1072 pasan, tsc y lint limpios; e2e de lo tocado pasan (resumen-rival, nexus-collapse, foto-final). Batería e2e completa: 223 pasan, 0 fallos (22 min). Publicado en `origin` y desplegado.
Pendiente: V9, V41, V60, V72, V78, V85, V94, V96 a medias; ⚪ aplazadas con motivo (V18, V45, V55, V59, V62); punto 251 y Enanos a decisión del propietario.

## Las 100 ideas visuales, segunda tanda (9 de diciembre de 2026, Claude) — HISTÓRICA (publicada)

Hecho y publicado en `origin` (cronica-de-claude):
- V36 venganza: las aliadas vecinas de la ficha caída giran la «embestida» hacia el asesino 1,1 s (`e2e/venganza.spec.ts`).
- V7 estructuras que emergen del suelo en cuatro capas (`arrivalMotion.ts`); V93 pasos `move-heavy` / `move-flyer` (audio.ts, useEventDirector busca la ficha en el tablero porque el evento move no trae cardId).
- V15 ruta prevista (`RoutePreview.tsx`, casillas encendidas en cadena al pasar el ratón por un destino de movimiento).
- V14 polvo en la embestida de unidades con Impulso; V42 hilos de luz al curar; V4 estela del Nexo de quien invoca a la casilla (EventEffects).
- V99 opción «Modo cine en el turno rival» (preferences `cinemaRivalTurn`, `data-cinema` en la batalla; paneles y mano a 14 % de opacidad, vuelven al pasar el ratón).
- V100 aviso «Resolución reducida para mantener la fluidez» la primera vez que baja la resolución.
- Marcadas ⚪ con motivo: V18 y V45 (sin mecánica en el motor), V55 (parecida al mapa de peligro que se quitó), V59 y V62 (coste de rendimiento, medir antes).

Pruebas: vitest 1069 pasan; tsc y lint limpios; batería e2e completa previa 221 pasan, 0 fallos; tras esta tanda 28 e2e de las zonas tocadas pasan.
Sin comprobar a ojo: la ruta prevista (en captura la tapa el resaltado de casillas válidas) y la construcción por capas.
Pendiente: V44, V56 y las 🟡 del checklist; plan de asedio de la IA (punto 25); decisión del propietario sobre el punto 251.

## Las 100 ideas visuales, primeros bloques (9 de diciembre de 2026, Claude) — HISTÓRICA (publicada)

**Decisión del propietario:** le gustaron las 100 ideas de [100-IDEAS-VISUALES-2026-12-09.md](../100-IDEAS-VISUALES-2026-12-09.md); se añadieron al [checklist](../CHECKLIST-2026-12-09.md) como puntos 151–250 y pidió hacerlas todas sin parar. También pidió revisar el proyecto para rescatar lo que ya existe y no rehacerlo: el checklist marca 🟢 «ya existía» lo encontrado (unas 30 ideas) y 🟡 lo que existe a medias.

Hecho en estos bloques:
- **V71 y V76 · Avisos sobre los Nexos:** «¡Puedes rematarlo!» si hay remate y «¡En peligro!» si lo que llega en el turno rival (`incomingNexusDamage` en `ai.ts`) basta para derribar el propio. La etiqueta muestra además las unidades de cada bando (`⚔n`). El texto principal va en su propio `<span>` para no cambiar lo que se lee.
- **V81 · Finalizar turno late** cuando no queda nada útil por hacer (`data-idle`).
- **V82 y V83 · Resplandor bajo la ficha:** rojo latiendo con 1 de Vida y ámbar si tiene Ataque mejorado.
- **V23 · Cifras de daño** con arco, rebote y caída, con deriva lateral estable por suceso.
- **V32 · Alma que asciende** al hacerse añicos una carta, con el color de su facción.
- **V12 · Huellas** en la casilla de salida al moverse.
- **V84 · Retratos** de la carta en las entradas de la crónica.
- **V97 · «Reducir destellos»** en Ajustes: quita el destello de pantalla completa de los impactos.
- **V64, V68 y V65 · Cámara con teclado** (`CameraHotkeys.tsx`): V vista desde arriba, F1–F3 recuperan vistas y Mayús+F1–F3 las guardan (`cronicas-nexo-vistas-camara`), Z acerca a la ficha elegida (el doble clic ya abría la ficha de la carta).
- **V91 · Sonido espacial:** `playSynthCue` acepta `pan`; cada suceso se sitúa según su columna, al 60 %, con la reverberación centrada.
- **V37 · Trofeo:** calavera dorada durante la ronda en la ficha que remató a otra (se deduce de la cola: ataque seguido de la baja de su objetivo).
- **Fallo corregido (punto 253):** un ataque nada más cargar dejaba el lienzo en blanco para siempre. `FallenPieces` pedía la textura de la carta fuera de un `Suspense`; la suspensión salía del `Canvas` y R3F desmontaba su raíz. Pasaba ya antes de hoy. Prueba: `e2e/lienzo-carga.spec.ts` (falla sin el arreglo).
- **Punto 50 · Gritos de entrada** (`entryCries.ts`): las unidades raras y míticas dicen al invocarse una frase de su facción (dos por facción, elegida de forma estable). El texto de ambientación de la carta sigue reservado al epitafio.
- **V52 · Luz de turno** (`TurnTint.tsx`): hemisférica suave, cálida en tu turno y fría en el rival; siempre montada para no recompilar sombreadores.
- **V34 · Bajas encadenadas** (`KillStreak.tsx`): «¡Doble baja!», «¡Triple baja!» o «¡Masacre!» con menos de 4 s entre bajas.
- **V50 · Nexo que se cura** (`NexusMend.tsx`): motas verdes en espiral al subir su Vida.
- **V92 · Silencio dramático:** nuevo atenuador `duck` tras el bus de música (`duckMusic`); cae casi a cero durante la presentación del remate.
- **V79 · Esencia gastada** (`EssenceSpend.tsx`): «−N» flotante junto a la reserva.
- **V26 · Contraataque visible:** el daño con `retaliation` dibuja un trazo del defensor al atacante y la cifra dice «Contraataque».
- **V86 y V87 · Final de partida:** las supervivientes del ganador saltan y las del perdedor se inclinan (`outcome` en `BoardCard`); al perder la música se apaga despacio. El resumen esperaba solo a la cola y tapaba el tablero al instante: ahora espera 2 s (0,4 con movimiento reducido), con la clave `finishKey` en `BattlePage`.
- **V88 · Foto del desenlace** (`FinalSnapshot.tsx`, `finalPhotos.ts`): JPEG de 640 px tomado 1,1 s tras el final, se guardan seis en `cronicas-nexo-fotos-finales`; el resumen la usa de fondo tras el retrato con enlace «Descargar foto». Como bloque aparte empujaba los botones fuera de pantalla a 1366 × 768.
- **V6 · Onda al aterrizar:** vecinas a una casilla se bambolean al caer una rara, mítica o estructura (`tremorKey`).
- **V8 · Fuente jugada:** chispa en arco de la mano a la reserva (`EssenceGain`).
- **V16 · Inclinación al moverse:** 0,14 rad hacia cada paso (`MOVE_LEAN`).
- **V5 · Casilla que se prepara:** el marco que late del cursor de teclado sale también bajo el ratón en destinos válidos.
- **V36 · Venganza:** las aliadas vecinas de la caída giran hacia el asesino 1,1 s (`glareKey`).
- Revisado y ya existente: V1, V2, V21, V39, V40 (caída con polvo, entrada por facción, retroceso con chispas, sellos de área, foco del poder).
- Pruebas nuevas: `finalPhotos.test.ts`, `e2e/foto-final.spec.ts`, `nexus-alert.test.ts`, `entryCries.test.ts`, `e2e/avisos-tablero.spec.ts` (avisos, trofeo, doble baja, Esencia), `e2e/camara-atajos.spec.ts`, `e2e/lienzo-carga.spec.ts`, `e2e/nexo-cura.spec.ts`.
- Verificación: 1066 pruebas unitarias, lint y compilación limpios. Batería e2e completa (antes de los últimos seis cambios): 214 pasan y 1 falla, `obstacles.spec.ts` a 1366, que captura un fotograma con tiempo justo y coincidió con otras pruebas en paralelo; sola pasa 15 de 15. Las pruebas de los cambios posteriores se pasaron por archivo. Publicado en `origin` (`83d10d5`).

Pendiente: el resto de ideas V en 🔴 del checklist (unas 20) y después el plan de asedio de la IA para Enanos y Centauros (punto 25). Decisión pendiente del propietario: `IllustratedGoblinBoard` (punto 251).

## Cartas del tablero sin marco y bloque A (9 de diciembre de 2026, Claude) — HISTÓRICA (publicada)

**Decisión del propietario:** en el tablero no quiere marcos ni bordes 3D alrededor de la carta: la carta tal cual. Le gustaron todas las mejoras visuales del bloque A del plan (cara a cámara, luz propia, brillo por rareza, lupa, cifras, arte vivo) y pidió seguir sin parar.

- Se retiró el cuerpo metálico de la ficha (`BoxGeometry` 0,83 × 0,07 × 1,02) y su ribete con remaches y gemas (`CardFrameTrim`, borrado de `CardFinish.tsx`). La cara impresa ocupa ahora todo el alto (1,02 en vez de 0,9) con la proporción 2:3 de la textura; `alphaTest` recorta la silueta de cada facción, también en la sombra. La carta que cae al morir (`FallenPieces`) se ve igual.
- Propia/rival, que antes indicaba el color del marco, la dice un resplandor aditivo en el suelo bajo la ficha: dorado las propias, rojo las rivales, ámbar latiendo si se puede atacar.
- Medidas comunes en `cardStandee.ts`: escala `CELL_SIZE / 0.86` (antes `/ 1.0`, carta ~7 % mayor) e inclinación de 1,30 rad (antes 1,22): más erguida, más arte visible con la misma huella.
- Luz propia del arte de 0,6 a 0,72 (0,34 si está agotada).
- `CardSheen.tsx`: franja de brillo diagonal que cruza la carta y se desplaza al orbitar. Fría en raras e iridiscente en míticas, recortada con el alfa de la cara (nunca sale de la silueta). Su programa se mantiene compilado con un guardián en `PrepareCombatEffects`.
- Lupa: con el ratón encima (sin estar desplegando ni con la ficha elegida) la carta crece ×1,3 y se adelanta hacia la cámara.
- `e2e/fluidez.spec.ts` busca ahora las fichas por `userData.cardFace` en vez de por el cuerpo eliminado.
- `e2e/fimbul-art.spec.ts` cuenta las dos caras con el nuevo grosor (±0,004 en vez de ±0,038).
- Brillo rebajado tras verlo en captura: la primera intensidad (0,55) tapaba la ilustración de la mítica con un arcoíris; queda en 0,2 (mítica) y 0,16 (rara), con franja más estrecha.

### Batallas más terribles (puntos 9, 10 y 13 del plan)

- **La carta se hace añicos al morir** (`CardShatter.tsx`): tras un 18 % de grietas con temblor y destello, revienta en 70 esquirlas triangulares irregulares con su trozo de ilustración, que salen despedidas, giran, caen con gravedad del mundo y se consumen con el color de la facción. Las facciones etéreas (Vacío, Sombra, Marea) se elevan en vez de caer. Es una sola malla y un solo shader: todo el movimiento va en el shader de vértices, sin coste de CPU por fotograma. Su programa se precompila con un guardián. Con movimiento reducido se conserva la caída sobria anterior.
- **Remate con la cámara clavada:** en la baja, el acercamiento dura 520 ms (antes 320) al ×1,4 y la sacudida sube de 0,09 a 0,11.
- **Nexo agonizando:** con 10 de Vida o menos late con doble latido que se acelera cuanto menos le queda. Los cristales y la luz viran al rojo de alarma y el pedestal da un respingo a cada latido. La tensión musical por Vida del Nexo (punto 14) ya existía en `battleStrain`/`setBattleTension`.
- Verificado con capturas a 1920 y 1366 (lupa sobre la mítica, secuencia de baja a 0,9/1,5/2,1/2,7 s, Nexo a 6). Pasaron 1054 pruebas unitarias, compilación y lint.

### Resto del plan de 22 (9 de diciembre, Claude)

- **6 · Cifras:** ya eran chapas al pie de la carta, sin tapar la ilustración. Con sitio (casilla sin vecinos) se abren hacia las esquinas inferiores (`gap: 26px`); en mesa llena siguen juntas.
- **8 · Arte vivo en míticas** (`livingArt.ts`): parche `onBeforeCompile` al material de la cara que hace «respirar» la ilustración (±1,2 % de zoom y una deriva mínima) solo dentro de la ventana de arte (`CardFrame.art`); el chasis impreso no se mueve. Un único programa para todas las míticas (`customProgramCacheKey`) precompilado con un guardián. Desactivado con movimiento reducido.
- **11 · Marca del arma:** el shader de desgaste (`CardSurfaceWear`) dibuja en la carta golpeada la marca del atacante según `attackKindFor`: tajo cruzado, tres zarpazos, estrella de grietas (aplastamiento) u orificio con grietas (flecha, disparo, rayo, púas). Arde al rojo unos 0,7 s y queda como cicatriz oscura mientras la unidad sigue herida.
- **12 · El escenario reacciona** (`ArenaReaction.tsx`): con una baja, daño al Nexo o 4+ de daño, las luces puntuales del escenario parpadean (se restauran siempre a su intensidad) y cae una cortina de polvo (un `Points` de 90 partículas, inactivo fuera de la reacción).
- **14 · Tensión del final** y **16 · chispas por facción**: ya existían (`battleStrain`/`setBattleTension`; `FactionSignature`, `HitSpill`, `ImpactBurst`).
- **15 · Sonido:** la baja suma un golpe sub-grave y un estallido de cristal de tres ráfagas; los golpes (`impact`, `destroy`, ataques físicos, aterrizaje) varían ±5 % de tono para no sonar idénticos.
- **17 · IA con personalidad** (`aiPersonality` en `ai.ts`): agresiva (avanza), guardiana (Orden, Bosque, Arcano, Enanos, Jade, Fimbul, Kalevala, Colosos: intercepta a los intrusos en su mitad antes de avanzar) y oportunista (Sombra, Vacío, Marea, Plaga, Corsarios, Hongos, Bestiario: se arrima a la presa más débil). Solo cambia el orden de movimientos, no la legalidad ni los ataques. Prueba en `ai-personality.test.ts`; pasan las 712 pruebas del motor.
- **18 · Previsión al apuntar:** ya existía (`VerdictBadges`, «Vida 1 → 0»).
- **19 · Teclado:** `1`…`9` eligen la carta de la mano en esa posición (una fuente se juega directamente). Documentado en la guía de cómo jugar. Atajos configurables: pendiente.
- **21 · Equilibrio (medido, sin tocar cartas):** `RUN_BALANCE=1 BALANCE_SEEDS=2`, 1300 partidas con las 26 facciones. Arriba: La Rueda 94 %, Bestiario 88 %, La Medida y el Exceso 85 %, Pohjola 84 %. Abajo, sobre todo las facciones nuevas: Hongos 27 %, Colosos 24 %, Picas 21 %, Chispa 19 %, Minotauros 19 %, Corsarios 17 %, **Centauros 9 %** y **Enanos 2 %**. La Horda (74 %) es la única nueva arriba. Repetido con todas las IAs agresivas, las cifras apenas cambian (±4 puntos): la personalidad no desequilibra. Una traza de Enanos contra Furia muestra que despliega bien (vigías, defensores, puertas, bastiones) pero no hace ni un punto de daño al Nexo rival en 30 medios turnos: el mazo es demasiado defensivo para la IA y la simulación no usa su escenario (Puerta Profunda). **Decisión pendiente del propietario:** subir el Ataque de algunas unidades de Enanos y Centauros o dar a la IA un plan de asedio para esos mazos. No se tocó ninguna carta. El simulador también tenía fijado `19` mazos en su desglose; ahora comprueba que el informe cubra todos.
- **22 · Tutorial jugable en tres partidas (hecho):** `src/game/tutorialLessons.ts` define tres lecciones como partidas preparadas del motor, sin reglas especiales: *Primeros pasos* (fuente, despliegue, golpe al Nexo; Nexo rival a 6), *El choque* (leer la previsión y derribar dos defensores; Nexo a 8) y *Magia y mando* (Lluvia de Ceniza y el poder de Kaela, que barre a los tres Clérigos; Nexo a 7). Se entra desde «Jugar» (`/battle?leccion=<id>`), el panel `src/pages/battle/LessonPanel.tsx` tacha cada meta cuando el estado de partida lo confirma y, al ganar, ofrece la lección siguiente en lugar del diálogo de resultado. Las lecciones superadas se guardan en `localStorage` (`cronicas-nexo-lecciones`) y salen con ✓ en «Jugar». Una partida de lección guardada nunca se reanuda como escaramuza (`isLessonMatch`). El coach `GuidedTutorial` no se muestra durante una lección. Pruebas: `tutorialLessons.test.ts` (las metas se pueden cumplir con el motor real) y `e2e/lecciones.spec.ts` a 1920 y 1366.
- **20 · Rendimiento (medido el 9 de diciembre, mismo equipo AMD integrado, `RUN_FLUIDITY=1`):** mesa llena con **316 dibujos** (antes 348–412) y 69 000 triángulos; reposo p95 24 ms a ambas resoluciones, sin fotogramas de más de 50 ms. Combate a 1920 × 1080: p95 39 ms, **máximo 137 ms** (antes picos de unos 380 ms); a 1366 × 768: p95 27 ms, máximo 85 ms. Hechizo: máximos de 97 y 66 ms. La IA decide en menos de 1 ms. Quitar la caja y el marco de cada carta, y precompilar el brillo, la rotura y el arte vivo, explica la bajada de dibujos y de picos; las cifras varían entre ejecuciones. Siguen 12–14 fotogramas de más de 50 ms por combate: candidatos a revisar más adelante.
- **19 · Controles de PC:** atajo 1–9 de la mano y **crónica navegable**. La crónica (`src/battle/ui/HistoryLog.tsx`) guarda ahora 60 jugadas con turno y bando (`chronicle` en el almacén de partida; `history` sigue con sus 10 frases por compatibilidad y como respaldo de partidas guardadas antiguas). Abierta, agrupa por turno, de la más reciente a la más antigua, marca en dorado las tuyas y en rojo las del rival, y filtra por Todo, Tú o Rival. La tecla **C** la abre y lleva el foco a la última jugada; las flechas, Inicio y Fin la recorren sin mover el cursor del tablero, y Esc la cierra. Esc no la cierra mientras dura una cinemática, porque la cinemática lo usa para saltarse. Pruebas: `src/store/chronicle.test.ts` y `e2e/cronica.spec.ts` a 1920 y 1366. **Pendiente:** atajos configurables por el jugador.

## Caldera tras las cuatro tandas (9 de diciembre de 2026, Claude)

`PERF_SCENARIO=caldera RUN_FLUIDITY=1`, 32 unidades. A 1920 × 1080: p95 en reposo de **20 ms** (el 4 de diciembre se midieron 70 ms), combate con p95 de 40 ms y máximo de **160 ms** (antes, 130 y 370 ms), y hechizo con p95 de 30 ms y máximo de 100 ms. No se creó ningún programa gráfico nuevo (antes, 64 → 65). A 1366 × 768, tres ejecuciones seguidas variaron mucho: de 190 a 327 fotogramas en 5 s y máximos de combate de 160 a 230 ms. La mejor coincidió con 1920 (p95 de 20 ms en reposo y de 40 ms en combate) y la peor dio 30 y 80 ms. Esa variación parece del equipo, no del cambio, pero **conviene repetir la medición con el equipo en reposo** antes de dar cifras definitivas para 1366. Para seguir reduciendo los picos del combate hace falta perfilar una compilación de producción: el perfil actual incluye la sobrecarga de React en desarrollo (`jsxDEV`).

## Remate visible (9 de diciembre de 2026, Claude)

Si la cola de eventos ya contiene la destrucción del objetivo, la embestida se marca como `lethal`: el contacto se prolonga de 0,46 a 0,63 del recorrido (frente a 0,54–0,58 en un golpe normal) y la contundencia pasa al máximo. La duración del evento no cambia; la pausa se resta del regreso. Hay una prueba dirigida en `combatImpulse.test.ts`. Pasaron 1054 pruebas unitarias, compilación, lint y 21 pruebas de navegador de combate, duelos y Nexo. Falta valorarlo en una partida humana.

## Combate y hechizo sin compilar shaders (9 de diciembre de 2026, Claude)

Con `DIAG_COMBAT_CPU=1`, el perfil del combate a 1920 mostraba unas 190 muestras en `getProgramInfoLog`: se compilaba durante el golpe aunque `PROGRAMAS_GRAFICOS` saliera igual antes y después. Con `DIAG_PROGRAMS=1` se vio la causa: **los programas se destruían y se recreaban**. La carta que cae al morir (`FallenPieces`) usa materiales transparentes que no comparte ninguna ficha viva. Al desmontarse se liberaba su programa, de modo que cada baja lo volvía a compilar; además, se creaba otra variante para el reflejo. El primer hechizo compilaba también las superficies de `SpellChoreography` y el shader propio de su conjuro emblemático.

- `ImpactDebris.tsx` mantiene **testigos** permanentes (arte y marco de la carta caída) y los prepara con `compileAsync` en tiempo ocioso, junto con las superficies de la coreografía (`choreographyWarmup`) y los conjuros emblemáticos **presentes en los mazos de la partida** (`emblematicWarmup`; no se preparan los 16).
- `FallenPieces` queda dentro del grupo `fallen-pieces`, también omitido por el reflejo.

Con `DIAG_PROGRAMS=1`, en Sanctuary con 32 unidades, ya no aparece **ningún programa nuevo ni en el combate ni en el hechizo** a ninguna de las dos resoluciones. A 1920, el máximo del combate pasó de 210 → 170 ms y el p95 del hechizo de 30 → 20 ms; a 1366, el hechizo quedó con un p95 de 20 ms y un máximo de 70 ms. El pico restante del combate ya no se debe a la compilación: hay que perfilar React, el recolector de memoria y la subida de buffers. Pasaron 1053 pruebas unitarias, compilación, lint y 27 pruebas de navegador dirigidas (combate, poder de comandante, duelos y poderes, Corsarios, interfaz de batalla, colapso del Nexo y flujo de partida).

## Reflejo del agua sin tablero y segunda tanda de impacto (9 de diciembre de 2026, Claude)

- **Reflejo planar más barato** (`ReflectiveWater` + `materials/reflectionSkip.ts`): las losas (`board-cells`) y las fichas (`board-pieces`) se ocultan durante la captura del reflejo. Cada captura (10 por segundo en calidad media) las volvía a dibujar todas y obligaba a cada material a cambiar a su variante sin mapeo de tonos; eso era el `getParameters/getProgram` que aparecía en el perfil en reposo. El Puerto de Corsarios conserva el tablero en su reflejo (`reflectBoard`), porque su canal se ve entre las cartas; lo mismo cualquier agua a menos de 0,5 bajo el tablero (hielo del Fiordo).
- **Destello del arte golpeado**: durante 160 ms sube la autoiluminación del material del arte de la defensora; no se añaden mallas.
- **Aplastamiento al encajar**: la ficha golpeada se achata y ensancha en el primer cuarto del retroceso, más cuanto mayor es el golpe.
- **Remate**: las bajas y el daño al Nexo provocan un empujón de cámara corto, 1,35 veces el de un ataque normal.

Medición `RUN_FLUIDITY=1` (Sanctuary, 32 unidades, AMD integrada). Reposo: p95 de 30 → **20 ms** a ambas resoluciones, de 243 → 308 fotogramas en 5 s a 1920 y de 266 → 325 a 1366. Combate a 1920: p95 de 50 → 40 ms y máximo de 380 → **210 ms**. A 1366: p95 de 30 ms y máximo de 70 ms. Los programas gráficos no cambian durante el combate. La suite completa de navegador (lanzada tras la primera tanda) dio 206 aprobadas, 184 omitidas y ningún fallo; tras esta tanda pasaron las 9 pruebas dirigidas de combate, batalla, flujo, Nexo y Corsarios, además de 1053 pruebas unitarias, compilación y lint. Pendiente: valoración humana del peso de los golpes y comprobar a simple vista el reflejo de los lagos con la cámara girada.

## Golpes con más peso y sombras bajo demanda (8 de diciembre de 2026, Claude)

Petición del propietario: batalla más potente y a la vez más ligera.

- **Pausa de impacto** (`combatPose` en `src/battle/combatImpulse.ts`): la embestida queda clavada en el contacto entre 0,46 y 0,54–0,58 del recorrido, con un temblor mínimo. El contacto sigue en 0,46 porque los efectos se sincronizan ahí. El retroceso sale casi de golpe (pico al 22 %), se asienta con un temblor que decae y su amplitud crece con la contundencia (`Impulse.weight`: Ataque del atacante; daño recibido o 1 si muere).
- **Sacudida direccional** (`CameraRig`): un muelle amortiguado en la dirección del golpe sustituye el temblor aleatorio. Al terminar, la cámara vuelve a su posición. Las bajas también sacuden. El golpe al Nexo es el más fuerte.
- **Destello de pantalla** (`src/battle/ImpactFlash.tsx`): una viñeta HTML con animación CSS solo en golpes de 3 o más, bajas, daño al Nexo y poderes de comandante. No toca el lienzo 3D. Se omite con movimiento reducido y en modo foto.
- **Sombras bajo demanda** (`ShadowScheduler`): el mapa de sombras se rehace en cada fotograma solo durante acciones, eventos pendientes o arrastre; en reposo, uno de cada cuatro fotogramas. Las losas a la misma altura dejan de proyectar sombra; solo las terrazas elevadas la conservan.

Medición con `RUN_FLUIDITY=1` en la mesa de 32 unidades de Sanctuary (AMD integrada; las cifras varían entre ejecuciones). A 1366 × 768, los dibujos pasaron de 476 a 348–412 según coincida o no un fotograma de sombras. En combate, el p95 pasó de 50 a 40 ms y el máximo de 370 a 80 ms; en el hechizo, el máximo pasó de 140 a 90 ms. A 1920 × 1080 el combate siguió con picos de unos 380 ms: **todavía no hay una mejora demostrada a esa resolución**, y el p95 en reposo siguió en unos 30 ms. Se capturó el destello en un golpe real de 5 de daño a ambas resoluciones, sin errores. Pasaron 1053 pruebas unitarias, compilación y lint. Pendiente: valoración humana del nuevo peso de los golpes, posibles retrasos visibles de sombras con fichas en reposo y nuevos recortes de dibujos (fichas y decoración instanciadas).

## Nuevo repositorio `cronica-de-claude` (8 de diciembre de 2026) — VIGENTE

**Actualización del 9 de diciembre:** por decisión del propietario, el repositorio es ahora **público** y GitHub Pages está activado desde `gh-pages`. Se juega en **https://sefiro888.github.io/cronica-de-claude/**. `vista-previa.yml` toma la base del nombre del repositorio; antes estaba fija en `/cronicas-nube/` y en la copia nueva la web se habría cargado en blanco. El README enlaza ya a esta dirección e indica que este es el repositorio vigente; `NUBE.md` lo señala al principio. Se comprobó en navegador la dirección publicada: portada, pantalla Jugar, entrada a la batalla y mano inicial. Las salas multijugador usan el mismo proyecto de Supabase que la versión anterior.

Texto original del 8 de diciembre: por petición del propietario, esta copia local trabaja ahora contra un repositorio nuevo y **privado**: `https://github.com/sefiro888/cronica-de-claude`. El remoto `origin` apunta a él y `main` sigue a `origin/main`. El remoto anterior se conserva renombrado como `cronicas-nube` (`sefiro888/cronicas-nube`) y **no debe recibir pushes** de este trabajo salvo que el propietario lo pida. Se subió `main` en `d8f56d1` sin cambios de código. Los archivos sin seguimiento (`assets-source/grab3d/`, `assets-source/tevy/`, obstáculos GLB y scripts de Blender) siguen locales. (Superado el 9 de diciembre: el repositorio pasó a público y Pages está activo). Claude añadió [100 ideas nuevas](../100-IDEAS-CLAUDE-2026-12-08.md) que no repiten las listas anteriores; son propuestas sin aprobar.

## Diagnóstico adicional del primer golpe (8 de diciembre de 2026)

Actualización de verificación: la prueba de Caldera a 1920 × 1080 también conserva **65 → 65 programas**, sin variante nueva al terminar el ataque; observó p95 de 60 ms y máximo de 210 ms. Pasaron 1050 pruebas unitarias, compilación y lint. La suite completa de navegador terminó con 206 pruebas aprobadas y 184 omitidas por sus condiciones, sin fallos (`%TEMP%/cronicas-primer-golpe-e2e.log`). Entrega preparada para publicar en `main` por petición del propietario.

La captura de los programas asociados a cada material identificó después el programa `basic` restante en una mancha de `BattleScars` (plano a altura 0,175, textura de sombra y mezcla normal), no en los tajos. Se añadió esa variante a la preparación ociosa de efectos. La primera prueba de Caldera a 1366 × 768 pasó de 64 → 65 a **65 → 65 programas y ninguna variante nueva al terminar el ataque**. El p95 de combate siguió en unos 50 ms y el máximo en 210 ms: eliminar esa compilación pendiente **no demuestra una mejora perceptible de fluidez**. La verificación de ambas resoluciones y las comprobaciones generales se completaron según la actualización anterior. El diagnóstico opcional `DIAG_PROGRAMS` relaciona ahora los programas con los materiales que los conservan, evitando confundir compilaciones anidadas.

En Caldera, con 32 unidades a 1366 × 768, se reprodujo la creación de un programa `basic` durante el ataque (64 antes, 65 después). La muestra base observó 435 dibujos por fotograma, p95 de 30 ms en reposo y 50 ms en combate, con máximo de 210 ms. Preparar además un material básico transparente aditivo mediante `compileAsync`, tanto con doble cara como con variantes frontal y posterior, no evitó ese programa nuevo: ambas pruebas conservaron 64 → 65 y máximos de unos 230 ms. Esas alternativas se retiraron; no se atribuye ninguna mejora de rendimiento a esta investigación. Los registros están en `%TEMP%/cronicas-primer-golpe-{base,preparado,caras}.log`. La identificación posterior de la mancha y su preparación se describen arriba; quedan por reducir los picos de tiempo y el coste permanente de la escena.

## Lectura de cartas en batallas pobladas (8 de diciembre de 2026)

En el acabado actual del tablero, una regla de estilo volvía a mostrar los nombres de las cartas aun cuando el tablero activaba el modo compacto. Las placas tapaban buena parte de las ilustraciones y las cifras de ataque y vida se solapaban entre unidades vecinas. El modo compacto despeja ahora el nombre, conserva las dos cifras diferenciadas por color y muestra de nuevo el nombre, los iconos y la vida máxima al señalar o seleccionar la carta. Una prueba con ocho unidades adyacentes y texto ampliado a 1920 × 1080 y 1366 × 768 verifica que los indicadores ya no se pisan. Queda por valorar la legibilidad y el aspecto en una partida humana con distintas facciones y estados.

La comprobación completa posterior al ajuste de escritorio terminó con **206 pruebas de navegador aprobadas y 184 omitidas por sus condiciones de ejecución**, sin fallos. Las dos pruebas dirigidas de etiquetas densas también pasaron. Pasaron 1050 pruebas unitarias, compilación y lint. El cambio de `2e84919` se publicó en `main` con la entrega `ab3d138`; GitHub Pages terminó correctamente.

## Entrada al escenario y primer golpe (4 de diciembre de 2026)

En la pantalla Jugar, al escoger un escenario se anticipa su módulo, la pantalla de batalla y las texturas del panorama y el suelo en la misma caché que usa el tablero 3D. La carga del Puerto de Corsarios antes de pulsar «Entrar al tablero» se comprobó en navegador a 1920 × 1080 y 1366 × 768. Esto evita repetir la descarga y decodificación de esas dos texturas al entrar; aún no hay una medición fiable del tiempo total de entrada para todos los escenarios.

Después de aparecer el campo, se preparan en tiempo ocioso las variantes instanciadas de las esquirlas de impacto. Mientras se reproduce una acción, el agua reflectante conserva su última imagen en vez de volver a dibujar el escenario entero para cada reflejo. En la escena Sanctuary a 1366 × 768, una prueba dirigida pasó de crear dos programas gráficos durante el primer ataque a no crear ninguno. En Caldera todavía se creó una variante `MeshBasicMaterial`. A 1920 × 1080 con 32 unidades, la prueba de Caldera midió unos 435 dibujos por fotograma y un percentil 95 de 70 ms en reposo y 130 ms durante el ataque, con un pico de 370 ms. Estas cifras varían entre ejecuciones y **no demuestran que hayan desaparecido los tirones del primer golpe**. La siguiente pasada debe reducir los dibujos permanentes del tablero, identificar la variante restante y comparar tiempos de entrada y ataques repetidos en una máquina sin cargas simultáneas.

## Fluidez de combate: medición de efectos (1 de diciembre de 2026)

En la mesa de 32 unidades a 1366 × 768 se midieron 476 dibujos por fotograma y unos 30 ms en el percentil 95 sin acciones. En dos ejecuciones, durante un ataque el percentil 95 osciló entre 60 y 70 ms, con picos entre 280 y 370 ms; a 1920 × 1080 fue de unos 50 ms, con un pico de 240 ms. El perfil del navegador señala preparación de programas gráficos durante el combate. En esta posición concreta la decisión de IA siguió por debajo de 1 ms. Desactivar las sombras o el suavizado de calidad media no mejoró de forma apreciable los fotogramas estables, por lo que ambos se conservan.

Las esquirlas de los golpes ahora reutilizan geometrías y materiales entre impactos, en lugar de crearlos y destruirlos en cada golpe. Es una reducción de trabajo y asignaciones; **la prueba no demostró todavía una mejora perceptible de fotogramas ni eliminó los picos del primer ataque**. La prueba dirigida admite `DIAG_COMBAT_CPU=1` para capturar el perfil de ese tramo. La prioridad siguiente es identificar qué efectos concretos fuerzan la preparación gráfica y medir una solución que mantenga su aspecto, además de reducir los dibujos permanentes de las escenas.

## Fluidez de batalla: primera pasada técnica (1 de diciembre de 2026)

Se comparó el render de este juego con el prototipo local de Crónicas Argon sin trasladar sus modos de juego. En una mesa de 32 unidades a 1920 × 1080 se observaron unos **509 dibujos por fotograma** y picos de varios cientos de milisegundos durante combate. La prueba de decisión de IA, tanto normal como difícil, tardó menos de 1 ms en esa posición concreta: trasladarla a un trabajador no resolvería ese cuello medido. Las cifras de fotogramas varían mucho entre ejecuciones, por lo que **todavía no está demostrada una mejora global de FPS**.

Las caras 3D de cartas idénticas ahora comparten la textura aunque cambie la Vida de un ejemplar; las cifras actuales continúan en el marcador de la pieza. La prueba de 32 copias confirma que un cambio de Vida deja **una** textura de cara en caché, donde antes creaba otra. El ribete fino de cada carta deja de proyectar una segunda sombra sobre la silueta que ya proyecta su cuerpo: en la misma mesa de 32 unidades, los dibujos bajan de **509 a 477 por fotograma** tanto a 1920 × 1080 como a 1366 × 768. Los picos de tiempo de combate siguen siendo altos y no se puede atribuir a este cambio una mejora visible y constante de FPS. En Jugar se adelanta la descarga del escenario elegido, el comandante, la fuente y cinco cartas distintas del mazo. En Ajustes se puede activar **Mostrar rendimiento** para ver FPS, dibujos, texturas, pausas y resolución 3D durante una partida; la reducción automática de resolución puede recuperarse cuando la carga baja.

**Siguiente prioridad:** reducir los dibujos de la escena, especialmente decoración y obstáculos repetidos, y medir con el mismo equipo y una partida comparable antes de afirmar una ganancia de fluidez. Comprobar también las pausas de los efectos de combate en partidas largas; la sonda de IA no representa todas las posiciones posibles.

## Seis mazos completos para probar (1 de diciembre de 2026)

Orcos, Corsarios, Hongos, Enanos, Centauros y Minotauros tienen ahora **30 cartas de juego distintas y una fuente** por facción. Se añadieron 110 cartas al catálogo, para un total de 748. Los mazos iniciales conservan 20 fuentes y ahora llevan una copia de cada carta de juego. Las ilustraciones conceptuales anteriores se conservan; las elegidas se muestran como arte de carta y en la vista completa. Las pruebas del catálogo comprueban identificadores, recursos y validez de los mazos.

Es una **pasada jugable para recoger comentarios del propietario**, no una aprobación definitiva de reglas o equilibrio. Los dosieres originales siguen en `tools/datos/` y `docs/DISENO-CARTAS-*.md`. Algunas habilidades allí descritas requieren decisiones o interacciones que el motor aún no implementa; para poder jugar ya se les asignó un efecto existente y se escribió el texto visible de la carta conforme a ese efecto. El mapeo reproducible está en `tools/integrate-faction-complements.py` y el resultado en `src/game/factionComplements.json`. **Siguiente paso:** probar las seis facciones en partidas completas, identificar cartas que se sienten iguales o desajustadas y sustituir las adaptaciones por las reglas distintivas del dosier mediante nuevas mecánicas y pruebas dirigidas.

## Obstáculos y suelo de Colosos (30 de noviembre de 2026)

Las ruinas rompibles tienen ahora mayor altura, una base y fragmentos irregulares para que su silueta se lea antes del ataque. Cada estilo conserva su material y color. En el Valle del Ámbar, la barrera es un resto fósil con ámbar en lugar del tronco genérico de bosque. Los cuatro campos de rutas nuevos colocan un par simétrico de obstáculos rompibles y otro de coberturas en zonas que no cortan el paso. La animación de derrumbe y la regla de gastar el ataque para abrir camino siguen siendo las mismas.

Colosos usa `suelo-colosos-v2.webp`: caliza y tierra cálida con pequeñas improntas fósiles. La textura anterior `suelo-colosos-v1.webp` se conserva. Se comprobó la conexión de las rutas, una partida visual de Colosos en 1920 × 1080 y 1366 × 768 y el derrumbe con paso posterior en ambas resoluciones. La valoración estética final corresponde al propietario.

## Cuatro rutas 3D nuevas (30 de noviembre de 2026)

Centauros, Minotauros y Orcos ya tienen escenario automático propio: **Sendas de la Gran Llanura**, **Laberinto de los Reyes** y **Bastión del Colmillo**. Colosos conserva **Valle del Ámbar**, ahora con una planta jugable propia. Los cuatro usan una cuadrícula 8 × 8 con seis salidas por bando, huecos reales y caminos conectados y simétricos. La estepa favorece rodeos, el laberinto escalona los corredores, el bastión abre brechas y el valle divide el avance alrededor de un sumidero fósil. La cámara conserva giro y zoom 3D. Cada escena tiene luz, panorama, suelo y detalles de borde acordes con su facción; se han conservado las ilustraciones conceptuales anteriores.

La forma de cada campo viaja en `boardLayout`, con terreno bloqueado para unidades terrestres y visible tanto para el motor como para la IA, guardados y partidas compartidas. Pasaron la prueba de conectividad, simetría y despliegue, 1040 pruebas unitarias, compilación, lint y diez comprobaciones de navegador que incluyen entrada a batalla y giro a **1920 × 1080** y **1366 × 768**. La valoración del propietario en partidas largas, y los ajustes finos de composición y ritmo de cada mapa, siguen pendientes.

## Cruces del Micelio jugable (30 de noviembre de 2026)

Hongos ya tiene un escenario 3D propio en local, seleccionable automáticamente con su mazo o manualmente: **Cruces del Micelio**. Conserva `OrbitControls` y el tamaño 8 × 8. Dos grietas longitudinales abren tres corredores de dos casillas; los cruces escalonados de las filas centrales permiten cambiar de ruta. El soporte visible repite las casillas válidas: los huecos son reales al girar la cámara, no están dibujados sobre una imagen. Las unidades terrestres no pisan el vacío; las voladoras y los ataques a distancia conservan las reglas de cruce de Corsarios y Enanos. Su panorama de caverna reutiliza arte conceptual propio de Hongos y el nuevo suelo de piedra con micelio se guardó como WebP.

El escenario viaja en `boardLayout`, por lo que las reglas, la IA, los guardados y el multijugador reciben el mismo mapa. Pasaron las pruebas dirigidas de terreno, la entrada a batalla y el giro de cámara en 1920 × 1080 y 1366 × 768; `npm run test`, `npm run build` y `npm run lint` también pasaron. Falta una partida humana para valorar el ritmo de los cambios de carril. Publicado en `main`.

## Puerta Profunda de los Enanos (30 de noviembre de 2026)

Se añadió un escenario 3D jugable propio de Enanos, seleccionable de forma automática con su mazo o manualmente: Puerta Profunda. Mantiene los controles `OrbitControls` del tablero principal, con giro horizontal libre y zoom; no usa la prueba ilustrada de Goblins. Tiene suelo de basalto y bronce, panorama original de fortaleza subterránea y luz de forja. La planta simétrica ofrece seis casillas iniciales por bando, dos rampas anchas que unen terrazas elevadas con la zona central y una grieta escalonada que divide las rutas. Las losas, cartas y Nexos se elevan juntos, y el arrastre de cartas consulta los tres niveles del suelo.

El hueco utiliza las reglas de casilla vacía que ya se usan en Corsarios: las unidades terrestres no pueden ocuparlo, las voladoras lo cruzan y los ataques a distancia pueden pasar sobre él. La forma del campo viaja en el estado de partida, por lo que IA, guardados y multijugador usan el mismo mapa. Las pruebas dirigidas del motor, compilación, lint y entrada a batalla con giro a 1920 × 1080 y 1366 × 768 pasaron. Queda revisar con partidas largas la legibilidad de efectos sobre los niveles elevados y valorar el acabado visual. Ya está publicado en `main`.

## Dirección de escenarios: rutas 3D con giro de cámara (29 de noviembre de 2026)

El propietario ha fijado el giro de cámara como requisito esencial. Se abandona por ahora la vía de jugar sobre una imagen plana. Los escenarios nuevos deben construirse en 3D con rutas diferenciadas, varios huecos para cartas en paralelo y una cámara que permita rodear el tablero. El Puerto de Corsarios, con un canal de agua y un paso lateral, es el primer prototipo de esta dirección. El Desguace Goblin vuelve a su escena 3D; al cargar una partida guardada en la prueba ilustrada se normaliza su campo a la mesa estándar sin perder las cartas desplegadas.

La prueba ilustrada y su imagen se conservan en el proyecto para una posible revisión futura, pero ya no se abren automáticamente ni se presentan como el escenario Goblin activo. Los archivos `IllustratedGoblinBoard.*`, `illustratedGoblinGeometry.*` y `public/assets/scenarios/desguace-goblin-ilustrado-v1.png` permanecen archivados en el árbol de trabajo local.

## Prototipo ilustrado de Goblins, pausado (29 de noviembre de 2026)

El propietario aclaró que quiere **jugar sobre la ilustración exacta**, no reconstruir una escena 3D que se le parezca. Se añadió como prueba local el Desguace Goblin ilustrado: `public/assets/scenarios/desguace-goblin-ilustrado-v1.png` es la imagen original suministrada; la capa de juego es un SVG en perspectiva con casillas sobre la plataforma, la escalera, el puente y la plataforma del engranaje. La plataforma admite seis cartas en paralelo. Las celdas del puente tocan entre sí y sus extremos comparten exactamente el borde de la plataforma, sin el hueco del boceto anotado.

La prueba guarda `boardLayout: goblin-illustrated`; el motor bloquea el abismo, permite pasar por las dos conexiones de escalera y evita golpes cuerpo a cuerpo a través del hueco. La IA utiliza las mismas opciones legales. Los controles de seleccionar, desplegar, mover, atacar e inspeccionar cartas y Nexos se conectaron al motor. **Este modo queda pausado y fuera de la selección de juego** porque no cumple el giro de cámara requerido.

Se probaron las rutas por el motor y el encaje exacto de los bordes entre casillas. Las capturas anteriores están en `e2e/__shots__/desguace-goblin-ilustrado-*.png` (ignoradas por Git). El trabajo sigue local; no se ha subido este cambio ni el prototipo corsario anterior.

## Puerto de Corsarios jugable (29 de noviembre de 2026)

La referencia visual aprobada por el propietario está en `docs/reference/puerto-corsarios-concepto.webp`. El estado actual es un **prototipo jugable local**, todavía no una reproducción visual exacta. La dirección vigente da prioridad a la construcción 3D, las rutas alternativas y el giro de cámara. Antes de este trabajo se subió a `main` el último commit verificado (`8e961ae`); los cambios del puerto que se describen aquí siguen locales hasta su revisión.

El escenario automático de Corsarios es «Puerto de la Niebla» y también se puede escoger manualmente. El motor guarda la forma del campo en la partida, de modo que IA, guardados e invitado multijugador comparten las rutas: plataformas de salida de seis casillas, cubierta central de cinco y un paso derecho de dos, separados por agua no transitable. Las unidades terrestres no pueden pasar ni desplegarse sobre el agua; las voladoras pueden cruzarla sin aterrizar y los ataques a distancia pueden disparar por encima. El dibujo del suelo, el panorama, la vela y el mascarón son arte original guardado en `public/assets`; la versión anterior del panorama se conserva.

La escena tiene agua animada, casco bajo la cubierta, barandillas, faroles, cañones, vela y mascarón. Se comprobó en navegador a 1920 × 1080 y 1366 × 768 que llega a batalla sin errores, y en pruebas del motor que las rutas y los disparos sobre el canal funcionan. **Queda una pasada visual profunda** para reproducir la referencia: plataformas claramente elevadas, casco curvo más presente, escaleras y puente lateral con volumen, roca y puerto próximos, cañones y barandillas con acabado de la ilustración. La captura actual aún se ve más plana que el concepto. No presentar el prototipo como idéntico a la foto.

Para probarlo: en **Jugar**, elegir **Corsarios de la Niebla**, dejar **Escenario: Automático** y entrar en batalla. En el **Atlas**, se puede inspeccionar «Puerto de la Niebla» sin empezar una partida. El campo tiene el mismo tamaño base 8 × 8, pero las casillas de agua no se juegan.

## Mazo físico y MVP (29 de noviembre de 2026)

El mazo propio se coloca junto al borde del tablero sobre una peana que toma la textura del escenario. Sus cantos muestran varias cartas y el reverso usa la ilustración de la fuente de Esencia de la facción, más su sello. Se comprobó que las 26 facciones tienen esa ilustración y que existe el archivo correspondiente. El robo sigue llevando la carta hasta su hueco de la mano. Las pruebas visuales de Furia y Jade se hicieron a 1920 × 1080 y 1366 × 768; falta la valoración del propietario sobre tamaño, posición y acabado en más escenarios.

El motor registra aportaciones acumuladas por ejemplar de carta en el estado de partida: daño efectivo, bajas, Vida ganada y apoyo medible a aliados. Así el dato viaja con el estado multijugador y no depende de la interfaz de cada cliente. El resumen final enseña el MVP de la partida y conserva la vitrina separada de «Mejor jugada». El cálculo atribuye las acciones directas cuya carta de origen se conoce; algunos efectos automáticos al final del turno no tienen todavía un identificador de origen preciso y quedan fuera del MVP hasta completar esa atribución.

## Mazo visible en batalla (29 de noviembre de 2026)

El mazo propio aparece boca abajo junto al tablero, con el emblema de la facción y la cantidad de cartas restante. Al robar, una carta sale del mazo, gira para enseñar su ilustración y viaja hasta su hueco real en la mano; mientras vuela, el ejemplar de la mano se oculta para evitar duplicados. También funciona para el invitado, cuyo bando local es `ai` en el motor. Con movimiento reducido se omite el vuelo y la carta aparece directamente. Las pruebas de escritorio a 1920 × 1080 y 1366 × 768 y una prueba de robo real pasaron. Falta valoración visual del propietario en partidas largas.

## Resumen final · atribución del contraataque (29 de noviembre de 2026)

La vitrina «Mejor jugada» atribuye ahora un contraataque a la carta defensora y al bando que lo ejecutó, y muestra la Vida realmente perdida en lugar del exceso de daño. Esta fue una corrección previa a la primera versión del MVP acumulado, descrita arriba.

## IA · uso del poder único (29 de noviembre de 2026)

La IA conserva los poderes de daño único si el único objetivo es una presa barata: exige una amenaza de valor suficiente para el barrido de un solo blanco o el golpe dirigido. En turnos avanzados comprueba que el poder produzca un cambio real en la partida antes de gastarlo. Los casos dirigidos de Kaela, Nyxaris y Torvald pasan; esta mejora no equivale todavía a una planificación de varios turnos ni a un balance definitivo.

## Colosos · integrado en `main` el 29 de noviembre de 2026

`main` incorpora Colosos como facción jugable: Turia, Esencia de Ámbar, 45 entradas de catálogo (fuente, 42 cartas de juego y dos fichas de Cría) y un mazo inicial de 50 cartas, con 20 fuentes y 30 cartas de juego. El T. rex y el megalodón están en el mazo; las criaturas extra quedan en el catálogo para construir variantes. Las ilustraciones conceptuales originales se conservan.

El motor resuelve Rebaño, Manada, Depredar, Hambre, Nidos y Extinción y los efectos particulares de las cartas; la IA puede tomar turnos y cerrar una partida completa. Cada Nido indica los turnos que faltan para su Cría. La selección muestra tres cartas de Colosos y la portada permite elegir las 26 facciones. El Valle del Ámbar tiene panorama, suelo y luz propios, aunque comparte la geometría de vestigios de Bestiario. El marco usa una ventana amplia de arte. `npm run test`, `npm run lint`, `npm run build`, las pruebas del atlas y de la portada y la prueba visual de Colosos a 1920 × 1080 y 1366 × 768 pasaron. Falta la valoración de equilibrio del propietario en partidas humanas y una prueba multijugador de Colosos; no se afirma que su balance esté cerrado.

Para reproducir: en **Jugar**, selecciona **La Era de los Colosos** y deja **Escenario: Automático**. Si quieres inspeccionar T. rex o megalodón sin esperar a robarlos, están en **Mazos** y **Álbum**. La suite dirigida es `npx vitest run src/game/colososPlayable.test.ts`; la visual es `RUN_FACTION_SHOTS=1 npx playwright test e2e/faction-art-shots.spec.ts --grep colosos` (en PowerShell, define `$env:RUN_FACTION_SHOTS='1'`).

## Dirección de plataforma — 14 de noviembre de 2026

El propietario ha decidido desarrollar el juego exclusivamente para PC. No
dedicar nuevos trabajos ni recursos a la versión móvil; verificar la experiencia
de escritorio, en particular a 1920 × 1080 y 1366 × 768. La versión instalable
queda para más adelante. No eliminar código existente solo por ser móvil.

## Fluidez en curso — 14 de noviembre de 2026

La rama local `codex/fluidez-batalla` evita escrituras redundantes del
guardado, adapta la resolución 3D cuando cae el rendimiento y espacia los
reflejos con carga alta. La prueba dirigida `RUN_FLUIDITY=1` cubre tablero
con 32 unidades, ataque, hechizo y un cálculo de IA a las dos resoluciones.
La medición de IA cubre posiciones concretas y no demuestra el comportamiento
de todas las facciones ni de todos los equipos.

Los efectos de combate usan halos aditivos en lugar de luces puntuales que
aparecen y desaparecen. Así evitan recompilar los materiales del tablero;
la iluminación de los objetos cercanos cambia y requiere revisión visual.
En la prueba dirigida a 1920, el máximo observado del primer ataque pasó de
8,3 s a 568 ms y los programas gráficos permanecieron en 70. A 1366 pasó de
618 a 200 ms. Son muestras de un equipo, no una garantía de FPS; con 32 cartas
el tablero sigue siendo exigente. Una luz permanente y una precarga se
descartaron por rendimiento insuficiente. La medición de IA de cinco facciones
con 32 piezas observó un máximo de 35 ms por decisión en este equipo, sin
cubrir todos los estados ni máquinas.

La revisión de cuatro familias de ataque y hechizo pasó en las dos
resoluciones. Una reducción adicional del lienzo a 60 % apenas mejoró el
resultado a 1920, por lo que se conservó el límite de 75 % para no perder
nitidez. Pendiente valoración del propietario en una partida real y seguir
optimizando la mesa llena, que todavía puede experimentar tirones.

El marco delantero y el trasero de cada ficha se unieron en una geometría
compartida manteniendo las dos caras y sus gemas. En la misma mesa de prueba,
las llamadas de dibujo observadas bajaron de 605 a 541 en ambas resoluciones;
el número de triángulos se mantuvo. Las mediciones de fotogramas oscilaron,
por lo que no se atribuye una mejora de FPS concreta a este cambio.

El 19 de noviembre se combinaron también las dos caras del arte en geometrías
compartidas, manteniendo las UV y orientaciones originales y el material de
cada ficha. La misma prueba con 32 unidades pasó de 541 a 509 llamadas de
dibujo y de unas 285 a 222 geometrías a 1920, sin modificar los triángulos.
Las caras y acabados pasaron las pruebas visuales de PC; la prueba dirigida
de combate y hechizo pasó a 1920 y 1366. Los FPS varían entre mediciones.
La suite general dio 122 correctas y dos fallos de Fimbul porque la prueba
contaba dos mallas por carta; se corrigió para verificar ambas caras de la
geometría combinada y ambos casos pasaron al repetirlos. Compilación, lint
y 814 pruebas unitarias correctas.

El 22 de noviembre se compartieron las geometrías del soporte y la sombra de
las fichas, y se reutiliza el vector de orientación. En la mesa de prueba con
32 unidades se midieron 160 geometrías frente a unas 222; las llamadas de
dibujo permanecieron en 509. Al quitar una ficha se comprobó que las demás
conservan la geometría, a ambas resoluciones. Las pruebas cargadas de Fimbul
y Caldera pasaron en ambos tamaños.

Las copias de la misma carta con igual Ataque y Vida comparten la textura;
si sus cifras cambian, reciben imágenes diferentes. En una prueba artificial
de 32 copias iguales las texturas de la escena bajaron de 87 a 56; esto no
representa el ahorro esperable en cualquier mazo. Las pruebas unitarias y la
prueba real con cambio de Vida y retirada de ficha pasaron; no se infiere un
aumento fijo de FPS. Revisar la batería completa y el multijugador antes de
publicar.

El 22 de noviembre la prueba de multijugador real falló al conectar con el
canal de Supabase (`channel error: transport failure`) en las dos resoluciones;
el invitado quedó esperando la selección de escenario. No se ha determinado
si el proyecto está pausado o si es un fallo de red. La partida online larga
quedó sin verificar en esta ejecución. La prueba contra IA funciona en local.

Medición adicional de sombras a 1920 con 32 unidades: 88 fotogramas en cinco
segundos con sombras y 93 sin ellas después de estabilizar la escena. El
cambio inicial de configuración produjo una pausa de unos 10 segundos por la
compilación de materiales. No se cambian sombras durante una batalla por esa
mejora pequeña y ese coste. La medición es específica de este equipo.
Al actualizar sombras cada tres fotogramas se midieron 76 frente a 84
fotogramas en cinco segundos a 1920 y 59 frente a 71 a 1366. La variación de
una ejecución a otra es considerable y podría haber saltos en las sombras;
la alternativa queda como diagnóstico, no como cambio aplicado al juego.

Las pruebas online dirigidas de escenas pasaron en ambas resoluciones. La
partida online larga terminó con ganador, reconexión y revancha, comprobando
la sincronización en cada acción. La prueba también consulta la repetición:
con animación rápida la cola puede terminar antes de que la lea el invitado.
La suite de navegador para PC terminó con 124 pruebas correctas y 133
omitidas por configuración. No se ha publicado.

## Multijugador integrado en main — 7 de noviembre de 2026

Validación adicional de partida completa del 7 de noviembre. La prueba
`e2e/multiplayer-match-live.spec.ts`, con `RUN_LIVE_PVP=1`, juega Furia contra
Goblins por la sala real con dos clientes automatizados. Compara el estado
de ambos tras cada acción. Terminó en el turno 33 con victoria de Furia,
tras más de 175 acciones, reconexión del invitado en el turno 10 y revancha
bilateral aceptada. Pantallas finales revisadas en 1920 × 1080 y 1366 × 768.
Capturas en `tools/captures/pvp-partida-completa/`.

Esta prueba larga usa calidad baja, movimiento reducido y omite las colas
intermedias para acelerar la comprobación de sincronización. Las escenas
visuales se verificaron por separado en `multiplayer-live.spec.ts`. Son
pruebas automatizadas, con posiciones dirigidas y una partida completa,
pendientes de la valoración visual y de experiencia del propietario.

Trabajo realizado en `codex/multijugador-completo-local`, desde `cf2bc80`.
El 7 de noviembre el propietario autoriza integrarlo en `main` y publicarlo
para jugar online con un amigo. Esta entrega incorpora `3e3983d` y `2cf9ca2`.

El anfitrión drenaba los eventos del motor antes de enviar el estado al
invitado. Ahora envía los eventos nuevos junto al estado, con deduplicación
por identificador y reinicio del registro al cambiar de partida. El invitado
conserva la última jugada, los resultados visuales de hechizos, el registro
y la mejor jugada. La resincronización recupera esa presentación sin volver
a ejecutar las animaciones. `replaceMatch` también guarda la repetición.

La preparación muestra retratos, emblemas y descripciones de las facciones,
pasiva y poder de comandante. El anfitrión escoge entre los 19 panoramas.
El invitado recibe la elección en la sala y en el estado de batalla, también
al recargar. Los mazos se fijan al entrar en la sala.

Verificación local

- 812 pruebas unitarias correctas y 7 omitidas. Compilación y lint correctos.
- Suite general de navegador con 161 correctas y 144 omitidas. Una prueba
  del historial agotó su espera de cinco segundos para el mulligan. Pasó al
  repetirla aislada, sin modificar su código.
- Dos pruebas adicionales con Supabase real a 1920 × 1080 y 1366 × 768.
  Crean y unen sala, comprueban escenario, ataque y muerte en la cola del
  invitado, repetición, recarga y lanzamiento de hechizo y poder del invitado.
  Casos dirigidos con posiciones preparadas, pendientes de revisión humana
  en una partida completa. Capturas en `tools/captures/pvp-verified/`.
- Tres regresiones unitarias cubren transporte de eventos drenados,
  duplicados y recuperación del registro y repetición tras reconectar.

Para repetir las pruebas online, usar `RUN_LIVE_PVP=1` y ejecutar
`npm run test:e2e -- e2e/multiplayer-live.spec.ts`. Requieren Internet y el
Supabase de este repositorio. La preparación de sus posiciones espera
que los dos tableros estén montados antes de actuar.

Vista local de revisión en `http://127.0.0.1:4200/multiplayer` mientras esté
activo Vite. Para dos jugadores en este equipo, usar dos perfiles o ventanas
con almacenamiento independiente.

## Traspaso vigente — 6 de noviembre de 2026

- **Base de trabajo.** `main` en `sefiro888/cronicas-nube`. Parte de `main`
  para cambios nuevos y consolida cada entrega aprobada. `gh-pages` sirve la
  web compilada. Limita los cambios a este repositorio. `magicfable` es aparte.
- **Publicado en `ef3f235`.** Supabase independiente, obstáculos destructibles,
  hechizos emblemáticos, formas del Nexo por facción y ajustes del ritmo
  Cinemático. La revisión de batalla quedó fusionada en el PR #6.
- **Verificado.** 809 pruebas unitarias, compilación, lint y comprobaciones de
  GitHub. La web publicada usa el nuevo Supabase. Dos clientes crearon y se
  unieron a una sala y cargaron la misma batalla.
- **Pendiente de probar.** Un duelo online completo desde dos dispositivos,
  incluida la revancha y una reconexión durante una jugada. También quedan
  pendientes las pruebas humanas de equilibrio.
- **Actualizado el 29 de noviembre.** El MVP y el mazo visible ya tienen una
  primera implementación, descrita al principio de este documento. La IA
  tiene ajustes dirigidos para varios poderes únicos, aunque la comparación
  de secuencias y el equilibrio humano siguen pendientes.

Los apartados siguientes conservan el historial. Sus estados y cifras
corresponden a la fecha de cada entrega.

## Revisión conjunta de batalla

Rama de revisión: `codex/revision-conjunta-batalla`, creada desde `main`.
Reúne hechizos emblemáticos y formas del Nexo, ruinas destructibles y ajuste
del ritmo Cinemático. Una unidad terrestre puede gastar su ataque en
derribar una ruina ortogonal adyacente y cruzar después si conserva su
movimiento. Las coberturas siguen funcionando como protección a distancia.
Las señales ámbar identifican la ruina alcanzable y el derrumbe se sincroniza
con el contacto de la ficha. La crónica registra que queda libre el paso.

La [auditoría de ritmo, IA y equilibrio](../AUDITORIA-RITMO-IA.md) incluye
las mediciones, la comparación antes/después y un protocolo para las
partidas humanas que quedan pendientes.

## Supabase independiente — 6 de noviembre de 2026

Rama `codex/supabase-independiente`, creada desde `main` (`f70e624`).
El cliente apunta al proyecto `cawihzwnibqxrplkhpbm`, creado por el propietario
para esta copia. Se conserva la posibilidad de sobrescribir la configuración
con variables de entorno. No se usa ni guarda la contraseña de base de datos.

Verificación: dos clientes reales suscritos a Supabase, presencia y mensajes
en ambos sentidos; dos contextos de navegador a 1920 × 1080 y 1366 × 768
crean y unen sala y cargan estados coincidentes de batalla. No constituye
una prueba de partida completa ni de reconexión durante todos los efectos.
805 pruebas unitarias correctas (6 omitidas), compilación y lint correctos;
las tres pruebas de `decks-inspect.spec.ts` pasan, incluida la pantalla online.
Capturas locales en `tools/captures/supabase-lobby-0.png` y `-1.png`.

Integrado en `main` junto con la revisión de batalla.

## Cola de la siguiente etapa

El propietario pidió incorporar los indicadores de facción al trabajo futuro y renovar la lista tras las 32 mejoras integradas. La [nueva cola de 100 mejoras](../COLA-100-MEJORAS-SIGUIENTE-ETAPA.md) detalla las 19 facciones, el ritmo de batalla y los prototipos de mapas, IA y modos. La numeración de esa cola es independiente de la original.

## Encargo de las 32 mejoras seleccionadas — 5 de noviembre de 2026

El propietario aprobó los cuatro marcos v2 y encargó los puntos
1, 3, 4, 5, 11, 12, 13, 14, 17, 18, 21, 22, 23, 26, 28, 29, 30, 31, 33,
38, 39, 43, 52, 61, 63, 67, 71, 72, 73, 74, 76 y 101 en una sola sesión de
trabajo. Registro, pruebas y punto de retoma:
`docs/TRABAJO-32-MEJORAS-2026-11-05.md`.

Los marcos v2 están activos en HTML y ficha 3D. Los indicadores se anclan al
pie de la pieza; las pruebas pulsan la geometría renderizada, no la placa.
La crónica usa eventos resueltos y distingue protección y daño periódico.
El nuevo Atlas permite probar y aplicar luz por escenario sin mutar una
partida durante la vista previa. Se auditó la combinación real de 19 suelos,
19 escenarios y dos cámaras a 1920 × 1080 y 1366 × 768 (38 casos correctos).

Entradas locales: `/atlas`, `/adventures`, `/laboratory` y `/tower`. Aventuras
tiene 19 crónicas de tres capítulos, tres guardianes de dos fases y series al
mejor de tres. El laboratorio controla ambos bandos y no toca el guardado de
partida normal. La Torre clásica sigue disponible junto a Caminos del umbral
(9 pisos) y Expedición breve (5), con encuentros y reliquias funcionales.
No hay automatización de continuación creada. No publicar ni fusionar main
sin autorización del propietario.

## Indicadores de las fichas — petición añadida el 5 de noviembre de 2026

Añadido el punto 101 a `docs/COLA-100-MEJORAS-2026-11-05.md`, con prioridad P0.
El propietario señaló que el nombre, ataque y Vida superpuestos tapan la carta
(captura de Lobo Salvaje) y pidió un diseño mucho más definido y de fantasía.
Propuesta: carta despejada, placa de nombre compacta junto al pedestal y dos
medallones de estadísticas al pie, con detalles por facción y cifras legibles.
Datos esenciales siempre visibles; ampliar detalles mediante ratón, teclado o
toque. Revisar cámaras, fichas vecinas y móvil antes de dar por buena la solución.
Solo anotado en la cola, sin cambios de interfaz aplicados en este bloque.

## Nuevos diseños y cola de 100 propuestas — 5 de noviembre de 2026

Rama `codex/propuestas-marcos-v2`, creada desde main con avance rápido al
trabajo de `codex/revision-final`. Se terminaron cuatro propuestas nuevas para
Olimpo, Orden, Sombra y Vacío con coste arriba a la izquierda y ventana grande.
La superficie útil de ilustración medida es 30,9–31,3 % de la carta, comparable
al 30,2 % del chasis anterior de Goblins. Se conserva detalle en bordes estrechos.
Los cuatro WebP y la comparativa están en `docs/propuestas/marcos-v2/`.
Maestros originales en `tools/art-inbox/propuestas-marcos-v2/` (solo local).
Procedencia, prompts completos y mediciones en
`docs/PROPUESTAS-MARCOS-V2-2026-11-05.md`.

En esta fase eran propuestas para valorar. El propietario aprobó después las
cuatro en el encargo de 32 mejoras descrito arriba; esa decisión sustituye al
estado pendiente original.

Después de terminar los cuatro diseños se elaboró
`docs/COLA-100-MEJORAS-2026-11-05.md`: exactamente 100 propuestas, en diez áreas,
con prioridades y bloques compatibles para trabajo paralelo. El usuario pidió
esta batería para la cola futura; no significa que las cien estén implementadas
ni que todos los cambios de reglas estén aprobados. Prototipar modos nuevos de
forma separada y preservar la disponibilidad de todos los mazos.

## Ajuste solicitado de proporciones — 5 de noviembre de 2026

El propietario detectó en la apertura de sobres que los cuatro chasis nuevos
(Olimpo, Orden, Sombra y Vacío) reservan demasiado espacio a los ornamentos.
Quiere conservar su identidad y detalle con el protagonismo de ilustración de
los chasis anteriores. La comparación de su captura es Goblins frente a Orden:
la ventana de arte medida es 72 % × 42 % en Goblins y 64 % × 28,5 % en Orden.
Orden ofrece aproximadamente un 40 % menos de superficie de ilustración.
El tamaño exterior no explica el problema. Pendiente rediseñar las ventanas de
los cuatro maestros y medir de nuevo nombre, coste, banda, reglas y estadísticas
para HTML y tablero. No basta ampliar la ilustración sobre los adornos actuales.
Este ajuste no se incluye en el bloque de Álbum y sobres.

## Álbum y apertura de sobres — 5 de noviembre de 2026

Rama de bloque `codex/album-y-sobres`, desde main y con avance rápido al
trabajo acumulado en `codex/revision-final`. El Álbum incorpora cabecera
ilustrada, sobre ceremonial original, estantes, filtro de cartas propias y
páginas de 48 cartas. La apertura usa una cámara con la ilustración del Nexo,
sello que se rasga, giro de cartas, luz y sonido según rareza, brillo de doradas,
etiquetas de nuevas y resumen de resultados. Pulsar una carta revelada abre
el inspector existente con ilustración completa y reglas legibles.

Se mantienen las probabilidades y las recompensas del almacén de colección.
El sobre se descuenta y sus cinco cartas se guardan antes de la animación.
Cerrojos síncronos impiden consumo doble; los temporizadores se cancelan al
cerrar. Esc también funciona durante el rasgado, con el foco fuera del botón
desactivado. El fondo queda inerte y se restaura el foco al volver al Álbum.
Respeta movimiento reducido del sistema y del juego, y la mezcla de audio.

749 pruebas unitarias correctas y 5 omitidas. Compilación y lint correctos.
Cinco pruebas específicas de navegador correctas: 1920 × 1080, 1366 × 768,
390 × 844, teclado/cierre durante rasgado y paginación/filtro. Comprobación
adicional de la compilación con base `/cronicas-nube/`: apertura normal y
recursos sin errores. Capturas en `tools/captures/album/`.

## Traspaso histórico a Codex — 4 de noviembre de 2026

El propietario pasa el proyecto a Codex (también para generar imágenes).
Resumen de dónde está todo; el detalle de cada bloque va en las notas de
debajo, de la más reciente a la más antigua.

**Dónde está el trabajo**
- **Integrado en `main` de `sefiro888/cronicas-nube`** (PR #1 fusionado el
  4 de noviembre de 2026 a petición del propietario). Trabajar desde `main`
  en ramas nuevas con PR. Nada de esto está en `sefiro888/magicfable` (el
  juego oficial): **el propietario pidió no tocar `magicfable` de momento**.
- Vista previa pública: https://sefiro888.github.io/cronicas-nube/ — se
  publica sola con cada push a `main` o a una rama `claude/**`
  (`.github/workflows/vista-previa.yml`, rama `gh-pages`): enseña lo último
  que se haya subido de cualquiera de ellas.
- Si algún día se lleva a `magicfable`: rama con PR, comprobando antes si
  `magicfable` cambió desde la copia (`a8f9c72`). Solo cuando él lo pida.

**Qué se hizo (todo presentación; reglas y equilibrio intactos)**
Glosario con identidad e iconos, panel «Qué hace», escena del poder del
comandante, duelo por rareza, ataques por tipo de criatura, Nexo de cristal
con corona 3D, golpe final, combos, reacciones y muertes por criatura,
clima y luz de tensión, cartas vivas, cámara, música y sonidos por ataque,
cara a cara inicial, final épico, repetir jugada, previsión al apuntar,
flechas de amenaza, habilidades animadas, cadena, animación por hechizo,
firma y marco por facción, frases de comandantes, sobres y Álbum, títulos,
marcos y racha, epitafios, botón «Rematar», suelo de lava de la Caldera,
página de Mazos y menú nuevos. 747 pruebas unitarias.

**Decisiones del propietario que hay que respetar**
- Todo el texto en español, también los mensajes de trabajo.
- Sin figuras 3D en lugar de fichas (descartado).
- Quitado el mapa rojo de casillas en peligro: no lo quiere (el juego debe
  ser menos predecible). Sí quiere las flechas de amenaza.
- No hay contrahechizos en las reglas y no se inventan sin su permiso.
- Los sobres son solo de colección: no limitan mazos (cambiarlo es de reglas).
- Arte nuevo: el suyo hecho con Gemini vale (procedencia confirmada).

**Pendiente, por prioridad**
1. Rendimiento: control de intensidad de efectos en Ajustes y calidad
   automática si va lento. La e2e «las chapas de las unidades no se pisan en
   móvil» es intermitente en la Caldera (pasa en `main`): las fichas tardan
   en salir. Revisar con GPU.
2. Repaso en móvil de lo nuevo (sobres, álbum, cara a cara, bocadillos,
   sellos, Mazos).
3. Ritmo: una partida del propietario duró 111 min en 21 turnos; medir y
   ajustar el ritmo «Normal».
4. IA de Goblins y Tercios (ver `docs/EQUILIBRIO-2026-10-31.md`).
5. Suelos propios por facción como el de lava (ver abajo).

**Encargos de imagen (para Codex)**
- Suelos por facción: textura cenital de terreno, 2048 × 2048, sin marco,
  sin río/elemento dominante en el centro (o separado aparte, como el río
  de lava). Cómo se montó la lava: nota «Suelo de lava de la Caldera» y
  `NATURAL_TILE_MAPS` / `LavaTileMaterial` / `LavaRiver.tsx` en
  `src/battle/Board3D.tsx`. Mapas actuales en `public/assets/terrain/`.
- Antes de generar arte, leer `docs/GUIA-PROMPTS-ARTE.md` y
  `docs/INTERFAZ-MUNDOS-2026-11-01.md` (inventario: los WebP se versionan,
  los maestros PNG no están en Git).

**Pruebas en la nube**: sin GPU varias e2e fallan por tiempo igual que en
`main` (lista en notas de abajo). Para capturas fiables: congelar reloj y
animaciones (`e2e/battle-spectacle-shots.spec.ts`).

---

## Reserva de Esencia y espacios inferiores — 5 de noviembre de 2026

El propietario pidió más presencia y detalle para la reserva y aprovechar los
laterales de la mano. Rama del bloque `codex/reserva-fantasia`.

- Medallón labrado con emblema de facción, anillo de carga y cifras mayores.
  Marco original de metal y remaches generado con ImageGen integrado, WebP
  `public/assets/interface/reserva-esencia-v1.webp`. Maestro y prompt registrados
  en `docs/INTERFAZ-MUNDOS-2026-11-01.md`.
- Fondo inferior más cálido, grabado de facción y resumen vivo de cartas listas,
  piezas en mesa, mazo y descarte. El recuento LISTAS comparte la validación
  real del motor con las cartas de la mano.
- Las fuentes se reparten en una fila adaptable. Se comprobó la reserva completa
  con doce fuentes y diez cartas, además del ejemplo de Goblins con ocho cartas
  y dos fuentes agotadas. Capturas en `tools/captures/reserva-fantasia/`.
- 749 unitarias correctas y 5 omitidas, compilación y lint correctos. Pasada
  general de navegador 138 correctas y 85 sondas opcionales omitidas. Los seis
  casos de mano, reserva y móvil se repitieron tras el acabado final y pasan.
  Compilación con base `/cronicas-nube/` comprobada con el nuevo WebP cargado.

## Sesión nocturna — 5 de noviembre de 2026 (Codex)

Corte acordado a las 10:00, hora de Madrid. Solo `cronicas-nube`, en ramas
locales por bloque. Conservar el punto de retoma al cerrar cada bloque.

- **Coste y mano jugable, terminado en `codex/coste-y-mano`.** El motor
  comparte el coste por copia con mano, inspector y despliegue. La señal
  LISTA usa turno, pago, objetivo, despliegue y sacrificio. Las pruebas
  cubren Renacer + Mandato y hechizos con Esencia sin objetivo. Pasaron 749
  unitarias, compilación, lint y la prueba de mano en 1920, 1366 y 390 px.
- **Escenarios exclusivos, terminados en `316cfed`.** Cada facción tiene
  un mapa distinto. Se crearon siete panoramas originales con ImageGen y
  arquitectura 3D propia. Maestros en `tools/art-inbox/panoramas-facciones/`.
- **Suelos, terminados en `fb48d9d`.** El escenario determina el suelo
  también en selección manual. Se incorporaron los PNG aprobados de Samsara
  y Quinto Sol. Duna conserva su diseño. Pasó la revisión 38/38 de las 19
  facciones a 1920 × 1080 en Automático y a 1366 × 768 con mapa manual.
- **Nexo en duelo, implementado.** Relicario con pedestal, cristal facetado,
  brazos y medallones laterales, emblema de facción y Vida accesible. Prueba
  real de ataque y capturas a 1366 y 1920 px en `tools/captures/nexo-duelo*`.
- **Interfaz de batalla, terminada en `codex/interfaz-batalla`.** Los
  controles de cámara, ayuda y glosario están en el flujo de la cabecera y
  separados de la Vida rival. La mano tiene atriles laterales de reserva y
  contexto. La Esencia usa el emblema de cada facción dentro de cristales
  facetados, con estados de gasto. En móvil queda encima del botón de turno.
  Pasaron 13 e2e de interfaz y la comprobación adicional de reserva visible
  y controles sin solapamientos a 1920, 1366 y 390 px. Compilación y lint verdes.
- **Marco de Olimpo, terminado.** Original aprobado conservado en
  `tools/art-inbox/cartas-faccion/marco-olimpo-aprobado.png`, WebP propio y
  coordenadas medidas para los títulos, reglas y medallones. Pasaron las
  dos vistas de batalla y la prueba de encaje del texto de la galería.
- **Validación, 08:13 Madrid.** Unitarias 749 correctas y 5 omitidas,
  compilación y lint correctos. Primera pasada global 113 e2e correctas,
  85 omitidas y dos fallos de las propias pruebas. Corregidos el gesto móvil
  que chocaba con la introducción de batalla y la consulta de una ayuda
  oculta sin pasar el ratón. Ambas regresiones pasan al repetirlas. Ajustado
  también el tamaño del emblema de Esencia para dejar libre la cifra.
- **Pulido, 08:20 Madrid.** Orilla de roca bajo los pinos de Kalevala,
  follaje por ramas, sillares biselados y columnas estriadas. Orden tiene una
  vidriera original de águila, escudo y espada recortada en su arco. Las 14
  vistas de los siete escenarios nuevos pasan, y las dos vistas de Orden
  pasan de nuevo con la vidriera. Compilación y lint correctos. Dos pruebas
  adicionales verifican que un comandante Fimbul en Duna o Samsara manuales
  recibe las 64 losas de ese escenario, también con calidad baja.
- **Validación global, 08:30 Madrid.** 117 e2e correctas, 85 sondas
  opcionales omitidas y cero fallos. Regeneradas las 38 capturas de las 19
  facciones con la interfaz actual, todas correctas.
- **Coste del panel, 08:35 Madrid.** Detectado y corregido un segundo lugar
  que mostraba el coste base en el panel de selección. Panel, mano,
  inspector y cobro usan ya el mismo coste por copia. La guía avisa si falta
  un objetivo o condición pese a tener Esencia, y «Resolver carta» respeta esa
  disponibilidad. Pasan las tres resoluciones de coste y los cuatro casos
  de objetivo de Marea. Unitarias 749/5, compilación y lint correctos.
- **Detalle y calidad, 08:48 Madrid.** Tercios incorpora cañones con cureña
  y ruedas, aparejo de sillares y banderas de aspa. Plaga tiene rocas de apoyo,
  relieves de osario y hongos con pie y sombrero. Goblins tiene faroles de
  jaula, cadenas y engranajes remendados. Vacío gana dovelas fracturadas y se
  baja el portal para que no choque con la cabecera. El Sampo tiene corona
  dentada de bronce y remaches. Las 38 vistas en calidad alta y las 38 en
  calidad baja han pasado. El encuadre final de Vacío vuelve a pasar en las
  dos resoluciones. El visor de capturas acepta `FACTION_SHOTS_QUALITY`.
- **Juego real desde la mano, 08:57 Madrid.** El Dragón rebajado se selecciona,
  inspecciona, despliega y paga cuatro Esencias exactas en las tres
  resoluciones. Además pasan los 19 recorridos de fuente, sello LISTA,
  selección de marco, despliegue y cobro de una unidad de cada facción.
  Se reproducen con `RUN_FACTION_FLOW=1` y `e2e/faction-playability.spec.ts`.
- **Validación de entrega, 09:09 Madrid.** Portales completos dentro del
  encuadre. Pasada global final 136 e2e correctas, 85 opcionales omitidas,
  cero fallos. Unitarias 749 correctas y 5 omitidas, compilación y lint
  correctos. La compilación con base `/cronicas-nube/` abre una partida de
  Olimpo desde Jugar y carga 108 recursos sin errores, incluido marco, suelo
  y panorama nuevos. Captura en `tools/captures/produccion/`.
- **Mano completa, 09:22 Madrid.** Las capturas de duelo mostraron diez cartas
  invadiendo los atriles a 1366 px. El abanico usa ahora el ancho de su propio
  carril y solapa solo cartas vecinas, con margen para rotar y levantar los
  extremos. Dos pruebas nuevas comprueban los límites en reposo y al consultar
  primera y última carta. Pasan a 1920 y 1366 px, junto con el gesto móvil y
  los recorridos de coste. Borrador de revisión
  [PR #2](https://github.com/sefiro888/cronicas-nube/pull/2).
- **Centros pulsables, 09:32 Madrid.** Se adapta también el ancho de carta
  cuando comprimir márgenes ocultaría su centro. La prueba consulta los
  extremos por su centro y pasa junto al recorrido de empezar una partida,
  jugar una fuente, arrastrar en móvil y desplegar con coste rebajado. Siete
  casos correctos antes de repetir el gate completo.
- **Cierre, 09:56 Madrid.** Los nueve puntos del encargo están implementados.
  Hay 19 chasis, 19 suelos propios y 19 escenarios distintos. La última
  pasada global dio 136 casos correctos y dos fallos del recuento de texturas
  de Fimbul, que esperaba únicamente su carta aunque el Grifo de Orden rival
  también tiene ahora dos caras enmarcadas. Ajustado el recuento a las piezas
  de la prueba, ambos casos pasan completos. Quedan 138 casos verificados y
  85 sondas opcionales omitidas en el gate. Unitarias 749/5, build y lint
  correctos. Las seis vistas adicionales en alta y las seis en baja de los
  tres nuevos marcos pasan. Ataque real al Nexo repetido en ambas resoluciones.
  Las partidas compiladas de Olimpo, Orden, Sombra y Vacío cargan marco,
  suelo y escenario con la base de Pages, sin errores de recursos o ejecución.
- **Siguiente:** revisión visual del propietario en el borrador PR #2.
  Rama de retoma `codex/revision-final`. Vista local en
  `http://127.0.0.1:4179/` y compilada en
  `http://127.0.0.1:4241/cronicas-nube/`.
- **Últimos tres marcos, 09:36 Madrid.** El propietario aprobó explícitamente
  las propuestas de Orden, Sombra y Vacío y se integraron sus WebP y ventanas
  medidas. Se completan los 19 chasis. Los maestros aprobados se conservan en
  `tools/art-inbox/cartas-faccion/marco-{order,shadow,void}-aprobado.png`.
  Pasan sus seis vistas de batalla y el encaje de texto de toda la galería.
  Rama del bloque `codex/marcos-orden-sombra-vacio`.

---

## Chasis y suelos de facción — 4 de noviembre de 2026 (Codex)

- La rama local `codex/arte-de-facciones` incorpora la prueba de Fimbul y
  extiende su composición a los 15 chasis entregados. Las coordenadas del
  título, coste, ilustración, reglas y medallones se miden por plantilla en
  `src/presentation/cardFrames.ts`. La carta HTML y la ficha de batalla
  comparten esa configuración. Los originales se conservan en `tools/art-inbox/`.
- Los 18 suelos propios disponibles se aplican en el escenario natal del
  comandante local. Las facciones que comparten escenario conservan cada una
  su suelo. Furia mantiene la roca, el brillo y el río ya adaptados en la
  Caldera. Los grabados completos se reparten entre las 64 losas.
- Pendientes de archivo original: chasis de Orden, Olimpo, Sombra y Vacío,
  y suelo de Samsara. Los PNG etiquetados Samsara y Quinto Sol son idénticos.
  El motivo de calendario solar se usa en Quinto Sol, pendiente de
  confirmación. Samsara conserva la arenisca del ghat.
- Capturas por facción en `tools/captures/facciones/`. Para reproducirlas,
  ejecutar `npm run test:e2e -- e2e/faction-art-shots.spec.ts` con
  `RUN_FACTION_SHOTS=1`.

---

## Prueba de carta y suelo de Fimbul — 4 de noviembre de 2026 (Codex)

- Primera facción elegida por el propietario. Originales en
  `tools/art-inbox/cartas-faccion/` y `tools/art-inbox/suelos-faccion/`.
  El juego carga los WebP derivados `fimbul-hielo-v1.webp` y
  `suelo-fimbul-v1.webp` en las carpetas públicas de marcos y terreno.
- Referencia del chasis: Furia, commit `bbdf2c0` de la copia de consulta.
  El recorte de la ventana de Fimbul se comparte entre la carta HTML y las
  dos caras de la ficha 3D. Se reutiliza la ilustración de cada carta.
- El grabado del fiordo se reparte entre las 64 losas. Las juntas físicas
  separan las casillas y la veladura de la Caldera da contraste a los destinos.
- Tras probar el Escudero del Thing, se centró el título, se ajustaron el
  pergamino y el medallón de Vida y se corrigió el glosario en carta completa.
  El inspector muestra las cifras actuales al abrir una ficha de Fimbul.
- Revisión local a 1920 × 1080 y 1366 × 768 en
  `tools/captures/fimbul/`. Pendiente de valoración antes de aplicar el
  criterio a otra facción.

---

## Mazos, menú y carga del tablero — 2 de noviembre de 2026 (Claude Code, nube) · PUNTO DE RETOMA

**Sesión cerrada por saldo de la nube (quedaban ~5 $).** Todo está subido a
`claude/sweet-clarke-76ugku` y publicado en la vista previa.

- **Mazos** (`DecksPage`): galería de 19 estandartes con retrato del
  comandante, sello y color de facción (antes, pestañas de texto partidas
  en cinco líneas); estandarte del comandante en el panel; curva de coste;
  al elegir mazo baja sola a la lista. La galería es `div role=group` (con
  `<nav>` el e2e del menú encontraba dos «activos»).
- **Menú** (`AppShell`): icono propio por sección en vez de 01–08, gema en
  la activa y «Jugar» como botón dorado principal.
- **Resumen final en móvil:** textos cortos para que los botones quepan.
- **Carga del tablero:** la decoración (clima, corona del Nexo, marco) se
  monta 1,2 s después (`useDeferredDecor`) y la lava de la Caldera carga en
  su propio `Suspense` (antes retrasaba todo el tablero).

**Abierto:** `e2e/mobile.spec.ts` «las chapas de las unidades no se pisan
en móvil» es intermitente aquí (1 de 2 pasa; en `main` pasa): espera 3 s a
que aparezcan las fichas y en la Caldera, sin GPU, tardan más. Revisar con
GPU; si sigue, medir el primer fotograma de la escena.

**Siguiente recomendado:** control de intensidad de efectos y calidad
automática; repaso en móvil; IA de Goblins y Tercios; suelos por facción
con imágenes del propietario (Gemini, 2048 px, vista cenital, sin marco).

---

## Epitafios y golpe de gracia — 2 de noviembre de 2026 (Claude Code, nube)

Elegidas por el propietario de una lista de 51 ideas.

- **Epitafio** (`battle/Epitaphs.tsx`): al destruirse una unidad rara o
  mítica, su `flavor` sale en cursiva sobre la casilla y sube despacio.
- **Rematar** (`pages/battle/FinishingBlow.tsx`): si una unidad propia
  puede derribar ya el Nexo rival (`getValidAttacks.canAttackNexus` +
  `previewAttackNexus.lethal`), sale un botón dorado «Rematar». Lanza una
  escena de 2,2 s con el comandante y después el `attack-nexus` normal.
  Probado en navegador hasta la pantalla de Victoria.

---

## Suelo de lava de la Caldera — 2 de noviembre de 2026 (Claude Code, nube)

Imagen **creada por el propietario con Gemini** (procedencia confirmada por
él; sin licencia de terceros). Original de 1024 px en el chat, no en Git.
Se eligió la opción A propuesta: losas de roca + río en la costura.

- `public/assets/terrain/lava-caldera-roca-v1.webp`: recorte de la roca sin
  el río (esquina superior derecha, sin el filete dorado del borde),
  ampliado a 1024. Sustituye a `basalto-caldera-v1.webp` en
  `NATURAL_TILE_MAPS.basalt` (el antiguo sigue en el repositorio).
- `lava-caldera-brillo-v1.webp`: solo las grietas naranjas; en reposo es el
  `emissiveMap` de las losas de la Caldera. Al resaltar una losa vuelve el
  brillo de siempre para que el resaltado se lea igual.
- `lava-caldera-rio-v1.webp`: el río girado 50° y recortado con bordes
  suaves; `LavaRiver.tsx` lo pone en la costura central de la Caldera
  (sustituye a `Midline` solo ahí), fluye y su resplandor late.

Pendiente: que el propietario confirme si las cartas se leen bien sobre la
lava; si quiere, misma técnica para el suelo de otras facciones.

---

## Fichas pegadas: seleccionar y atacar — 1 de noviembre de 2026 (Claude Code, nube)

El propietario: con cartas en casillas pegadas costaba mucho seleccionar la
propia, el aviso de ataque solo salía en un punto y el clic no atacaba.
**Regresión causada por cambios de esta misma rama**, corregida:

1. El aura de motas (`Sparkles`) de raras y míticas estaba dentro del grupo
   con manejadores de la ficha; three toca los puntos con margen de 1 unidad
   y se tragaba clics y hover de lo que había alrededor. Ahora `raycast={() => null}`.
2. Se quitó el «clic que atraviesa» la mitad alta de la carta al mover
   (quedaba solo al desplegar desde la mano).
3. La rival justo detrás de la propia quedaba tapada desde la cámara:
   `preferredPiece` da prioridad al objetivo válido entre todo lo que hay
   bajo el puntero (clic y aviso), y la losa de un objetivo cuenta como el
   objetivo (`hoveredOccupantId` y `onCell`).

Prueba nueva permanente `e2e/stacked-pieces.spec.ts` (ratón real:
seleccionar junto a otra, sello al apuntar, atacar): pasa. `battle-ui`
falla por tiempo en esta máquina también sin estos cambios (comprobado con
`git stash`).

---

## Selección de carta y casilla más fiable — 1 de noviembre de 2026 (Claude Code, nube)

El propietario: «a veces le doy clic y no coge la carta que quiero o no va
al lugar que quiero». Causas encontradas y arreglos:

1. **Clics ignorados durante animaciones:** `onHandSelect` salía si la cola
   estaba ocupada; con las animaciones nuevas pasaba a menudo. Elegir carta
   ya no espera a la cola (las acciones sobre casillas ya se permitían).
2. **Carta que «huía» al pasar el ratón** (`HandFan`): se levantaba el hueco
   entero y el puntero quedaba sobre la vecina. Ahora el hueco (`.fanCard`)
   no se mueve; solo la capa `.lift`. El hueco también selecciona.
3. **La elegida tapaba la fila de despliegue** y pulsar ahí la soltaba:
   sube 16 px en vez de 44.
4. **Clics convertidos en arrastre** (`useCardDrag`): umbral 14 px y además
   tiene que ir hacia arriba (10 px).
5. **Casillas tapadas por cartas de pie al mover:** pulsar la parte alta de
   una carta (y > 0,62) que tapa una casilla válida llega a la casilla.
6. **Clic en casilla no válida con unidad elegida:** mensaje explicando por qué.

Pruebas: 747 unitarias, lint y build; e2e de mano y tablero (`battle-ui`,
`home`, `card-faces`, `game-flow`) correctas. `drag-and-drop` sigue fallando
por tiempo igual que en `main` (máquina sin GPU).

---

## Ajustes tras probar el propietario — 1 de noviembre de 2026 (Claude Code, nube)

- **Quitado el mapa rojo de peligro** (punto 3 de las once mejoras). Decisión
  del propietario: no hace falta saber dónde te pueden atacar; el juego es
  mejor menos predecible. Se borró `dangerCells` y `DangerHeat`. **Se
  conservan las flechas de amenaza**, que le gustaron (alcance y si hay
  contragolpe).
- **Despliegue entre dos fichas:** desde el ángulo de cámara, las cartas de
  pie tapaban parte de la casilla de detrás y se quedaban el clic, así que
  no se podía desplegar en una casilla válida rodeada de fichas. Ahora, al
  colocar una carta, si la ficha no es objetivo y detrás hay una casilla
  válida (`userData.validCell`), el clic sigue hasta la casilla.
- Recordatorio para quien retome: las casillas verdes brillantes son las de
  despliegue válidas (fila propia y alrededor de unidades propias que ya
  llevan un turno o han actuado). El verde apagado del fondo es el terreno.

---

## Sobres, álbum, perfil y racha — 1 de noviembre de 2026, noche (Claude Code, nube)

**Misma rama y PR.** El propietario pidió los puntos 12, 14 y 15.

- **Sobres** (`store/collection.ts`, `components/PackOpening.tsx`): uno por
  victoria (`useMatchRecorder`). Cinco cartas de menos a más raras
  (`rollPack`, determinista por semilla, la última puede ser mítica, 8 %
  doradas). **Decisión:** es colección para lucir; no limita qué se puede
  jugar ni toca mazos ni equilibrio.
- **Álbum** (`pages/AlbumPage.tsx`, ruta `/album`, nueva pestaña en el
  menú): progreso, copias, doradas, siluetas y filtro por facción.
- **Títulos y marcos** (`store/profile.ts`, `ProfileShowcase`,
  `ProfileBadges`): ligados a los logros existentes; se eligen en el álbum
  y se ven en el panel del comandante y en el cara a cara.
- **Racha** (`StreakEmblem`): niveles a 1, 3, 5 y 10 victorias seguidas;
  portada, partida y pantalla final.

Persistencia nueva en `localStorage`: `cronicas-nexo-coleccion` (v1).
**Pruebas:** 747 unitarias correctas, lint y build correctos; captura en
navegador del álbum y de la apertura completa sin errores.

---

## Once mejoras de claridad y facciones — 1 de noviembre de 2026, noche (Claude Code, nube)

**Misma rama y PR** (`claude/sweet-clarke-76ugku`, vista previa en
https://sefiro888.github.io/cronicas-nube/). El propietario eligió y pidió
hacerlas «punto por punto de manera impresionante». Todo es presentación.

1. **Previsión al apuntar** (`attackPieceVerdicts` en `battleHints.ts`):
   sello en cada ficha («Muere», «Sobrevive con N», «Devuelve N», «Muere en
   el contragolpe», «+N al Nexo», «¡Golpe letal!»).
2. y 3. **Flechas de amenaza y mapa de peligro** (`threats.ts`,
   `ThreatOverlay.tsx`): estado hipotético en el que le toca al dueño y se
   pregunta al motor; el mapa sale al decidir dónde mover o desplegar.
4. **Habilidades que hablan** (`TraitFlourish.tsx`): lanza de Perforar,
   corazón de Vínculo vital, estrellas de Aturdir, muro de Guardia, placas
   de Escudo; se disparan desde el duelo.
5. **Reacción en cadena** (director, `CHAIN_EFFECT`): «×N» con cada muerte
   que llega detrás de un daño de explosión.
6. **Animación por hechizo** (`spellStyle.ts`, `SpellStyles.tsx`): bola de
   fuego, rayo, tormenta, curación, robo, escarcha, bendición, juicio y
   empuje; el lanzamiento dura ×1,8 (`SPELL_CAST_STRETCH`).
7. **Zona marcada** (`TargetZone`) antes de los hechizos de área.
8. **Respuesta**: en las reglas NO hay contrahechizos (comprobado); se
   rotulan las reacciones que sí existen: Escudo, Petardazo y silencio.
9. **Firma por facción** (`FactionSignature.tsx`) al invocar, golpear y morir.
10. **Marco del tablero** (`FactionFrame.tsx`): bordes, estandartes y
    costura con el color de cada facción.
11. **Frases de comandantes** (`commanderQuotes.ts`, `CommanderQuote.tsx`):
    textos originales por facción al usar el poder, al recibir 3+ en el
    Nexo y al ganar.

**Pruebas:** 742 unitarias correctas (5 omitidas), lint y build correctos;
prueba de humo en navegador sin errores de consola. Se rebajó la columna de
luz del Nexo en reposo porque la del propio cruzaba el tablero.

**Pendiente:** que el propietario lo pruebe con GPU y diga qué ajustar.
Si quiere contrahechizos de verdad, es un cambio de reglas: pedir permiso.

---

## Batería de mejoras visuales — 1 de noviembre de 2026, tarde (Claude Code, nube)

**Misma rama y PR que la nota siguiente** (`sefiro888/cronicas-nube`, rama
`claude/sweet-clarke-76ugku`). El propietario hizo público el repositorio y
activó GitHub Pages: cada push a una rama `claude/**` se publica en
https://sefiro888.github.io/cronicas-nube/ (`.github/workflows/vista-previa.yml`,
rama `gh-pages`). No es el juego oficial ni toca `magicfable`.

**Decisiones del propietario:** quiere todo el texto en español, también los
mensajes de trabajo. Pidió hacer TODAS las mejoras de la batería salvo la 19
(figuras 3D en lugar de fichas). No se cambia el equilibrio.

- **Ataques distintos** (`attackStyle.ts`, `AttackStyles.tsx`): tajos,
  zarpazos, mazazo, espíritus, flechas, disparo, rayo, aliento de dragón y
  púas según tipo, alcance, facción y fuerza de la carta.
- **Nexo**: monolito de cristal en el duelo (`CombatDuel`) y corona 3D
  (`NexusCrown.tsx`): cristal flotante, satélites, columna de luz, cúpula de
  escudo, desgaste (humo, esquirlas, satélites que caen), fase de peligro
  con un cuarto de Vida (también viñeta roja en pantalla) e implosión al caer.
- **Combate**: golpe final a cámara lenta (`isFinisher` mira la cola ya
  resuelta), contraataque, combos, reacción por criatura y muertes propias
  (`creatureFx.ts`, `CreatureReactions.tsx`), números de daño por tipo y
  crítico desde 5.
- **Escenario** (`BattleSkies.tsx`): clima por escenario que arrecia con la
  tensión y reacciona a golpes, luz de tensión, cicatrices que duran cuatro
  turnos, polvo al pisar, aves o dragones lejanos que se espantan.
- **Cartas**: ilustración viva en raras y míticas, holográfico ampliado,
  reposo vivo de las fichas, aura de rareza e invocación por rareza
  (`RarityArrival.tsx`). El evento `summon` lleva ahora `cardId` (solo
  presentación; las 490 pruebas del motor siguen correctas).
- **Interfaz**: cámara que acompaña con `setViewOffset`, capa de tensión en
  la música (`setBattleTension`), un sonido por tipo de ataque, barrido del
  comandante en el cambio de turno, vitrina de la mejor jugada y «Ver el
  golpe decisivo», botón «↺ Repetir jugada» (eventos copiados con el sufijo
  `REPLAY_MARK`, a cámara lenta y sin tocar el estado) y presentación cara a
  cara al empezar (`BattleIntro`).

**Pruebas:** 734 unitarias correctas (5 omitidas), `lint` y `build`
correctos en cada bloque. Prueba de humo en navegador: la batalla carga sin
errores de consola y se ven las coronas del Nexo. La batería e2e completa
dio 101 correctas y 7 fallos que **también fallan en `main`** sin estos
cambios (máquina de la nube sin GPU: animaciones 3D que no acaban a tiempo).

**Pendiente:** que el propietario lo pruebe en la web de vista previa con un
equipo con GPU, sobre todo el rendimiento del clima y la corona en calidad
alta; ajustar intensidades según lo que diga. La presentación cara a cara
dura 3,6 s y se puede saltar.

---

## Espectáculo de batalla — 1 de noviembre de 2026 (Claude Code, nube)

**Hecho en el repositorio de pruebas `sefiro888/cronicas-nube`, rama
`claude/sweet-clarke-76ugku`, con PR para que el propietario lo revise. NO
está en `magicfable` ni publicado.** Si gusta, se trae a mano al proyecto
principal (ver `NUBE.md`).

Petición del propietario, con capturas: que el combate, el poder del
comandante y la carta en grande sean mucho más claros y espectaculares, que
cada término del glosario tenga identidad propia y que la rareza se note en
cualquier acción. Dejó la ejecución a criterio del agente («de la mejor
manera que tú veas»). No se ha tocado el motor ni el equilibrio.

- **Identidad de términos** (`src/components/keywordIdentity.tsx`): cada
  término del glosario tiene icono SVG propio, color y familia (ataque,
  defensa, control, recurso, mecánica de facción, regla). El texto de las
  cartas pinta cada término con su color y el tooltip lleva icono y familia.
  Prueba nueva: todo término del glosario necesita identidad.
- **Glosario ampliado**: Petardazo, Golpe veloz, Chispa, Formación, Descarga,
  Canto (y Hunde) y Vuelo salían en cartas sin explicación en ningún sitio.
- **A quién afecta cada carta** (`src/battle/castImpact.ts`): al despachar
  una acción con carta o poder, el almacén compara el tablero de antes y
  después y guarda el resultado por id de evento (`castImpacts`). Así se
  sabe, por ejemplo, que «¿Y si…?» dio Petardazo a 3 unidades, aunque el
  motor no emita ningún evento por ello. Las partidas en red
  (`replaceMatch`) no lo calculan: la carta se ve igual, sin la lista.
- **Carta en grande** (`CastSpotlight`): panel «Qué hace» con a quién afecta
  (retrato y cambios de cada unidad), duración leída del texto y cada término
  con su icono, definición y animación por familia. Rara y mítica aterrizan
  con onda; la común ya no lleva rayos, para que la rareza se note.
- **Poder de comandante**: escena propia antes de la carta. El retrato entra
  en un círculo de runas con ondas de choque, destello y el nombre del poder
  en grande. Después, en el tablero, cada unidad afectada muestra su cambio
  (`src/battle/ImpactMarks.tsx`), una tras otra como una onda.
- **Combate** (`CombatDuel`): carga, embestida con «hit-stop», destello y
  sacudida según el daño; tajo y chispas del color de la rareza de quien
  golpea; grietas según el daño; la carta destruida estalla en fragmentos de
  su ilustración; rótulos «¡Golpe!», «¡Brutal!» y «¡Letal!». Marcos por
  rareza (filo verde, zafiro animado con brasas, corona prismática dorada y
  algo más grande en la mítica). Las habilidades del duelo llevan su icono.
  En el tablero 3D, el estallido del impacto crece también con la rareza.
- Movimiento reducido: se mantiene toda la información y se quitan vuelos,
  fragmentos, chispas y destellos.

**Pruebas:** 731 unitarias correctas (5 omitidas), `build` y `lint`
correctos. Capturas con `e2e/battle-spectacle-shots.spec.ts` (fuera del
gate, `RUN_SHOTS=1`) a 1366 × 768: poder de Bromuro con 3 goblins y duelo de
una mítica que destruye a una común. Ese guion congela el reloj y las
animaciones porque en la nube no hay GPU y cada captura tarda más de un
segundo. La batería e2e completa: ver el resultado anotado debajo.

**Pendiente / ideas siguientes:** revisar a 1920 × 1080 y en móvil en un
equipo con GPU; sonidos propios por rareza y por término (hoy se reutilizan
los existentes); golpe final a cámara lenta; previsión del resultado en el
duelo; reacción del retrato del comandante. El ritmo no se ha cambiado
(`presentation.ts`): la escena del poder cabe en los 5 s ya pedidos.

---

## Portada, navegación y Torre — 1 de noviembre de 2026 (Codex)

**PUBLICADO Y COMPROBADO EN LA WEB.** Implementación en `5817113` y nota de
publicación en `c482c72`, ambos subidos a `origin/main`. El flujo
[41294375177](https://github.com/sefiro888/magicfable/actions/runs/41294375177)
terminó con compilación y despliegue correctos. Se abrieron la portada pública
y la Torre desde su navegación y se comprobó que aparece el arte nuevo.
No queda pendiente subir este rediseño ni repetir pruebas por esa publicación.

**Punto de retoma:** el propietario va a probar el resultado. Esperar sus
observaciones para el siguiente cambio; esta entrega no cierra las 39 tareas
parciales de renovación visual de batalla ni autoriza a cambiar el equilibrio.
El arreglo móvil del duelo también está publicado; no volver a tratarlo como
un commit local pendiente.

**Continuidad entre Claude y Codex:** ambos usan este registro y `AGENTS.md`.
`CLAUDE.md` remite a estos mismos documentos. Al cerrar un bloque, anotar aquí
fecha, cambios, decisiones, pruebas, publicación y siguiente paso, conservando
el historial del otro agente. Un clon incluye el código y los WebP; los maestros
PNG y capturas requieren la copia local y no se deben dar por perdidos ni
regenerar sin comprobar antes sus carpetas.

Nueva petición del propietario: rediseño conjunto inspirado en sus capturas
de pruebas de otra carpeta, con dirección artística propia y todas las
facciones presentes. Implementación en el proyecto principal, guardada en
`5817113`. El propietario solicitó después publicar todo para probarlo en
la web; la publicación quedó cerrada como se indica arriba. No se ha
modificado `Cronicasargon`. Los maestros privados siguen ignorados: se suben
los doce WebP optimizados necesarios para las seis escenas.

- Seis escenas originales de ImageGen: convergencia del Nexo, asedio de una
  Torre colosal y cuatro paisajes que agrupan las 19 facciones. Cada facción
  conserva además una ilustración propia y un acceso que selecciona su mazo.
- Portada a todo el ancho, atlas de territorios, progreso/continuación de
  partida conservados y acceso ilustrado a la Torre. Navegación de bronce y
  piedra, pestaña activa y barra móvil desplazable.
- Torre con criaturas escalando, dragón, hechizos y ruta visual de 19 pisos.
  Selección ilustrada de expedición, Vida real del comandante, progreso y
  bendiciones con arte existente; no se cambian las reglas ni los mazos.
- Niebla, partículas y efectos de magia mediante CSS, detenidos por movimiento
  reducido o calidad baja. WebP grandes y pequeños, carga diferida de escenas
  inferiores, maestros en `tools/art-inbox/interface-2026-11/` (ignorado).
- Procedencia, inventario y prompts completos:
  [INTERFAZ-MUNDOS-2026-11-01](../INTERFAZ-MUNDOS-2026-11-01.md).
- Verificación cerrada: 722 unitarias correctas, 5 omitidas, build y lint
  correctos. Batería e2e general: 107 correctas y 43 sondas opcionales omitidas;
  una expectativa de texto detectó la numeración decorativa unida a «Mazos».
  Corregido pasando los números a CSS, sin cambiar la prueba. Pasada posterior
  de portada, navegación móvil, flujo de Torre y cuatro e2e nuevos: 10/10
  correctas. Las 108 pruebas activas quedan comprobadas. Capturas revisadas a
  1920 × 1080, 1366 × 768 y 390 × 844. La entrada a Torre cabe en la primera
  vista del portátil; las escenas nuevas participan en la caché de arte PWA.
- Servidor de revisión en `http://127.0.0.1:4175/`: 4173 lo ocupa la carpeta
  independiente del propietario. Playwright admite `E2E_PORT` para verificar
  el proyecto correcto sin cerrar ni confundir servidores.

El arreglo móvil del duelo del punto 7 siguiente ya está publicado, como
confirmó el propietario; no es una tarea pendiente de esta sesión.

---

## Sesión autónoma del 31 de octubre de 2026, 13:15–16:00 (Claude Code)

**Si llegas ahora (Codex o Claude), empieza por aquí.** El propietario se fue
y pidió trabajo continuo por bloques: cada bloque se publicó en `main` solo
tras pasar `test`, `build`, `lint` y `test:e2e` completos (104 correctas y 43
omitidas en cada pasada) y tras revisarlo en el navegador.

### Publicado hoy, en orden

1. `8375876` — **Las unidades caen al tablero.** `arrivalMotion.ts`: caída
   con gravedad desde 2,6 m, aterrizaje en `ARRIVAL_LANDING` (0,58 del
   evento), aplastamiento y dos rebotes. En `EventEffects.tsx`,
   `LandingShock` añade onda en el suelo, polvo, columna de luz de facción y
   sacudida, sincronizados con el aterrizaje. Las facciones de crecimiento
   brotan de la losa y las de velo bajan girando. La invocación dura ×2,4 en
   cinemático.
   **Aviso de turno** nuevo (`TurnBanner`): franja de facción con el retrato
   del comandante. La sombra de contacto ya reaccionaba a la altura; no hubo
   que tocarla.
2. `6e4abe4` — **Historial de jugadas** (`RecentPlays`): tira a la izquierda
   del tablero con las 7 últimas cartas, poderes, invocaciones y ataques;
   ficha al pasar el ratón y clic para inspeccionar. **Sonidos nuevos**
   `spotlight`, `land` y `trait` en `audio.ts`. **Informe de equilibrio**
   en [EQUILIBRIO-2026-10-31](../EQUILIBRIO-2026-10-31.md).
3. `a9914f3` — **Revisados los 8 suelos de Codex** que faltaban. Duna, Jade,
   Escalinata, Gremio y el Claro, bien. En Santuario, Bestiario y Rompiente
   no se distinguían las dos mitades: se reforzaron los tintes de bando
   (`moss`, `tide`, `forest`), sin tocar el material.
4. **El tablero señala quién pelea** (anillos de selección y objetivo en las
   dos fichas mientras se presenta el duelo, y en el objetivo de un hechizo
   cuando llega su efecto), y **acercamiento de cámara** del 7 % en cada
   ataque (`CombatPunch` en `Board3D.tsx`, con `camera.zoom` para no pelear
   con el encuadre ni con la sacudida). Publicado en `d168ea4`.
5. `03e742b` — **Pantalla final con el comandante que gana**
   (`ResultHero.module.css`): rayos, brasas y título en oro si ganas; el
   retrato del rival agrietado y título en rojo si pierdes. Sonda de Tercios
   añadida al informe de equilibrio.
6. **Botón de ritmo en la propia partida** (esquina superior izquierda del
   tablero, sobre el historial): cambia entre Cinemático, Normal y Rápido sin
   ir a Ajustes. **Vida del Nexo en el duelo** cuando el objetivo es un
   Nexo: se muestra la vida antes del golpe, sumando los daños al Nexo que
   aún esperan en la cola (el motor ya los ha restado cuando el duelo se
   presenta). Publicado en `92a9a74`.
7. **Revisión en móvil (390 × 844). PUBLICADA.**
   La carta en grande cabe entera. El duelo se salía de la pantalla (las
   cartas iban de −52 a 440 px) porque el marco del tablero sangra por los
   lados; en móvil el duelo pasa a `fixed` (`CombatDuel.module.css`).
   Comprobado midiendo las cajas en el navegador (de 8 a 120 px y de 270 a
   382 px). Unitarias, lint y build correctos. La batería e2e de aquella
   sesión quedó interrumpida por suspensión del ordenador y carga lenta.
   **Actualización del 1 de noviembre de 2026:** el propietario confirma que
   el arreglo ya está publicado; no hay que repetir los e2e ni hacer push
   para cerrar este punto.

### Trampas aprendidas hoy

- **Un panel de navegador oculto congela las animaciones CSS** (y con ellas
  la opacidad de entrada): la carta en grande queda invisible. Para revisar,
  activar «Reducir movimiento» o medir con `getBoundingClientRect`.
- **El estado de la partida va por delante de la animación.** El motor
  resuelve la jugada entera y la interfaz la reproduce después: piezas
  muertas, vida del Nexo y escudos ya están actualizados cuando el duelo se
  presenta. Cualquier cifra que se enseñe durante la presentación tiene que
  reconstruirse con la cola pendiente (ver `displayedNexusHealth`).
- `game-flow.spec.ts` puede fallar por tiempo de carga de la página de mazos
  cuando la batería va lenta (14 min en vez de 9). En solitario pasa;
  repetirlo antes de buscar un fallo.

### Pendiente, por prioridad

- **Que el propietario pruebe el ritmo.** Cinco segundos por carta (pedido
  por él) y 1,8 s de presentación por ataque pueden pesar en partidas de 50
  turnos. Todo se ajusta en `presentation.ts` (`SPOTLIGHT_MS`,
  `DUEL_INTRO_MS`, `PACE_SCALE`).
- **Goblins al 2 %**: la sonda apunta a la IA (Petardazo daña a los aliados
  que coloca juntos y no llega a golpear el Nexo). El propietario pidió
  **no tocar cartas**; corregir la IA está permitido solo si él lo pide.
  Detalle en el informe de equilibrio.
- **Tercios al 15 %**: la sonda muestra el mismo patrón que Goblins (mano
  vacía antes del turno 15 y ningún daño al Nexo rival en 44 turnos).
  Probablemente sea la IA, igual que con Goblins.
- La carta en grande no marca el objetivo en el tablero 3D mientras se
  muestra (el fondo se oscurece); se descartó porque la propia carta ya
  enseña el objetivo como carta unida por un haz.
- Las 50 tareas de la renovación visual de Codex siguen como estaban
  (`docs/RENOVACION-VISUAL.md`).

## Presentación de jugadas — 31 de octubre de 2026 (Claude Code)

El propietario pidió que hechizos, estructuras y poderes se vieran en grande
para los dos bandos y que los golpes fueran más lentos y legibles. Hecho sin
tocar reglas:

- El motor marca con `cast` el evento que abre una jugada presentable
  (hechizo inmediato, estructura, poder de comandante). Las unidades no lo
  llevan: ya se presentan solas al aparecer. Los `spell` secundarios
  (escrutinio, Canto, botín, tirada de Chispa) tampoco.
- `useEventDirector` detiene la cola ante un `cast` y muestra
  `CastSpotlight`: carta, objetivo como carta unida por un haz, brillo según
  rareza y franjas de cine para los poderes. Dura 5 s en cinemático, propia
  y rival por igual (petición expresa del propietario). El resultado de la
  crónica se anuncia después, con la cola vacía, para no adelantarlo. La IA
  no actúa mientras dura. Se cierra con clic, Espacio, Intro o Escape.
- `CombatDuel` presenta antes de cada ataque las dos cartas a los costados
  del tablero (1,8 s en cinemático) y deja caer el golpe después. Marca daño,
  escudo absorbido y «Destruida», y enciende en dorado las habilidades que
  actúan: Perforar (daño al Nexo), Vínculo vital y Aturdir (al entrar el
  golpe) y Escudo (evento `shield`). Se omite con movimiento reducido. El
  marco del tablero tiembla en los golpes.
- Ajuste nuevo «Ritmo de la partida» (`presentationPace`): Cinemático (por
  defecto), Normal y Rápido. La lógica pura está en
  `src/battle/presentation.ts`, con pruebas.
- Un panel de navegador oculto no avanza las animaciones CSS: la carta queda
  en su fotograma inicial, con opacidad 0. Para revisarla así, activar
  «Reducir movimiento», que la muestra quieta.

**Publicado el 31 de octubre a petición del propietario, junto con el
prototipo de texturas del tablero** (`1e959b3`). Codex había dejado ese
prototipo en local, y el propietario decidió subirlo para probarlo. Está en la
web. Los 8 suelos que faltaban se revisaron después, el mismo día (ver la
sesión autónoma de arriba, punto 3).

## Revisión de continuidad — 30 de octubre de 2026

**Empieza por el [README actualizado](../../README.md).** Las cifras y prioridades
del traspaso del 22 de octubre conservado debajo son históricas. El catálogo
actual integra **19 facciones, 517 cartas, 25 comandantes, 19 mazos y 12
escenarios**. Goblins, Tercios y Kalevala ya son jugables; no deben tratarse
como diseños pendientes de integrar.

La última entrega de juego subida a `main` antes de esta revisión es `5dd7e15`:
incorpora también correcciones de las nuevas mecánicas y avisos de pérdida de
Vida y muerte por romper Formación al mover. El registro de esa entrega está
en [ESTADO-INTEGRACION-FACCIONES](../../tools/ESTADO-INTEGRACION-FACCIONES.md).
Su última validación registrada fue de 697 unitarias correctas y 5 omitidas,
compilación y lint correctos, más comprobaciones de la interfaz afectada.

El desarrollo quedó **en pausa por petición del propietario**; actualizar esta
documentación no lo reanuda. La renovación visual mantiene 11 tareas terminadas
y 39 con avances pendientes de revisión global. Hay cambios y recursos locales
de tablero sin publicar: comprobar `git status` y
[RENOVACION-VISUAL](../RENOVACION-VISUAL.md) antes de continuar. No confundir esos
prototipos con contenido disponible en un clon limpio.

Este documento sigue siendo útil por sus advertencias técnicas. Las propuestas
antiguas que piden crear escenarios ya integrados o añadir Goblins, Tercios y
Kalevala están superadas. Para resolver contradicciones, consultar el código,
el README y las notas posteriores de cada registro; no borrar trabajo ajeno ni
alterar los dosieres del propietario.

---

Documento de traspaso. Está escrito para que un agente que llega de cero pueda
continuar sin preguntar nada. Última actualización: **22 de octubre de 2026**.

---

## 1. Dónde está el proyecto ahora

**Bloque automático cerrado el22oct a las20:00 Europe/Madrid.**
Automatización eliminada; avances y pendientes guardados localmente.
No reanudar ni publicar sin nuevas instrucciones. Código jugable publicado
en481a373; el checkpoint posterior solo contiene revisión y cierre.

**Prioridad humana del22oct a las19:00:** mano inicial10, conservar robo
normal y reciclar/barajar el cementerio al agotarse el mazo; sin autorrellenar
mano ni recuperar piezas/fuentes en juego. Implementado en3f7b88d:588 unitarias,85 e2e/37 omitidas, build/lint
y simulaciones de40 semillas verdes. Matriz panorámica48/48 verde. PUBLICADO en2a028a5: Actions39825636655 y
deployment7259414952 success. Web real verificada con10 cartas iniciales;
pedido del mazo cumplido, no repetirlo ni publicar más juego sin nueva petición.
Consultar bloque activo del registro antes de abrir otro proceso.
Revisión de cierre local: `docs/REVISION-VISUAL-2026-10-22.md`. Prioridad
concreta al retomar: esfera del cielo de Ciudadela recorta el panorama en
modo foto; sonda reversible confirma radio105, sin parche aplicado. No
confundir48 pruebas de escenarios con50 mejoras terminadas (11 V/39 A).

| | |
| --- | --- |
| Facciones jugables | **16** |
| Cartas | **424** (90 de NEX-01, 24 de NEX-02 y 31 por cada set de NEX-03 a NEX-12) |
| Comandantes | 22 |
| Escenarios 3D | **12** |
| Estilos de suelo del tablero | **10** (Sol comparte piedra; Bestiario, bosque) |
| Tests | 588 en verde, 5 omitidos |

El gate local (`npm run test`, `npm run build`, `npm run lint`) pasa limpio.
La mejora de reposicionamiento de la IA descrita en el punto 10 está guardada
en `2134dc9`, publicada junto al avance `7a7b74f` por petición del usuario el22oct.
Verificación de navegador:
85 pruebas activas en verde y 37 omitidas (capturas bajo demanda), con los hechizos
dirigidos probados a 1920 × 1080 y 1366 × 768. Se actualizaron dos expectativas
antiguas de la galería para que su recuento y altura acompañen al catálogo actual.
Última pasada completa `49114`: 85 e2e verdes, 37 omitidas en7,2min
(22 oct,19:36; variables de capturas opcionales limpias).
Después,4 capturas de mano/preparación y48/48 escenarios verdes en alta/baja
a1920×1080 y1366×768. Todas las imágenes de batalla revisadas; fotos amplias
generadas por la misma matriz.
Playwright usa un worker y `channel: chromium`: el shell
antiguo imponía SwiftShader aunque había una AMD Radeon disponible. El nuevo
headless aprovecha Direct3D11, mantiene calidad, tiempos y trazas completas.
No compilar ni modificar fuentes importadas mientras se verifica WebGL.
El campo renderiza bajo demanda con movimiento reducido o tras un modal
opaco, conservando reloj de reglas y actualizaciones de React/OrbitControls.
La pose reducida se aplica directamente: no depende de fotogramas futuros.
El mulligan presenta ambos comandantes y el escenario sin otra pantalla.
Su foco y teclado están contenidos. La guía inicial no se superpone a él;
el coach posterior mide con un getter estable y no reinicia su anclaje por
cada render (hacía saltar el botón «Saltar guía» bajo el cursor).
Ciudadela renovada: arquitectura de dovelas/columnas acanaladas en cotas
inferiores, plaza que sostiene las cuatro esquinas del tablero, mármol con
bisel físico y Nexo de caliza. Revisión de calidad alta/baja y mano visible/
recogida a ambas resoluciones en `e2e/scenery-renewal.spec.ts` (opcional).
Vista distante original integrada y documentada en `docs/arte-escenarios.md`.
Caldera renovada: meseta fracturada que sostiene las esquinas, roca
instanciada asimétrica, yunque continuo de cuerno horizontal, lava con canales
entre costras, vapor por capas, paisaje original y luz cálida/fría localizada.
Losas de basalto con bisel físico y normales suaves; Nexo conserva color de
piedra. Matriz visual alta/baja y mano visible/recogida a ambas resoluciones,
con poses amplias de foto. 557 unitarias, build/lint y suite completa 78/37
verdes. Caldera/Ciudadela son avances validados pendientes del pulido global.
Santuario renovado: granito erosionado con mapas minerales y grabados que
siguen la cara, dintel partido en un patio hundido, isla de esquinas cortadas,
pavimento, cuencos de luz fría, bruma por planos y paisaje original. Agua con
reflejo planar real único en alta/media (512/256 px, 24/12 Hz), baja sin captura;
movimiento reducido inmoviliza las ondas. Una sonda cambia una piedra y exige
cambio/restauración de píxeles en el reflejo. Revisado a ambas resoluciones,
alta/media/baja y alta reducida, mano visible/recogida y modo foto. Gate completo
558 unitarias, build/lint y 78/37 e2e verdes. Estos escenarios son avances
validados pendientes de pulido global; las 50 mejoras no están terminadas.
Duna integrada: pilono en talud y gola, relieves propios, fustes en haces y
capiteles papiriformes, lino plegado, obeliscos y patio rectangular excavado.
Panorama original y arena granular. Casillas de arenisca con relieve fino,
bisel y juntas estrechas; la ondulación exterior ya no parece madera en ellas.
Alta/baja y alta reducida a ambas resoluciones revisadas, mano visible/oculta
y dos poses de foto. Unitarias 558/5, build/lint y suite completa 78/37 verdes.
Media y alta reducida también verdes a ambas resoluciones. Queda pulido global.
Fiordo integrado: placa irregular con nieve periférica, hielo profundo con
fracturas finas y reflejo planar único, orillas continuas, casco naval abierto
con tablas y costillas, panorama original y bruma baja. Alta/media/baja y
movimiento reducido comprobados; matriz alta/baja también revisada en GPU.
Se corrigió un fallo compartido: background/fog estaban unidos al Group
giratorio en vez de Scene. `ScenarioAtmosphere` debe seguir fuera de ese grupo.
La guía inicial ya no intercepta el campo y se suspende en foto conservando
su paso. Las seis pruebas originales de guía siguen presentes, más una nueva.
Claro integrado: roble de superficie continua con contrafuertes y hueco real,
copa de hojas lobuladas, helechos instanciados con viento, hojarasca y mantillo.
Se rechazó el primer montaje de raíces por uniones de tubos cortadas y se
rehízo antes de validar. Luz moteada con proyección y oclusión real en
media/alta; baja mantiene una clave sencilla. Matriz alta/media/baja y alta
reducida verde a ambas resoluciones; fotos amplias revisadas. Unitarias563/5,
build/lint y suite completa78 activas verdes. Falta pulido global.
Rompiente integrado: estratos de pizarra, arco marino erosionado y faro
próximo de costillas de hueso con linterna de bronce. Mar con oleaje real,
normales irregulares y reflejo planar único512/256/0; espuma fragmentada,
sin aro blanco. Alta/media/baja y alta reducida a ambas resoluciones
revisadas. Sondas reales de reflejo de costa, Santuario y Fiordo verdes.
Gate565/5, build/lint y78/37 e2e verdes. Falta pulido global entre escenarios.
Gremio integrado: paisaje original, materiales de hierro/bronce/ladrillo,
horno profundo con abertura real, engranajes24/12 acoplados, patio y colada.
Alta/media/baja y alta reducida revisadas a ambas resoluciones. Transmisión2:1
y colada comprobadas;567/5, build/lint y78/37 e2e verdes. Falta pulido global.
Jade integrado después de publicar: aleros curvos con tejas y dougong, puerta
lunar circular con dovelas, bronce ritual hueco, terraza y patio de caliza.
Alta/media/baja y alta reducida revisadas en ambas resoluciones,569/5,
build/lint y78/37 e2e verdes. Falta pulido global de piedra/bronce y composición.
Escalinata integrada: rueda continua con vanos, peldaños hacia el río, cúpula
perfilada sobre columnas y lámparas flotantes. Se rechazó el primer río
rectangular y se rehízo con desvanecido antes del borde; cimientos sumergidos.
Alta/media/baja y alta reducida revisadas a ambas resoluciones. Reflejo real
0→693→0,512px;571/5, build/lint y78/37 e2e verdes. Falta pulido global.
Sol y Bestiario integrados: templos gemelos con puertas reales, calendario
inciso y mosaicos; garganta estratificada con costillas minerales cerradas.
Alta/baja, media y alta reducida revisadas a ambas resoluciones. Catálogo único
de 12 escenarios en Jugar/Ajustes, asignación automática y persistencia probadas.
574/5 unitarias, build/lint y 80/37 e2e verdes. Falta pulido global.
Revisión compartida: panorama centrado en coordenadas mundiales; decorado y
luces permanecen fuera del grupo táctico del invitado, evitando que Jade tape
el Nexo. Patios Jade/Sol con juntas de mampostería. Matriz16/16 de invitado,
24/24 estados en12 escenarios y8/8 proyectiles/impactos claro/oscuro verdes,
ambas resoluciones;575/5 unitarias, build/lint y80/37 e2e verdes.
Oficio solar integrado: molduras, relieves físicos y cuenco de pared real;
calendario claro con incisiones discretas. Clima derivado de turnos/vida real
de Nexos: presión persistente en humo, lava y horno, reversible al curar y
estática en reducido. Dos pruebas causales curan realmente con un hechizo y
comprueban que el horno se calma sin moverse. Números de daño a2,0 unidades:
golpes3/8 separados de chapas a ambas resoluciones.578/5, build/lint y82/37
e2e verdes; Solar4/4 y tensión Gremio/Caldera/Fiordo12/12, imágenes revisadas.
Banda panorámica cilíndrica integrada para reducir distorsión; verticales,
radio y extremos abiertos tienen regresión. Prototipo8/8 Sol/Jade y revisión
Gremio/Solar8/8 verdes. Matriz global49114 cerrada48/48 antes de publicar; no
queda helper experimental panoramaBandProbe.
Conservar sin añadir el PNG ajeno sin extensión «ç» aparecido en la raíz.
Bronce del Nexo Gremio aclarado sin tinte doble ni relieve excesivo; fisuras
con cobertura estable. Pendientes protagonistas y composición global. Las50 mejoras todavía no están todas terminadas.
Ver registro para evitar duplicar procesos.
Leer el registro para sesiones activas; no duplicar verificaciones.


**Renovación visual en curso hasta el 22 oct 2026 a las 20:00 Europe/Madrid.**
Leer también `docs/RENOVACION-VISUAL.md`: contiene las 50 tareas autorizadas,
el estado individual, capturas, verificaciones y el siguiente bloque. Primero
cartas/tablero, combate e interfaz; escenarios después. El usuario pidió publicar
el avance verificado el22oct a las16:41; después continuar localmente hasta20:00.

### Las 16 facciones

`fury` `arcane` `nature` `order` `shadow` `void` — las seis originales
`duna` `fimbul` `samsara` `jade` `olimpo` `sol` `bestiario` `plaga` `marea` `forja`

Cada una tiene su dosier en `docs/FACCION_*.md`: identidad visual, mecánica,
comandante y las 31 cartas con su descripción. **Son la fuente de la verdad
para el arte y el tono**; si algo del código contradice al dosier, suele ser
que el código tomó un atajo, y está anotado en el comentario.

### Segunda oleada: cinco facciones diseñadas, sin integrar (29 oct 2026)

Dosier completo con las 31 cartas y los prompts de arte, **pero nada de esto
está en el motor todavía** y no hay que integrarlo sin que el usuario lo pida.
Van en el orden que él fijó:

| Facción | Dosier | Mecánicas propias | Arte |
| --- | --- | --- | --- |
| Inmortales | `FACCION_INMORTALES.md` | **Relevo**: al morir vuelve ya, misma casilla, stats base, una vez | 3 de 32 |
| Goblins | `FACCION_GOBLINS.md` | **Chispa** (moneda donde las dos caras sirven) y **Petardazo** | — |
| Tercios | `FACCION_TERCIOS.md` | **Formación** (+1/+2 con 2 aliadas adyacentes) y **Descarga** | — |
| Circo | `FACCION_CIRCO.md` | **Acrobacia** (atraviesa casillas ocupadas) y **Público** | — |
| Kalevala | `FACCION_KALEVALA.md` | **Runo** (contadores que no se gastan) y **Canto** (hunde, no mata) | — |

Dos cosas que afectan al equilibrio general y conviene tener presentes antes de
implementarlas:

- **Canto, de Kalevala, es el primer antídoto de Relevo y de Samsara.** Hundir
  no es matar, así que no dispara nada de lo que se activa al morir. Si se
  implementa, hay que revisar el banco de pruebas: Samsara está arriba del 70 %
  en parte porque nadie la castiga.
- **Formación, de Tercios, premia apelotonarse**, que es lo contrario de lo que
  enseña el resto del juego. Cualquier daño de área la castiga mucho, así que su
  balance dependerá de cuánto daño de área haya en el meta.

Cada dosier lleva su propia nota técnica de implementación en la sección de
mecánicas.

**Si vas a escribir el dosier de una facción nueva, lee antes
`docs/GUIA-PROMPTS-ARTE.md`.** Son las once reglas para escribir los prompts de
arte, y cada una está ahí porque una tanda de ilustraciones se fue a la basura:
la dirección artística no viaja si no la escribes dentro del prompt, Gemini
ignora las instrucciones de cámara, y una facción histórica sin bestias ni
colosos no se sostiene al lado de Bestiario.

### Los 12 escenarios y quién juega en cada uno

| Escenario | Archivo | Suelo | Facciones |
| --- | --- | --- | --- |
| Aether Citadel | `AetherCitadel.tsx` | `stone` | Arcano, Orden, Olimpo |
| Santuario de las Runas | `RunicSanctuary.tsx` * | `moss` | Sombra, Vacío |
| Fragua de la Caldera | `CalderaScenario.tsx` | `basalt` | Furia |
| Necrópolis de Duna | `DunaNecropolis.tsx` | `sand` | Duna, Plaga |
| Fiordo de Fimbul | `FimbulFjord.tsx` | `ice` | Fimbul |
| Claro del Bosque | `VerdantGrove.tsx` | `forest` | Naturaleza |
| Rompiente de Nerith | `TidalShore.tsx` | `tide` | Marea |
| Patio del Gremio | `ForgeYard.tsx` | `forge` | Forja |
| Corte de Jade | `JadeCourt.tsx` | `glaze` | Jade |
| Escalinata de la Rueda | `WheelGhat.tsx` | `sandstone` | Samsara |
| Patio del Quinto Sol | `SolarCourt.tsx` | `stone` | Quinto Sol |
| Garganta del Bestiario | `BestiaryRavine.tsx` | `forest` | Bestiario |

\* `SanctuaryScenario.tsx` es solo un envoltorio de una línea sobre
`RunicSanctuary.tsx`. No es código muerto, pero tampoco hace nada: si tocas ese
escenario, el contenido está en el segundo.

Ya **no queda ningún escenario con tres facciones** salvo la Ciudadela, y esas
tres (Arcano, Orden, Olimpo) comparten estética grecolatina a propósito.

---

## 2. Arquitectura en cuatro líneas

- `src/game/` — el motor. Puro, sin React ni Three.js. Estado inmutable
  (`MatchState`), un despachador `applyAction`, y una cola de `AnimationEvent`
  que la interfaz consume después. **Las animaciones nunca deciden reglas.**
- `src/battle/` — el render 3D. `Board3D.tsx` es el orquestador; los escenarios
  van en `scenarios/`, las texturas procedurales en `textures.ts`, los
  obstáculos en `terrain/TerrainMarks.tsx`.
- `src/store/` — Zustand con `persist`. Preferencias y estado de partida.
- `src/pages/`, `src/components/` — interfaz.

Los materiales del escenario usan texturas **procedurales**, dibujadas con Canvas 2D en
`textures.ts`, `materials/` y los auxiliares de escenarios, cacheadas por clave.
Los materiales nuevos se dibujan con código. Las vistas panorámicas originales
generadas con `imagegen` se documentan aparte en `docs/arte-escenarios.md`;
los maestros privados se conservan y el juego consume WebP optimizado.

---

## 3. Lo que cuesta una tarde si no lo sabes

Esta sección es la más valiosa del documento. Todo lo de aquí se descubrió
rompiendo algo.

### 3.1 La cámara: el error que he cometido CUATRO veces

**Desde la renovación del 22 oct:** el lienzo llega bajo los paneles mediante
`--scene-bleed`, mientras el cálculo de encuadre conserva el ancho seguro.
Recoger la mano o quedarse sin cartas también amplía el alto del campo.
`ResponsiveCamera` ajusta distancia/proyección al tamaño efectivo; las cifras
siguientes explican la dirección de vista, pero no sustituyen medir la cámara
real del estado que se esté revisando. No colocar decorado solo a ojo.

La cámara está en `z = 8,8`, mira **37° en picado**, y deja tan poco cielo que
en la práctica **no se ve ninguno**. Consecuencias:

- **El borde superior del cuadro cae en el suelo alrededor de `z = -11`.**
  Todo lo que esté más lejos se dibuja entero fuera de cuadro.
- **Lo alto y lejano NO CABE.** Un edificio de 7 m a 26 de fondo es invisible.
  El decorado que se ve de verdad está **entre 6 y 12 de fondo y por debajo de
  unos 4 de alto**.
- En horizontal el margen es `(8,8 + |z|) · 0,45` (semiángulo de unos 24°).
- **Estar por debajo del suelo no salva.** Lo que decide es el ángulo:
  `atan((y − 6,7) / profundidad)`, comparado con el borde superior que está
  alrededor de **−18,7°**. Un río 2,4 m por debajo del suelo pero a 19,5 de
  fondo daba −17,9° y quedaba fuera.

Víctimas de este error, por orden: el faro del Rompiente, el horno del Patio
del Gremio, el pabellón de la Corte de Jade y el ghat de la Escalinata. **Haz
la cuenta antes de colocar nada.**

### 3.2 Luz

- **Clave cálida ⇒ relleno frío**, y al revés. El sol calienta lo que ilumina;
  lo que queda en sombra lo alumbra el cielo, que es azul. Si pones los dos del
  mismo tono **y el material también lo es**, la escena entera sale de un color
  y no se distingue nada (me pasó en la Escalinata: arenisca rosada + luz
  cálida + niebla cálida = todo óxido).
- **El relleno plano debe ser ~⅓ de la clave**, no ⅔. Un `bumpMap` o un
  `roughnessMap` solo se nota si hay luz DIRECCIONAL que lo module.
- **El ángulo de la clave manda, por el coseno.** Sobre una superficie
  horizontal —el tablero lo es— llega la intensidad por el coseno del ángulo
  con la vertical. A 14° sobre el horizonte llega solo el **24 %** (eso dejó el
  Rompiente casi negro); a 32°, el 53 %. **La ventana buena es 30-45°.**
- **R3F aplica ACESFilmicToneMapping por defecto.** Pasarse de luz sobre
  materiales claros no recorta: DESATURA hacia el blanco y se lleva la textura.
  Con piedra o arena claras, el total (clave + relleno) no debería pasar
  de ~4,3.
- Las luces que proyectan sombra necesitan `shadow-camera-left/right/top/bottom`
  explícitos (el ±5 por defecto recorta) y `shadow-bias={-0.0006}`.

### 3.3 Materiales

- **Subir `metalness` sin mapa de entorno deja el material NEGRO.** Era el
  caso de las escenas antiguas. Ahora `MaterialEnvironment` captura tres
  paneles neutros propios una vez, sin HDR externo: los filetes de carta
  admiten metalness 0,6. Piedra y papel siguen en ≤ 0,05. No convertir todo
  en metal ni confundir ese entorno con reflejos de piezas en el suelo,
  que todavía están pendientes en la lista de renovación.
- **Los mapas de datos (rugosidad, normales) NO pueden ir en sRGB.**
  `finishTexture()` marca todo como `SRGBColorSpace`, que está bien para color
  pero no para datos. Sobrescribe con `NoColorSpace` después.
- `scale={[-1,1,1]}` **+** `side={BackSide}` en una cúpula de cielo se cancelan
  y la dejan invisible. Con `BackSide` basta.
- En una cúpula esférica **`v = 0` es el cénit y `v = 1` el NADIR**: el
  horizonte está en la MITAD de la textura. Puse un atardecer entre 0,82 y 1 y
  quedó enterrado bajo el mar.

### 3.4 Composición

- **Nunca plantes decorado en círculo completo alrededor del tablero.** La
  cámara mira desde z positivo, así que el arco cercano (`sin(ángulo) > 0,1`)
  cae ENTRE el jugador y el tablero. Pasó con los troncos del Claro (un tronco
  negro cruzaba media pantalla) y con los monolitos del Santuario.
- **El tablero es CUADRADO**: su media diagonal mide `3,68 × √2 = 5,20`. Un
  anillo de decorado tiene que ir por fuera de 5,20, no de 3,68.
- **Un objeto del lado por el que entra el sol se ve solo en sombra.** Si la
  clave viene de x negativo, lo que plantes en x negativo enseña a la cámara su
  cara oscura. Se resuelve moviéndolo, no subiendo luces.
- **La niebla tiene dos fallos simétricos y he cometido los dos**: demasiado
  cerca se traga el fondo y el sitio queda vacío; demasiado lejos deja el
  decorado FUERA de ella y, si además está a contraluz, se ve como un recorte
  negro. **La niebla tiene que empezar antes de donde está el decorado.**

### 3.5 Cómo verificar de verdad lo que se ve

Las capturas del panel del navegador salen a escala reducida y **no sirven**
para juzgar una escena. Lo que sí funciona:

- `canvas.toDataURL()` devuelve NEGRO (el `<Canvas>` va con
  `preserveDrawingBuffer: false`).
- **`gl.readPixels` dentro de un `requestAnimationFrame` SÍ funciona**: R3F
  registró su bucle antes, así que su render ya ocurrió y el búfer aún no se ha
  compuesto. Ojo: la fila 0 va ABAJO, hay que invertir la Y.
- Promediando por celdas en una rejilla (48×22) y mapeando cada celda a una
  letra por tono sale un **mapa ASCII de la escena** que sí se puede leer: dónde
  está cada cosa y de qué color. Es lo que destapó que el pabellón de Jade
  estaba fuera de cuadro.
- **Cuidado al interpretarlo**: la mitad rival del tablero queda MUY comprimida
  por la perspectiva (una banda fina arriba, no media pantalla). Yo la leí mal
  y estuve a punto de «arreglar» un tinte que funcionaba.
- Para estados transitorios (casillas chamuscadas, estados de pieza) el truco
  es inyectar el estado en `localStorage['cronicas-nexo-match']` y recargar.

---

## 4. Recetas

### 4.1 Añadir una facción

El sistema de tipos te guía en casi todo: añade el id a `FACTION_IDS`
(`src/game/types.ts`) y `tsc` va señalando los `Record<FactionId, X>` que
faltan. Los sitios:

`factions.ts` (definición + `FACTION_BY_ID`) · `schemas.ts` (coste de maná **y**
los efectos nuevos en la unión Zod) · `cardLabels.ts` · `FactionSigil.tsx`
(nombre + icono SVG) · `EventEffects.tsx` · `scenarioForFaction.ts` ·
`PlayPage.tsx` (3 cartas destacadas + descripción) · `cards.ts` (bloque de
cartas + `CARDS` + la guarda de recuento) · `decks.ts` (comandante + mazo +
`STARTER_DECKS`).

**Ojo con `schemas.ts`: `tsc` NO lo pilla.** Si olvidas registrar un efecto
nuevo en la unión Zod, el catálogo revienta en tiempo de ejecución al cargarse,
y todos los tests fallan a la vez con un error que no señala la causa.

**Recuentos que hay que subir a mano** (el CI los comprueba): `data.test.ts`
(nº de facciones, de cartas, de comandantes, lista literal de ids, tabla
`newFactionSets`), `alt-commanders.test.ts` (`soloCommanderFactions`),
`engine.test.ts` (`SOURCE_BY_FACTION`) y `balance-sim.test.ts`.

Un mazo son 50: 20 fuentes + 30 no-fuente. Cuadra la suma antes de correr los
tests o pierdes una vuelta.

### 4.2 Añadir un escenario

Tocar: `ScenarioId` (`store/preferences.ts`) · `TERRAIN_STYLE`, el `lazy()` y
la rama del switch (`battle/Board3D.tsx`) · `HOME`
(`battle/scenarioForFaction.ts`) · `SCENARIOS` (`pages/PlayPage.tsx`) ·
`MusicTheme` y `AMBIENCE` (`services/audio.ts`).

Si además lleva suelo propio: `BoardTileStyle` y los tres switches de
`textures.ts` (color, relieve, rugosidad), más `ZONE_TINTS_BY_STYLE`,
`NEXUS_STONE`, `BoardAtmosphere` y `Midline` en `Board3D.tsx`, `DRIFT` en
`BoardDrift.tsx` y `TERRAIN_LOOK` + las dos ramas de obstáculos en
`terrain/TerrainMarks.tsx`.

### 4.3 Editar `cards.ts`

Es un archivo enorme y los heredocs de shell se rompen con él. Escribe el
script de parcheo a un archivo temporal y ejecútalo con `python <ruta>`: evita
todos los problemas de comillas y acentos.

---

## 5. Audio

Cada escenario tiene su perfil en `AMBIENCE` (`services/audio.ts`) con **cuatro
capas**: `air` (lecho de ruido), `drone` (tono grave), `detail` (sucesos
sueltos) y `motif` (la música). Más `echo`, que es la reverberación propia del
sitio.

La música **no es un bucle a propósito**: es un paseo aleatorio por los grados
de una escala, en frases cortas separadas por silencios largos. Esto suena
debajo de una partida de media hora y una melodía cerrada se aprende a la
tercera vuelta. Lo que distingue un sitio de otro es el **modo**: frigio
dominante en la Caldera, pentatónica en la Corte de Jade, Bhairav en la
Escalinata.

**`echo.feedback` tiene que quedarse por debajo de 0,5**: por encima el eco se
suma a sí mismo y satura la mezcla.

El doble de audio para tests está en `src/test/fakeAudioContext.ts`. Si usas un
nodo de WebAudio que no esté ahí, los tests fallan (me pasó con `createDelay`).

---

## 6. Equilibrio

Hay un banco de pruebas en `src/game/balance-sim.test.ts`. **No forma parte del
gate**; se lanza a mano:

```bash
RUN_BALANCE=1 BALANCE_SEEDS=12 npx vitest run src/game/balance-sim.test.ts
```

Juega todos los cruces con la MISMA IA en los dos bandos y cada emparejamiento
en los dos asientos, así que las diferencias son del mazo.

### Último ranking (5 sep 2026, 2880 partidas)

Samsara 82 · Bestiario 80 · Olimpo 75 · Plaga 73 · Jade 71 · Orden 58 ·
Arcano 50 · Fimbul 48 · Furia 41 · Forja 40 · Vacío 40 · Naturaleza 39 ·
Sombra 31 · Duna 29 · Marea 28 · Quinto Sol 20

**El reparto está muy abierto**: cinco facciones por encima del 70 % y cinco por
debajo del 40 %. Es el problema de equilibrio más gordo que hay ahora mismo.

### Dos cosas que conviene no repetir

1. **Antes de tocar cartas, descarta un fallo de integración.** Los tests
   unitarios de los ayudantes no prueban que el efecto llegue a la partida. Una
   sonda que imprima el tablero real lo resuelve en minutos.
2. **Mira si la IA está gastando el arranque en estructuras.** Marea salió al
   16 % y lo que más subió la aguja (22 → 28 %) fue quitarle las dos estructuras
   del mazo: la IA gastaba los turnos 3 y 4 levantándolas mientras el rival
   desplegaba.

### Lo que NO hay que sobreajustar

Marea (28), Duna (29) y Quinto Sol (20) comparten diagnóstico: su valor es
**posicional o de recursos**, y la IA valora presencia y daño pero no
reposicionamiento ni pagar costes. Apretarlos más sería ajustar contra el
jugador equivocado. Necesitan que una persona los juegue.

Samsara (82) ya se dio por **techo estructural**: viene de su comandante y de
Renacer, no de una carta suelta, y el dueño del proyecto decidió no recortar
más la lista sin playtesting humano.

---

## 7. Lo que está pendiente

### Bloqueado, esperando al dueño del proyecto

- **Facción Enjambre — «La Corte de Quitina».** El dosier está
  (`docs/FACCION_ENJAMBRE.md` + PDF) y el arte ya está **renombrado** en
  `tools/art-inbox/enjambre-ilustraciones`: llegó como `exec-<uuid>.png`, sin
  metadatos y con la misma marca de tiempo en los 32 archivos, así que hubo que
  identificarlos mirándolos contra los prompts del dosier.

  Al hacerlo salieron tres cosas:

  1. **Faltan dos ilustraciones**: `enjambre-devorador` y `tejedora-abismal`.
     Hasta que existan, la facción no se puede dar de alta entera.
  2. **Dos imágenes eran versiones repetidas**, del retrato de la reina y de la
     fuente. Se han apartado como `vespira-madre-de-mil-alt.png` y
     `fuente-enjambre-alt.png` en vez de borrarlas; si se prefiere la otra
     versión, es intercambiar los nombres.
  3. **El dosier llama `plaga` a una de las cartas**, y ya hay una facción
     entera llamada Plaga. Técnicamente no choca (los ids de carta y los de
     facción son espacios distintos, y `plaga` está libre), pero se lee fatal.
     Conviene renombrarla al integrarla — `plaga-de-langostas` describe la
     ilustración mejor y evita el equívoco. Si se cambia, hay que cambiar
     también el nombre del archivo de arte.

### Decisiones firmes (no re-litigar)

- **Facción Anunna**: diseño y arte existen, pero fue **descartada**. No
  integrar sin que lo pidan.
- **PvP local**: aparcado explícitamente.
- **Inglés / i18n**: aparcado, «mucho mucho más adelante».
- **Escenario «Bastión de los Pilares»** (repo aparte): probado y rechazado.
- Todas las facciones abiertas desde el principio, sin progresión ni desbloqueos.

### Verificado solo a medias

Las capturas del panel salen pequeñas, así que de los escenarios nuevos está
confirmada la composición, el color y que nada tape el tablero, **pero el
detalle fino de las texturas no**. Y la música **nunca se ha oído**: está
verificada por estructura (tests) y por lectura del grafo de audio.

---

## 8. Ideas para seguir

No están ordenadas por prioridad, sino agrupadas. Son propuestas: conviene
contrastarlas con el dueño antes de meterse en las grandes.

### Visual — barato y con mucho retorno

1. **Sombras de contacto bajo las unidades.** Hay una textura
   (`contactShadowTexture`) ya hecha. Las piezas tienden a parecer flotando
   sobre la losa; una mancha suave bajo cada una las asienta.
2. **El tablero no reacciona al ciclo de la partida.** La luz es idéntica en el
   turno 1 y en el 30. Un desplazamiento lentísimo de la clave (el sol avanzando
   unos grados por turno) daría sensación de duración sin distraer.
3. **Las casillas amenazadas, de despliegue y válidas comparten vocabulario con
   los avisos de daño.** Vale la pena revisar que un jugador nuevo distinga de
   un vistazo qué es información y qué es decorado.
4. **Reflejo de las piezas en los suelos brillantes.** El Rompiente (roca
   mojada), la Corte (esmalte) y el Patio (acero) tienen rugosidad muy baja y se
   nota que les falta devolver algo. Sin `envMap` no hay reflejo real, pero una
   copia espejada y muy transparente de la pieza bajo la losa es barata.
5. **Los seis escenarios antiguos no tienen el nivel de los cuatro nuevos.**
   Ciudadela, Santuario, Caldera, Duna, Fiordo y Claro se hicieron antes de
   aprender lo de la sección 3. Revisarlos con esas reglas en la mano —sobre
   todo la del encuadre— probablemente destape decorado invisible.

### Visual — más grande

6. **Un escenario propio para las facciones que aún comparten.** Quedan Arcano,
   Orden y Olimpo juntos en la Ciudadela (coherente), pero Furia/Quinto Sol y
   Fimbul/Bestiario podrían separarse. Quinto Sol (mexica: obsidiana, sangre,
   cuenta de los días) es la que más chirría en la Caldera.
7. **Animación de las cartas al entrar en juego.** Ahora aparecen; podrían
   llegar.

### Jugabilidad

8. **El reparto de victorias está muy abierto** (sección 6). Es el problema más
   gordo. Pero ojo: buena parte se explica por límites de la IA, no de las
   cartas, así que lo primero es decidir si se arregla la IA o las listas.
9. **La IA no planifica a varios turnos vista.** Es la causa de que los mazos de
   control rindan por debajo. Mejorarla levantaría a Arcano, Marea, Duna y
   Quinto Sol de golpe, sin tocar una sola carta — probablemente el cambio con
   más efecto por línea escrita de todo el proyecto.
10. **La IA ya valora los hechizos de reposicionamiento** (21 oct 2026).
    Resaca Súbita, Canto de la Sirena, Marea Viva y Vorágine se simulan con
    `applyAction`: se compara material, intercambios habilitados y amenaza al
    Nexo en la siguiente respuesta rival, incluyendo mover antes de atacar.
    Conserva empujes inútiles y evita atracciones peligrosas. Se corrigió
    además la integración de `push-target`: faltaba en `spellNeedsPiece`, por
    lo que Resaca y Canto se podían gastar sin objetivo y sin mover nada.
    Las pruebas de `ai-positioning.test.ts` cubren los efectos reales en ambos
    asientos, inmunidad, bloqueo, remate, atracción y aturdimiento.
    **Pendiente:** valorar el empuje de ataques y despliegues, planear varios
    turnos y medir de nuevo el balance. La amenaza prevista es conservadora:
    prueba cada atacante por separado, sin combinaciones ni mano rival.
11. **`Esqueleto Guerrero`** sigue sin arreglar a propósito: resucitar es una
    acción de jugador con coste y UI propia, una feature de verdad y no un
    bugfix. No la emprendas sin que lo pidan.
12. **Las partidas duran mucho** (media de 55 turnos en simulación, mediana 47).
    Merece la pena mirar si eso es lo que se quiere.

### Mantenimiento

13. **`Board3D.tsx` ha vuelto a crecer.** Los obstáculos ya se extrajeron a
    `terrain/`; los tintes, la atmósfera y la costura del mediocampo podrían
    seguir el mismo camino.
14. **`SanctuaryScenario.tsx`** es un envoltorio de una línea. O se le da
    contenido o se elimina y se usa `RunicSanctuary` directamente.
