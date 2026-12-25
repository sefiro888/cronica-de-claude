# Encargo para Codex — 24 de diciembre de 2026

Trabajas en **esta carpeta** (`Desktop\Cronicas-Nexo-CODEX`), que es una copia
aparte del juego. Claude sigue a la vez en
`Desktop\Cronicas-Nexo-copia-2026-12-08`. Después Claude unirá tu rama al
proyecto. Para que eso salga limpio, cada uno toca solo lo suyo.

Lee antes [AGENTS.md](../AGENTS.md) y
[GUIA-PROMPTS-ARTE.md](GUIA-PROMPTS-ARTE.md).

## Reglas de convivencia

1. **Rama**: `codex/arte-y-escenarios`. Ya estás en ella. No cambies a `main`.
2. **No se sube nada** (`git push` está desactivado aquí a propósito). Haz
   commits pequeños, en español, que cuenten el porqué.
3. **Archivos que NO se tocan** porque Claude trabaja en ellos:
   - `src/game/**`, `src/pages/**`, `src/multiplayer/**`, `src/store/**`, salvo
     lo que un bloque diga expresamente (por ejemplo, pruebas nuevas);
   - `docs/ESTADO-Y-SIGUIENTE.md` y `docs/PLAN-DE-ACCION-UNICO-2026-12-23.md`.
4. **Tu registro** es [REGISTRO-CODEX.md](REGISTRO-CODEX.md). Apunta ahí, al
   terminar cada bloque: qué has hecho, qué has probado y qué queda. Claude lo
   pasará al registro común al unirlo.
5. **Puertos**: Claude usa el 4173 y el 4201. Usa tú el **4310** y el **4320**:
   - `npm run dev -- --port 4310`
   - `E2E_PORT=4320 npx playwright test …` (en PowerShell:
     `$env:E2E_PORT=4320; npx playwright test …`)

   Con el 4173 estarías probando la copia de Claude sin darte cuenta.
6. **Solo PC.** Nada de móvil. Tamaños: 1920×1080, 1366×768 y 975×810, que es la
   ventana del propietario.
7. Todo en español. Nada de personajes, marcas ni mecánicas de otros juegos. No
   propongas la facción Enjambre (descartada) ni retoques de cartas por
   equilibrio (aparcado).
8. Si algo es ambiguo, elige lo más prudente, apúntalo en tu registro y sigue.

9. **No pares entre bloques ni preguntes.** Al acabar uno, commit, registro y al
   siguiente. Si uno se atasca, apunta el motivo y pasa al otro.
10. **Antes de cada bloque** trae lo último de Claude: `git fetch proyecto` y
    `git merge proyecto/main`. Si hay conflicto en un archivo que no es tuyo,
    vale la versión de Claude.

## Lista de trabajo

| # | Bloque | Tipo |
| --- | --- | --- |
| 1 | Láminas nuevas de las seis facciones fundadoras | arte |
| 2 | 744 cartas de 16 facciones, probadas desde su texto | código |
| 3 | Escenarios: capturas de vigilancia y tablero más ligero | código |
| 4 | Caza de fallos con miles de partidas | código |
| 5 | Retrato de un segundo comandante para 19 facciones | arte |
| 6 | Batería de navegador completa y al día | pruebas |
| 7 | Peso y velocidad de carga | código |
| 8 | Música propia, tres pruebas | sonido |
| 9 | Textos en inglés | textos |
| 10 | Guías técnicas al día | documentos |
| 11 | Ronda continua | todo |

Cada bloque vale por sí solo: si se acaban los tokens a mitad, lo terminado se
aprovecha igual. Si no puedes generar imágenes en esta sesión, empieza por el 2.

---

## Bloque 1 · Láminas nuevas para las seis facciones fundadoras (lo principal)

**El problema.** 6 comandantes y 63 cartas de Furia, Arcano, Naturaleza, Orden,
Sombra y Vacío siguen con su primer dibujo: 480 × 480, cuando las demás
facciones están a 1024 × 1536. Se ven borrosas al ampliarlas, y varias no pintan
lo que dice la carta. Todas juntas, con su nombre:
[antes.webp](arte-conceptual/fundadoras/antes.webp).

**No pintan lo suyo** (empieza por estas, después de los comandantes):

| Carta | Lo que se ve ahora | Lo que debe verse |
| --- | --- | --- |
| `archivo-viviente` | un búho | archivista hecho de libros abiertos y constelaciones |
| `altar-combustion` | un demonio | un altar de piedra negra con una llama contenida |
| `ariete-volcanico` | un robot | una máquina de asedio golpeando una puerta |
| `pacto-ascuas` | un caballo | dos manos con guanteletes sobre un brasero |
| `temblor-rojo` | un castillo | una fortaleza partida por una falla de magma |
| `lancera-magma` | un caballero con escudo | una lancera ágil cruzando un puente sobre lava |
| `niebla-espejada` | un castillo helado | lago con niebla y reflejos que miran mal |
| `duelista-prisma` | un mago con bastón | duelista que parte un rayo con una hoja de cristal |
| `fuente-naturaleza` | la misma imagen que `arboleda-sagrada` | manantial entre raíces, sin árbol protagonista |
| `fuente-vacio` | la misma imagen que `paradoja-vacio` | umbral roto del que mana energía violeta |

`docs/art-direction.md`, en «Prompts específicos de producción», describe una a
una las cartas de Furia y Arcano, y en «Lenguaje de facción» está la paleta de
las seis. Donde diga proporción 10:7 no hagas caso: es antigua. **Vale 2:3
vertical, mínimo 1024 × 1536.**

**Comandantes** (mismo personaje, reconocible; mejor pintado y de cuerpo entero):
`kaela-corazon-caldera`, `oriel-custodio-septima-runa`,
`verdania-guardiana-raices`, `asterin-protector-luz`, `malachar-reidor-sombra`,
`nyxaris-heraldo-vacio`.

**Cartas**, con su nombre de archivo exacto:

```text
FURIA (10)
altar-combustion  ariete-volcanico  dragon-caldera  fenix-pavesa  fuente-furia
gigante-magma  lancera-magma  pacto-ascuas  sabueso-brasa  temblor-rojo

ARCANO (15)
archivo-viviente  centinela-cristal  cometa-arcano  congelacion-rapida
convergencia-astral  destello-runico  dragon-escarcha  duelista-prisma
eco-cronomante  fuente-arcana  golem-azur  niebla-espejada  prision-glacial
tejedora-escarcha  torre-horizonte

NATURALEZA (14)
aliento-primavera  arboleda-sagrada  centauro-cazador  ciervo-sagrado
crecimiento-salvaje  driada-manantial  elfo-ancestral  fuente-naturaleza
guardian-robledal  jabali-embestida  lobo-salvaje  muralla-zarzas  oso-forestal
savia-restauradora

ORDEN (8)
aguila-celestial  angel-celestial  clerigo-luz  fuente-orden  grifo-orden
juicio-divino  paladin-glorioso  pegaso-celestial

SOMBRA (8)
espectro-siniestro  esqueleto-guerrero  fuente-sombra  maldicion-sombra
murcielago-sombra  nigromante-oscuro  pesadilla-mortal  vampiro-siniestro

VACÍO (8)
aniquilacion-vacio  basilisco-caos  devorador-entropico  fuente-vacio
horror-abisal  leviatan-abismal  paradoja-vacio  quimera-caos
```

**Qué tiene que cumplir cada lámina**

- Se entiende qué carta es sin leer el nombre. Lee su texto y su frase en
  `src/game/cards.ts` (leer sí, editar no).
- **La carta recorta el cuadrado central** de la lámina (de los 1536 de alto, se
  ven los 1024 de en medio). Cara, manos, arma y foco van ahí dentro. Arriba y
  abajo, solo ambiente.
- Sin texto, firma, marco ni letreros.
- No repitas encuadre ni decorado entre cartas seguidas (reglas 5 y 8 ter de la
  guía). Ya hay demasiadas figuras de pie en el centro.
- Paleta de su facción, con sombras de color y luz con intención.

**Cómo se instala**

1. Guarda el PNG original en `tools/art-inbox/<id>.png` (no se versiona).
2. `python tools/import_art.py` crea `art/<id>.webp` (640 × 640) y
   `art-full/<id>.webp`.
3. Ese guion **pisa el SVG** de respaldo con uno liso. Recupera los de siempre:
   `git checkout -- "public/assets/cards/art/*.svg"`
4. `python tools/arte/miniaturas.py` rehace las miniaturas que cambiaron.
5. Vacía `tools/art-inbox` moviendo los PNG a `tools/art-inbox/hechas/`; si no,
   la siguiente pasada los importa otra vez.
6. Quita de `COMMANDERS_WITHOUT_FULL_ART` (`src/utils/commanderArt.ts`) a los
   comandantes que ya tengan lámina grande, y a `dragon-caldera` y
   `archivo-viviente` de `LEGENDS_WITHOUT_FULL_ART`
   (`src/pages/album/legendArt.ts`). Las pruebas fallan si no coinciden.
7. Ajusta el recorte de cara de los seis comandantes en
   `tools/pinturas/caras.py`, ejecútalo y conserva **solo** las seis caras
   nuevas (`git checkout` del resto de `public/assets/commanders`).
8. Monta `docs/arte-conceptual/fundadoras/antes-y-despues.webp` para que el
   propietario las vea de un vistazo y diga cuáles no le gustan.

**Pruebas del bloque**: `npm run lint`, `npx vitest run`, `npm run build`, y
mirar en el navegador la Galería, la ficha ampliada y una partida.

---

## Bloque 2 · 744 cartas de 16 facciones, probadas desde su texto

**Por qué.** El propietario pidió revisar que las cartas hacen lo que dicen.
Claude lo ha hecho con las facciones nuevas y salieron decenas de fallos que
ninguna prueba veía: efectos que actuaban a destiempo, cartas que elegían solas,
cifras distintas de las impresas. Estas 16 aún no se han mirado así:

| Facciones | Cartas |
| --- | --- |
| `fury`, `arcane` | 41 cada una |
| `nature`, `order`, `shadow`, `void` | 38 cada una |
| `duna`, `fimbul`, `samsara`, `jade`, `olimpo`, `sol`, `bestiario`, `plaga`, `marea`, `forja` | 51 cada una |

**Cómo**

- Un archivo nuevo por facción: `src/game/<faccion>-cartas.test.ts`. Usa la mesa
  de `src/game/cardTestKit.ts` y toma de modelo `kalevala-cartas.test.ts` y
  `colosos-cartas.test.ts`. Si te falta una utilidad, ponla dentro de tu prueba.
- **Escribe la prueba leyendo el texto de la carta, antes de mirar el código.**
  Si copias lo que hace el motor, la prueba sale verde y el fallo sigue ahí.
- Todas las cartas con texto, el comandante (pasiva y poder) y los casos feos:
  sin objetivo, tablero lleno, objetivo que muere a mitad, dos copias en mesa,
  carta silenciada, efecto del rival en tu turno.
- Regla de lectura del juego: «una unidad enemiga» la **elige** el jugador; «la
  de más Ataque» es automático.

**Cuando una carta no hace lo que dice, no arregles el motor** (lo está tocando
Claude). Déjala así:

1. la prueba correcta marcada con `it.fails(…)`: la batería sigue en verde y,
   cuando Claude lo corrija, avisará sola;
2. una fila en `docs/HALLAZGOS-CODEX.md`: carta, qué dice, qué hace, cómo se
   repite y dónde crees que está la causa (`archivo:línea`).

Un commit por facción. **Pruebas**: `npm run lint` y `npx vitest run`.

---

## Bloque 3 · Escenarios: tablero más ligero y capturas de vigilancia

1. **Capturas de referencia por escenario** (tarea F93). Una prueba nueva,
   `e2e/escenarios-referencia.spec.ts`, que saque los 28 escenarios con semilla
   fija, movimiento reducido y sin interfaz, y avise si alguno cambia de aspecto
   sin querer. Solo bajo demanda, como `e2e/scenario-shots.spec.ts`: cada tarjeta
   gráfica pinta distinto y en GitHub fallaría siempre.
2. **Losas del tablero más ligeras** (tarea 9.1). Entre 70 y 96 de las 240–300
   llamadas de dibujo son losas. Agrúpalas, midiendo con
   `RUN_DRAWCALLS=1` y `e2e/medir-llamadas.spec.ts`.
   - **Condición**: con las capturas del punto 1, antes y después tienen que
     verse iguales, también al resaltar casillas, elegir y desplegar.
   - Si no se consigue idéntico, se deja como está y se apunta el motivo. No es
     una tarea obligatoria.
   - Aquí sí puedes tocar `src/battle/Board3D.tsx`, solo la parte de las
     casillas.

**Pruebas del bloque**: las del bloque 1 más `E2E_PORT=4320 npx playwright test`
con `battle-ui`, `obstacles`, `new-faction-routes`, `scenery-renewal`,
`drag-and-drop` y `stacked-pieces`.

---

## Bloque 4 · Caza de fallos con miles de partidas

Claude tiene un guion suelto que juega partidas IA contra IA y busca estados
imposibles. Te lo dejo tal cual en `tools/pruebas/caza-original.txt`.

1. Conviértelo en una herramienta fija: `node tools/pruebas/caza.mjs --partidas
   2000 --semilla 1 --facciones todas`, en varios procesos a la vez (deja libre
   la mitad de los núcleos: el propietario juega en este equipo).
2. Tras **cada** jugada comprueba, como mínimo: ninguna Vida por encima de su
   máximo ni pieza viva con 0; ninguna casilla con dos piezas; ninguna carta
   perdida o duplicada; nada fuera del tablero; Esencia nunca negativa; ninguna
   elección pendiente sin opciones; que la partida acabe; que la misma semilla dé
   la misma partida; que la vista del invitado no revele la mano del rival.
3. Lánzala con las 28 facciones cruzadas y con cada regla opcional de
   `src/game/optionalRules.ts`.
4. Cada fallo, a `docs/HALLAZGOS-CODEX.md` con su semilla y la jugada exacta, y
   reducido a una prueba `it.fails` en `src/game/caza-hallazgos.test.ts`.

---

## Bloque 5 · Retratos de un segundo comandante para 19 facciones

Nueve facciones ya tienen dos líderes. A estas 19 les falta el retrato del
segundo: Duna, Fímbul, Samsara, Jade, Olimpo, Quinto Sol, Bestiario, Plaga,
Marea, Forja, Goblins, Tercios, Kalevala, Hongos, Enanos, Minotauros, Colosos,
Campeones del Alba y Proscritos del Grillete.

- Son **propuestas**: no se conectan al juego. El propietario elige y Claude
  programa sus reglas.
- Lámina de 1024 × 1536 en
  `docs/arte-conceptual/segundos-comandantes/<id>.webp`, con la cara y las manos
  en el cuadrado central.
- Que no se parezca al primero: otra edad, otro oficio, otra silueta. Mira el
  actual en `public/assets/cards/art-full/` (o `art/`) y su texto en
  `src/game/decks.ts`.
- Personajes inventados. Los que salgan de una mitología, con criterio y sin
  repetir figuras que ya sean carta.
- En `docs/arte-conceptual/segundos-comandantes/README.md`, por cada uno:
  nombre, título, tres líneas de historia y una **idea** de pasiva y poder
  distinta a la del primero. Sin números cerrados.

---

## Bloque 6 · Batería de navegador completa y al día

Hay unas cien pruebas en `e2e/`. Pocas veces se pasan todas y algunas esperan
cosas que ya no son así.

1. Pásala entera (`E2E_PORT=4320`), en tandas.
2. Separa cada fallo: **prueba anticuada** (corrígela para que compruebe lo mismo
   con la regla de hoy; nunca bajes la exigencia para que pase) o **fallo del
   juego** (a `docs/HALLAZGOS-CODEX.md`, con captura).
3. Quita lo que falla a veces: esperas a ciegas (`waitForTimeout`) por esperas a
   algo concreto.
4. Apunta en tu registro cuánto tarda antes y después.

---

## Bloque 7 · Peso y velocidad de carga

1. **Mide primero**, con `npm run build` y `npm run preview -- --port 4310`: qué
   descarga la primera visita, cuánto tarda la portada y cuánto entrar en una
   batalla. Guarda las cifras.
2. **Archivos que no usa nadie** en `public/` (6.256) y guiones muertos en
   `tools/`: haz la lista en `docs/PESO-CODEX.md` con su tamaño y cómo lo has
   comprobado. **No borres nada**: muchas rutas se montan con el nombre de la
   carta y un buscador no las ve.
3. **Reparto del código** (`vite.config.ts` e importaciones diferidas): que la
   portada no cargue el motor 3D ni los datos que no necesita. Solo cambios que
   se noten al medir; anota antes y después.
4. Imágenes demasiado pesadas para el tamaño al que se ven: propón, con cifras.

---

## Bloque 8 · Música propia, tres pruebas

Cada facción suena hoy con síntesis en directo
(`src/services/factionTimbres.ts`). No hay música grabada libre que encaje.

- Compón y genera **por código** tres temas de batalla de 60–90 s que se repitan
  sin corte: Orcos, Kalevala y Marea. Original, sin melodías ni muestras ajenas.
- El guion en `tools/audio/temas/` y el resultado en
  `docs/audio-propuestas/<faccion>.ogg`, a −18 LUFS más o menos, para que no
  tape los efectos.
- **No lo conectes al juego.** El propietario los escucha y decide si seguir.

---

## Bloque 9 · Inglés, solo los textos

El juego tendrá inglés **como opción**; el español sigue siendo el principal.

- Solo datos nuevos: `src/i18n/en/cartas/<faccion>.json`, con
  `{ "<card-id>": { "es": { …textos actuales }, "en": { …traducción } } }`.
  Guardar el español al lado permite saber después qué textos han cambiado:
  Claude está corrigiendo algunos ahora mismo.
- Una sola palabra inglesa por palabra clave. Decídelas primero en
  `src/i18n/en/glosario.json`, a partir de `src/components/GlossaryText.tsx`.
- **No conectes nada** a la interfaz. Eso lo hará Claude al unirlo.

---

## Bloque 10 · Guías técnicas al día

`ARCHITECTURE.md`, `ANIMATION_SYSTEM.md`, `CARD_DATA_GUIDE.md`,
`SCENARIO_GUIDE.md`, `GAME_RULES.md` y `README.md` son del verano y el juego ha
cambiado mucho (28 facciones, elecciones en el tablero, mano nueva de diez,
mazos híbridos, multijugador con Supabase). Reescríbelas mirando el código de
hoy, cortas y con enlaces a los archivos. Las reglas del juego, tal como están en
`docs/game-design.md` y en el motor. No toques los documentos de estado.

---

## Bloque 11 · Ronda continua (cuando todo lo demás esté hecho)

Repite hasta que se acaben los tokens, una facción cada vez:

1. Juega una partida entera en el navegador con ella a 975×810 y a 1920×1080.
2. Apunta en `docs/HALLAZGOS-CODEX.md` todo lo que un jugador notaría raro:
   textos que no se entienden, algo tapado, una animación que no cuadra con lo
   que ha pasado, una espera larga.
3. Si el arreglo está en `src/battle/scenarios`, `ground`, `terrain` o
   `materials`, hazlo tú, con captura de antes y después. Si no, déjalo apuntado.

---

## Al terminar

Deja todo en commits, el árbol limpio (`git status`), y al día tu registro y
`docs/HALLAZGOS-CODEX.md`. El propietario le dirá a Claude que una la rama:
Claude revisa el trabajo, arregla en el motor lo que hayas encontrado y lo
publica.
