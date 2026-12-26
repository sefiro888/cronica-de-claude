# Facción nueva · LA ERA DE LOS COLOSOS — «Antes de que cayera la estrella»

Dinosaurios y otras criaturas prehistóricas. Este dosier conserva el núcleo
mesozoico: identidad, mecánicas propias, comandante, **31 cartas** y 2 fichas,
cada una con su prompt de arte. La ampliación de doce criaturas de otras eras,
aprobada después, está en `docs/COLOSOS-AMPLIACION-ERAS.md`.

---

## 0. CÓMO GENERAR EL ARTE

Lee `docs/GUIA-PROMPTS-ARTE.md` si no lo has hecho.

### Qué generador usar

**ChatGPT.** Gemini se atasca en gris y plano medio e ignora las instrucciones
de cámara; está comprobado con Inmortales. Gemini queda para los vídeos.

### Instrucción permanente — pégala UNA VEZ al empezar la conversación

Los prompts terminan en «Paleta Colosos» y eso no significa nada si no has
pegado esto antes.

> A partir de ahora voy a pedirte una serie de ilustraciones para cartas de un
> juego de fantasía táctico. Todas comparten esta dirección artística y **no
> quiero que la cambies entre una y otra**. Cuando yo escriba «Paleta Colosos»
> me refiero a todo esto:
>
> **Las criaturas**: dinosaurios y animales del Mesozoico tal como los entiende
> la **paleontología actual**, no como en las películas antiguas. Los
> terópodos pequeños y los raptores van **cubiertos de plumas**, del tamaño de
> un pavo o un lobo, nunca de un hombre. Los grandes llevan piel con escamas
> de distinto tamaño, pliegues y **patrones de color**: bandas, motas,
> crestas rojas, nunca un gris verdoso liso de lagartija. Anatomía creíble,
> músculo y peso. **Ningún ser humano, herramienta ni construcción** en
> ninguna imagen.
>
> **Color**: base en **verde helecho húmedo** y ocre de barro; luz **ámbar
> dorada** de sol bajo; sombras en **verde azulado profundo**, nunca grises;
> acento en el **rojo de las crestas** y el dorado del ámbar.
>
> **Luz**: casi siempre **amanecer o atardecer**, con el sol muy bajo
> atravesando bruma húmeda y dejando rayos entre helechos y coníferas. Algunas
> cartas (las que lo dicen) van de noche con luna o con tormenta y relámpagos.
> Nunca mediodía.
>
> **Aire**: siempre hay algo flotando: bruma, polen y esporas iluminados por
> detrás, gotas de lluvia, salpicaduras, polvo levantado por pisadas.
>
> **Tono**: **majestuoso y salvaje**, como un documental épico de naturaleza.
> Asombro primero, peligro después. Nunca monstruos de película de terror,
> nunca dibujos infantiles ni simpáticos.
>
> **Acabado**: pictórico y realista, como el mejor paleoarte de museo llevado
> a una escena de cine.
>
> **Prohibido**: el aspecto de los dinosaurios de franquicias de cine
> conocidas — raptores escamosos sin plumas del tamaño de una persona, el
> tiranosaurio de película. Nada de volcanes en erupción ni lava. Nada de
> dragones ni bestias fantásticas. Nada de hielo ni nieve. Nada de mar abierto
> como protagonista: el agua es de laguna, ciénaga, río u orilla. Nada de
> texto ni letras en la imagen.
>
> **Un detalle que se repite**: en las cartas que lo pidan, en el cielo hay
> **una estrella fugaz**, un punto brillante con una estela corta, como si
> algo se acercara. Debe ser discreto, nunca el centro de la imagen, salvo
> donde el prompt diga lo contrario.
>
> Composición **cinematográfica en formato vertical 2:3**, mínimo 1024 × 1536.
> Arte de carta de fantasía.
>
> **Muy importante — el nombre de cada imagen.** Cada prompt que te pase
> empieza por «ARCHIVO: nombre». Antes de generar la imagen, escribe en una
> línea aparte, exactamente: **Guárdala como: nombre.png**. Si puedes darme la
> imagen como archivo descargable, ponle ese nombre exacto.

### Cómo se nombran los archivos

**Cada imagen se guarda con el identificador de su carta, tal cual.** Por eso
cada prompt empieza por `ARCHIVO:` con ese identificador:

```
turia-la-madre-de-la-manada.png
pelecanimimo-de-las-hoyas.png
fuente-colosos.png
```

Minúsculas, guiones, sin acentos, sin numeración. Al descargar desde ChatGPT
la imagen llega con un nombre genérico: **renómbrala en el momento**, antes de
generar la siguiente, copiando el nombre que ChatGPT ha escrito encima.

Guarda todas en `tools/art-inbox/colosos-ilustraciones/`. Al terminar,
comprueba que no falta ni sobra ninguna:

```bash
python tools/comprobar-arte-faccion.py docs/FACCION_COLOSOS.md tools/art-inbox/colosos-ilustraciones
```

La lista completa de nombres está al final del documento.

### Ya ilustradas — NO repetir

Las 34 ilustraciones del núcleo (31 cartas, comandante y 2 fichas) tienen una
primera versión en `docs/arte-conceptual/colosos/`, con los nombres `ARCHIVO`
de este dosier. Son arte conceptual generado y revisado en cuanto a inventario,
formato e integridad de archivos; **todavía no son cartas integradas en el
juego**. La primera versión de Hatzegopteryx se conserva en
`docs/arte-conceptual/colosos/alternativas/`; la versión principal se corrigió
para mostrar el pterosaurio con alas membranosas.

Hay otras doce ilustraciones de criaturas de distintas eras y tres variantes
feroces de depredadores existentes. Su inventario y propósito están en
`docs/COLOSOS-AMPLIACION-ERAS.md`; las versiones originales siguen intactas.

El inventario se verificó directamente porque el script
`tools/comprobar-arte-faccion.py` citado arriba aún no existe en este
repositorio. Antes de publicar las cartas, revisar el arte en contexto y
decidir si alguna escena necesita otra pasada.

---

## 1. Por qué esta facción y en qué se diferencia

Ninguna de las diecinueve facciones es prehistórica. Bestiario son bestias de
mito; aquí no hay nada inventado: todo lo que sale existió.

Pero no entra por el tema, sino por la regla: **es la única facción que es un
ecosistema**. Sus cartas no son un ejército, sino una **cadena alimentaria**.
Los herbívoros aguantan, los cazadores acosan y los superdepredadores crecen…
pero tienen hambre, y si no encuentran presa en el bando rival se comen a la
suya. Jugarla es mantener ese equilibrio.

Y tiene un final escrito: **la estrella que cae**. La facción puede provocar la
Extinción, que arrasa con todo lo grande del tablero, también lo suyo, y deja
vivo lo pequeño. Es la historia real del Mesozoico convertida en jugada.

### Identidad visual

| Uso | Color |
| --- | --- |
| Base (helecho, barro) | `#3f5a2e`, `#5b4a33` |
| Luz (sol bajo, ámbar) | `#f0b45a`, `#ffd98a` |
| Sombra (bruma, agua quieta) | `#16302e`, `#1d3b44` |
| Acento (cresta, resina) | `#b8321f`, `#d99a2b` |

**Materiales**: piel escamosa con patrones, plumas, cáscara de huevo, barro,
helecho, resina, agua quieta de laguna.

**Formas**: lo enorme frente a lo diminuto. Patas como columnas, cuellos que
se pierden entre la bruma, y a sus pies criaturas pequeñas. La escala es la
emoción de esta facción: muchas cartas tienen que enseñar algo pequeño junto a
algo gigantesco.

**El truco narrativo de esta facción**: **la estrella que se acerca**. En
varias cartas hay un punto brillante en el cielo con una estela corta. Si se
ordenan por rareza, la estrella es cada vez más grande, hasta que en
`la-estrella-que-cae` ocupa medio cielo. Cuenta la mecánica de la Extinción
sin explicarla. Como segundo guiño, en algunas cartas hay **un mamífero
pequeño escondido** mirando: los que sobrevivirán.

**El toque propio**: varios de los dinosaurios son **de la península
ibérica**, hallados en Cuenca, Teruel, Burgos, La Rioja y Lleida. Nadie los usa
y dan a la facción una identidad que no tiene ningún otro juego.

**Cuidado con Bestiario**: aquí no hay nada mitológico. Si una criatura parece
un dragón o tiene algo imposible, está mal.

**Cuidado con Furia**: Furia es volcánica. Nada de lava ni volcanes, ni
siquiera de fondo. El fuego del cielo es la estrella, no la tierra.

**Cuidado con Marea**: la ampliación incluye fauna marina, pero su juego debe
seguir la cadena alimentaria de Colosos. No debe copiar mareas, empujes ni
otras reglas acuáticas de Marea.

**Cuidado con el cine**: raptores emplumados y anatomía propia. La ampliación
incluye un T. rex histórico por petición del propietario, con imagen original
y sin copiar la representación de ninguna franquicia.

---

## 2. Las mecánicas propias

### LA CADENA

Cada unidad pertenece a un eslabón, que se indica en su tipo.

> **Herbívoro — Rebaño**: tiene +0/+1 por cada otro Herbívoro aliado
> adyacente, hasta un máximo de +2.
>
> **Cazador — Manada**: tiene +1 de Ataque al atacar a una unidad que ya tenga
> adyacente otro Cazador aliado.
>
> **Superdepredador** (palabra clave de algunos Cazadores):
> - **Depredar**: cuando destruye a una unidad al atacar, gana +1/+1
>   permanente, hasta un máximo de +3.
> - **Hambre**: al final de tu turno, si no ha atacado, pierde 1 de Vida.
> - **Comerse a los suyos**: una vez por turno, en lugar de atacar, puede
>   destruir a un Herbívoro o una Cría aliados adyacentes y recuperar toda su
>   Vida. Esto **no** activa Depredar.

Tres decisiones que importan:

**El rebaño se defiende junto.** Los herbívoros son mediocres solos y muy
duros en grupo. El rival tiene que separarlos.

**El hambre obliga a atacar.** Un superdepredador que no caza se debilita. La
facción no puede esperar sentada detrás de su muro de herbívoros.

**Comerse a los suyos cura, pero no engorda.** Si Depredar se activara al
comerse un herbívoro propio, la facción se alimentaría sola y se descontrolaría
como pasó con Forja. Así es un recurso de emergencia, no un motor.

### NIDOS

> **Nido** — Estructura que entra con tantos huevos como indique su
> **Eclosión N**. Al comienzo de tu turno quita 1 huevo. Al quitar el último,
> crea la Cría indicada en una casilla libre adyacente y vuelve a tener N
> huevos. Si no hay casilla libre, espera al turno siguiente.

Los Nidos son el futuro de la facción. El rival tiene una respuesta clara:
romperlos. Por eso hay cartas que los protegen y cazadores que viven de romper
los del rival si alguna vez los tiene.

### LA EXTINCIÓN

> **La Extinción** — Empieza una cuenta atrás visible para los dos jugadores.
> Al llegar a cero, **destruye todas las unidades con 5 o más de Vida
> actual**, de los dos bandos, y todos tus Nidos eclosionan al instante.

Solo hay dos formas de provocarla: el poder de Turia y la estructura
`la-estrella-que-cae`. No se acumulan: si ya hay una cuenta atrás en marcha, la
segunda la adelanta un turno.

Es un botón de reinicio que perjudica también a quien lo pulsa. Se usa cuando
el rival tiene más unidades grandes que tú, y después de la caída la facción
se rehace desde sus Nidos y sus criaturas pequeñas.

> Nota técnica: Rebaño y Manada leen adyacencias, como Formación de los
> Tercios. Depredar es un contador de mejora con tope. La Extinción es una
> cuenta atrás global del jugador, visible en la interfaz. Las Crías son
> **fichas**: si el motor todavía no crea unidades que no estén en el mazo,
> habrá que añadirlo; necesitan arte, por eso están en la lista.
> **La IA tiene que aprender tres cosas**: proteger sus Nidos, cuándo comerse
> a un herbívoro propio y cuándo lanzar la Extinción (cuando el rival tiene
> más Vida en unidades grandes que ella). Si no, rendirá como Goblins.
>
> Nota de interfaz: el ámbar ya se usa en el tablero para el estado Aturdida y
> para el despliegue en modo daltonismo. El color de facción en la interfaz
> debe ser el **verde helecho**; el ámbar queda solo para el arte.

---

## 3. El comandante

### `turia-la-madre-de-la-manada`
- **Nombre**: Turia · **Título**: La Madre de la Manada · **Facción**: La Era de los Colosos
- **Vida del Nexo**: 35
- **Pasiva**: Tus Herbívoros tienen +1/+1 (hasta el 26 dic., +0/+1). Tus Nidos tienen +2 de Resistencia.
- **Poder (una vez por partida, 2 genérico + 1 ámbar)**: «La Extinción» — empieza una cuenta atrás de 3 turnos.
- **Sabor**: «Ha visto pasar cuarenta inviernos. Últimamente mira más al cielo que al suelo.»
- **Inspiración**: el *Turiasaurus* de Riodeva (Teruel), el dinosaurio más grande hallado en Europa.
- **Prompt**: *ARCHIVO: turia-la-madre-de-la-manada. Un saurópodo colosal, viejo, de piel gruesa con pliegues y cicatrices, de pie en medio de una llanura húmeda al atardecer, con el cuello alzado y la cabeza vuelta hacia el cielo. Entre sus patas, que parecen columnas, se refugian crías de su especie. Vista desde el suelo, a la altura de las crías, con la madre enorme ocupando casi toda la imagen. En el cielo naranja, pequeña y brillante, una estrella fugaz con una estela corta. Bruma dorada a ras de suelo. Paleta Colosos.*

---

## 4. Las 31 cartas

---

### 4.1 Fuente

#### `fuente-colosos`
- **Nombre**: Esencia de Ámbar · **Tipo**: Esencia — Fuente · **Rareza**: Común
- **Coste**: 0 · **Reglas**: Agota esta fuente: genera 1 de Esencia de Ámbar.
- **Sabor**: «El bosque llora resina. La resina lo recuerda todo.»
- **Prompt**: *ARCHIVO: fuente-colosos. Primerísimo plano de una gota grande de resina de ámbar todavía blanda resbalando por la corteza de una conífera. Dentro de la gota, atrapada, una pluma diminuta. El sol bajo la atraviesa por detrás y la hace brillar como una brasa dorada. Fondo de bosque desenfocado en verde azulado. Sin animales. Paleta Colosos.*

---

### 4.2 Unidades (15)

#### `pelecanimimo-de-las-hoyas`
- **Tipo**: Unidad — Cazador · **Rareza**: Común · **Coste**: 1 ámbar
- **ATQ/VID**: 2/1 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Impulso. Manada.
- **Sabor**: «Más de doscientos dientes y ninguna prisa por usarlos. Hasta que la tiene.»
- **Inspiración**: *Pelecanimimus*, hallado en Las Hoyas (Cuenca).
- **Prompt**: *ARCHIVO: pelecanimimo-de-las-hoyas. Una bandada de dinosaurios esbeltos, emplumados y de patas largas corriendo por la orilla de una laguna poco profunda al amanecer. El más cercano, en primer plano, está congelado a mitad de la zancada con las dos patas en el aire, salpicando agua. El sol bajo detrás convierte las salpicaduras en chispas doradas. Bruma sobre el agua. Paleta Colosos.*

#### `aragosaurio-joven`
- **Tipo**: Unidad — Herbívoro · **Rareza**: Común · **Coste**: 1 gen + 1 ámbar
- **ATQ/VID**: 1/4 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: Rebaño.
- **Sabor**: «Ya es más grande que casi todo lo que quiere comérselo. Casi.»
- **Inspiración**: *Aragosaurus*, de Galve (Teruel).
- **Prompt**: *ARCHIVO: aragosaurio-joven. Un saurópodo joven caminando entre las patas de los adultos de su manada, que se ven como columnas enormes cortadas por los bordes de la imagen. Vista desde el suelo, entre helechos. Rayos de sol bajo atravesando la bruma entre las patas. El joven mira hacia arriba. Paleta Colosos.*

#### `repenomamo-ladron-de-huevos`
- **Tipo**: Unidad — Cazador · Mamífero · **Rareza**: Común · **Coste**: 1 ámbar
- **ATQ/VID**: 1/2 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Inflige el doble de daño a estructuras y a Crías.
- **Sabor**: «Lo encontraron con la cena todavía dentro: una cría de dinosaurio.»
- **Prompt**: *ARCHIVO: repenomamo-ladron-de-huevos. De noche, primer plano de un mamífero peludo del tamaño de un tejón asomando la cabeza desde una madriguera junto a un nido de huevos grandes. Sus ojos reflejan la luz de la luna. Al fondo, desenfocada y enorme, la pata de un dinosaurio dormido. Luz de luna azul verdosa y un rayo cálido de luna sobre los huevos. Paleta Colosos.*

#### `iberomesornis-de-cuenca`
- **Tipo**: Unidad — Cazador · Ave · **Rareza**: Común · **Coste**: 1 ámbar
- **ATQ/VID**: 1/1 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Volador. Cuando entra, si controlas un Nido, roba 1 carta.
- **Sabor**: «Del tamaño de un gorrión. Ya volaba cuando los gigantes caminaban.»
- **Inspiración**: *Iberomesornis*, una de las aves más antiguas, de Las Hoyas (Cuenca).
- **Prompt**: *ARCHIVO: iberomesornis-de-cuenca. Primerísimo plano de un pájaro diminuto con dientes en el pico, posado en una hoja de cícada bajo la lluvia, con gotas resbalando por sus plumas. Detrás, completamente desenfocadas, siluetas gigantescas de dinosaurios caminando entre la bruma. Luz de amanecer gris y verdosa. Paleta Colosos.*

#### `demandasaurio-de-la-sierra`
- **Tipo**: Unidad — Herbívoro · **Rareza**: Infrecuente · **Coste**: 2 gen + 1 ámbar
- **ATQ/VID**: 2/5 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: Guardia. Rebaño.
- **Sabor**: «En la Sierra de la Demanda, la tierra aún recuerda su peso.»
- **Inspiración**: *Demandasaurus*, de la Sierra de la Demanda (Burgos).
- **Prompt**: *ARCHIVO: demandasaurio-de-la-sierra. Un saurópodo plantado de costado bajo una tormenta al anochecer, cubriendo con su cuerpo a varias crías que se apiñan contra sus patas. La lluvia cae en cortinas. Un relámpago ilumina su silueta desde detrás. Visto desde abajo y de lado. Charcos que reflejan el relámpago. Paleta Colosos.*

#### `proa-de-teruel`
- **Tipo**: Unidad — Herbívoro · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ámbar
- **ATQ/VID**: 2/4 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Rebaño. Cuando un Herbívoro aliado adyacente es atacado, esta unidad inflige 1 de daño al atacante.
- **Sabor**: «Le pusieron nombre de barco por la mandíbula. Embiste igual.»
- **Inspiración**: *Proa*, de Teruel, llamado así por su mandíbula en forma de proa.
- **Prompt**: *ARCHIVO: proa-de-teruel. Una manada de dinosaurios herbívoros robustos cruzando un río ancho al atardecer, vista a ras del agua. El más cercano tiene la cabeza alzada y la boca abierta en un bramido. Agua salpicada a contraluz, dorada. Orilla de coníferas al fondo. Paleta Colosos.*

#### `raptor-emplumado`
- **Tipo**: Unidad — Cazador · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ámbar
- **ATQ/VID**: 3/2 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Golpe veloz. Manada.
- **Sabor**: «Si ves uno, los otros tres ya te han visto a ti.»
- **Prompt**: *ARCHIVO: raptor-emplumado. Primerísimo plano de la cabeza de un dromeosaurio cubierto de plumas oscuras con bandas claras, asomando entre hojas de helecho de noche. Un ojo dorado refleja la luna. Detrás, en la oscuridad, otros tres ojos brillando. Del tamaño de un lobo, no de una persona. Luz de luna azul verdosa. Paleta Colosos.*

#### `lohuecosuco-de-la-orilla`
- **Tipo**: Unidad — Cazador · Cocodrilo · **Rareza**: Infrecuente · **Coste**: 2 gen + 1 ámbar
- **ATQ/VID**: 3/4 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: La primera unidad enemiga que termina su movimiento adyacente a esta en cada turno recibe 2 de daño y queda Aturdida.
- **Sabor**: «Eso de la orilla no es un tronco.»
- **Inspiración**: *Lohuecosuchus*, del yacimiento de Lo Hueco (Cuenca).
- **Prompt**: *ARCHIVO: lohuecosuco-de-la-orilla. Vista partida justo en la línea del agua: arriba, los ojos y el morro de un cocodrilo enorme asomando apenas en una laguna quieta; abajo, bajo el agua turbia, su cuerpo entero acechando. Al fondo, en la orilla, un dinosaurio pequeño bebe sin darse cuenta. Atardecer dorado reflejado en la superficie. Paleta Colosos.*

#### `europejara-de-cresta`
- **Tipo**: Unidad — Cazador · Pterosaurio · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ámbar
- **ATQ/VID**: 2/2 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Volador. Después de atacar, puede moverse 1 casilla.
- **Sabor**: «Ni un solo diente. Le basta el pico.»
- **Inspiración**: *Europejara*, un pterosaurio de cresta alta hallado en Cuenca.
- **Prompt**: *ARCHIVO: europejara-de-cresta. Un pterosaurio de cresta alta y vela fina planeando muy bajo sobre una laguna al atardecer, con la punta de un ala rozando el agua y dejando una estela. Visto desde abajo, recortado contra un cielo naranja. Su sombra corre sobre el agua. En el cielo, pequeña, una estrella fugaz. Paleta Colosos.*

#### `rana-del-diablo`
- **Tipo**: Unidad — Cazador · Anfibio · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ámbar
- **ATQ/VID**: 2/3 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: Cuando destruye a una Cría o a una unidad de coste 1, recupera toda su Vida y gana +1/+1 permanente.
- **Sabor**: «Le cabe en la boca más de lo que debería.»
- **Inspiración**: *Beelzebufo*, la «rana del diablo», capaz de comerse crías de dinosaurio.
- **Prompt**: *ARCHIVO: rana-del-diablo. Una rana gigantesca, del tamaño de una rueda de carro, de piel verrugosa con manchas, medio hundida en el barro de una ciénaga de noche, con la boca empezando a abrirse. Sobre un tronco caído, delante de ella y sin darse cuenta, una cría de dinosaurio. Un relámpago lejano ilumina la escena desde detrás. Lluvia fina. Paleta Colosos.*

#### `concavenator-el-jorobado`
- **Tipo**: Unidad — Cazador · **Rareza**: Rara · **Coste**: 2 gen + 1 ámbar
- **ATQ/VID**: 4/3 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Superdepredador. Manada.
- **Sabor**: «La joroba se ve venir desde lejos. Para entonces ya es tarde.»
- **Inspiración**: *Concavenator*, el «cazador jorobado de Cuenca», de Las Hoyas.
- **Prompt**: *ARCHIVO: concavenator-el-jorobado. Un terópodo de tamaño medio con una joroba alta y estrecha sobre las caderas caminando por la orilla de un lago quieto al amanecer. La silueta de la joroba se recorta contra el sol que sale, y el animal se refleja entero en el agua. Bruma sobre el lago. Visto de lado y desde lejos, pequeño en un paisaje enorme. Paleta Colosos.*

#### `sanajeh-la-que-espera-en-el-nido`
- **Tipo**: Unidad — Cazador · Serpiente · **Rareza**: Rara · **Coste**: 1 gen + 1 ámbar
- **ATQ/VID**: 2/3 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Al comienzo de tu turno, destruye las Crías enemigas adyacentes e inflige 2 de daño a una estructura enemiga adyacente.
- **Sabor**: «La encontraron enroscada en un nido. Llevaba sesenta y siete millones de años esperando.»
- **Inspiración**: *Sanajeh*, la serpiente fósil hallada dentro de un nido de saurópodo.
- **Prompt**: *ARCHIVO: sanajeh-la-que-espera-en-el-nido. Visto desde arriba, como si volaras sobre él, un nido de arena con huevos enormes y redondos, y una serpiente larga enroscada entre ellos. Uno de los huevos empieza a agrietarse. Luz de luna azul y la sombra de una hoja de helecho sobre la escena. Paleta Colosos.*

#### `lohuecotitan-el-gigante-de-cuenca`
- **Tipo**: Unidad — Herbívoro · **Rareza**: Rara · **Coste**: 3 gen + 1 ámbar
- **ATQ/VID**: 3/8 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: Guardia. Rebaño. Las unidades aliadas adyacentes no pueden ser atacadas por unidades de coste 2 o menos.
- **Sabor**: «Le llamaron *pandafilandi*, por un gigante del Quijote. Se quedaron cortos.»
- **Inspiración**: *Lohuecotitan pandafilandi*, de Lo Hueco (Cuenca), con nombre tomado del gigante Pandafilando de la Fosca Vista.
- **Prompt**: *ARCHIVO: lohuecotitan-el-gigante-de-cuenca. Un titanosaurio inmenso visto desde muy abajo, desde la hierba, con el cuello subiendo tanto que la cabeza se pierde entre nubes bajas. Su piel tiene placas óseas redondas en el lomo. Pequeños pterosaurios vuelan alrededor de su cuello como pájaros alrededor de una torre. Luz dorada de atardecer en el cuello y sombra verde azulada en las patas. Paleta Colosos.*

#### `el-tirano-de-las-marismas`
- **Tipo**: Unidad — Cazador · **Rareza**: Mítica · **Coste**: 3 gen + 2 ámbar
- **ATQ/VID**: 6/6 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Superdepredador. Perforar.
- **Sabor**: «Las marismas callan cuando camina. Los que todavía pueden, se van.»
- **Prompt**: *ARCHIVO: el-tirano-de-las-marismas. Un terópodo gigantesco avanzando por una marisma con el agua hasta las rodillas, al anochecer de tormenta. No es un tiranosaurio: tiene el cráneo alto y estrecho, brazos largos de tres dedos, una cresta ósea roja sobre los ojos y plumas oscuras en el lomo. Bandadas de aves y pterosaurios huyen delante de él. Visto de frente y desde abajo, como si fuera a pasar por encima. En el cielo, entre las nubes, la estrella fugaz más grande y brillante que antes. Paleta Colosos.*

#### `hatzegopteryx-de-la-isla`
- **Tipo**: Unidad — Cazador · Pterosaurio · **Rareza**: Mítica · **Coste**: 3 gen + 1 ámbar
- **ATQ/VID**: 5/4 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Volador. Superdepredador.
- **Cambio del 26 de diciembre de 2026** (decisión del propietario): ya no ataca a cualquier distancia. Podía cazar a toda Cría o unidad de coste 2 o menos del tablero sin acercarse; ahora solo golpea a la casilla de al lado, como marca su Alcance.
- **Sabor**: «En su isla no había nada más grande. Caminaba. Volaba cuando le apetecía.»
- **Inspiración**: *Hatzegopteryx*, el superdepredador de la antigua isla de Hațeg (Rumanía).
- **Prompt**: *ARCHIVO: hatzegopteryx-de-la-isla. Un pterosaurio colosal, alto como una jirafa, apoyado a cuatro patas en el borde de un acantilado con las alas plegadas, mirando hacia abajo, hacia una manada de dinosaurios pequeños en el valle. Su pico enorme y robusto. Viento que mueve la hierba. Visto desde detrás y un poco por encima, el valle entero abajo. Sol bajo de atardecer. Paleta Colosos.*

---

### 4.3 Hechizos (8)

#### `estampida-del-rebano`
- **Tipo**: Hechizo inmediato — Instinto · **Rareza**: Común · **Coste**: 1 gen + 1 ámbar
- **Reglas**: Cada Herbívoro aliado puede moverse hasta 2 casillas en línea recta. Inflige 2 de daño a cada unidad enemiga contra la que choque, y se detiene ahí.
- **Sabor**: «Nadie sabe quién empezó a correr. Todos saben hacia dónde.»
- **Prompt**: *ARCHIVO: estampida-del-rebano. Una manada de dinosaurios herbívoros en estampida corriendo hacia el espectador, levantando una nube de polvo dorado. Vista a ras de suelo, con las patas del primero a punto de pisar el borde inferior de la imagen. El sol bajo detrás, todo a contraluz. Polvo y hojas volando. Paleta Colosos.*

#### `bajo-los-helechos`
- **Tipo**: Hechizo inmediato — Instinto · **Rareza**: Común · **Coste**: 1 ámbar
- **Reglas**: Una unidad aliada no puede ser atacada hasta tu próximo turno. Si es una Cría o un Mamífero, roba 1 carta.
- **Sabor**: «Los pequeños no ganan peleas. Las esquivan.»
- **Prompt**: *ARCHIVO: bajo-los-helechos. Primerísimo plano bajo las hojas de un helecho: un mamífero diminuto y una cría de dinosaurio escondidos juntos, quietos, con los ojos muy abiertos. A un lado, una pata gigantesca acaba de posarse en el suelo y hace saltar el barro. Luz verde filtrada por las hojas. Gotas de agua suspendidas. Paleta Colosos.*

#### `la-caza-en-manada`
- **Tipo**: Hechizo inmediato — Instinto · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ámbar
- **Reglas**: Elige una unidad enemiga. Cada Cazador aliado adyacente a ella le inflige daño igual a su Ataque.
- **Sabor**: «Uno distrae. Otro empuja. El tercero ya ha mordido.»
- **Prompt**: *ARCHIVO: la-caza-en-manada. Visto desde muy arriba, como si volaras sobre un claro del bosque al anochecer: cinco raptores emplumados cerrando un círculo alrededor de un herbívoro mucho más grande que ellos. Sus sombras largas se estiran hacia el centro. Bruma en los bordes del claro. Paleta Colosos.*

#### `puesta-de-primavera`
- **Tipo**: Hechizo inmediato — Ciclo · **Rareza**: Infrecuente · **Coste**: 1 ámbar
- **Reglas**: Quita 1 huevo de cada uno de tus Nidos.
- **Sabor**: «Todos los años, en la misma ladera. Todos los años, alguno menos.»
- **Prompt**: *ARCHIVO: puesta-de-primavera. Un dinosaurio emplumado incubando sobre un nido circular, con los brazos emplumados extendidos para cubrir los huevos, de noche bajo un cielo lleno de estrellas. Empieza a llover y las gotas brillan en sus plumas. Vista de frente a la altura del nido. Luz de luna fría y un brillo cálido entre los huevos. Paleta Colosos.*

#### `el-ambar-que-atrapa`
- **Tipo**: Hechizo inmediato — Ciclo · **Rareza**: Rara · **Coste**: 1 gen + 2 ámbar
- **Reglas**: Una unidad enemiga queda atrapada en ámbar: durante 2 turnos no puede moverse, atacar ni ser atacada.
- **Sabor**: «El bosque no tiene prisa. Te espera.»
- **Prompt**: *ARCHIVO: el-ambar-que-atrapa. Una cascada lenta de resina dorada bajando por el tronco gigantesco de una conífera y engullendo a un lagarto pequeño, detenido a mitad de un paso. El sol bajo atraviesa la resina y tiñe todo de oro. Vista de cerca, el tronco llena la imagen. Bruma detrás. Paleta Colosos.*

#### `el-mosasaurio-emerge`
- **Tipo**: Hechizo inmediato — Instinto · **Rareza**: Rara · **Coste**: 2 gen + 1 ámbar
- **Reglas**: Destruye una unidad enemiga que esté en una casilla del borde del tablero.
- **Sabor**: «La orilla era segura. Lo fue durante mucho tiempo.»
- **Prompt**: *ARCHIVO: el-mosasaurio-emerge. Vista desde debajo del agua, junto a la orilla de una playa al atardecer: unas fauces enormes de reptil marino suben desde la oscuridad hacia la superficie, donde se ven las patas de un dinosaurio que bebe. La luz del atardecer entra en columnas por el agua. Burbujas y arena suspendida. No es mar abierto: se ve el fondo y la orilla. Paleta Colosos.*

#### `la-ley-del-mas-grande`
- **Tipo**: Hechizo inmediato — Instinto · **Rareza**: Rara · **Coste**: 1 gen + 1 ámbar
- **Reglas**: Un Superdepredador aliado destruye a una unidad aliada adyacente y gana +X/+X permanente, donde X es el coste de la unidad destruida (máximo +3).
- **Sabor**: «No hay rencor. Hay hambre.»
- **Prompt**: *ARCHIVO: la-ley-del-mas-grande. Un cazador mediano retrocede junto a una presa recién cazada mientras una sombra gigantesca cae sobre los dos desde fuera de la imagen. Solo se ve la sombra del grande y la cara del pequeño mirando hacia arriba. Vista a ras de suelo. Atardecer rojo, polvo suspendido. Paleta Colosos.*

#### `la-larga-migracion`
- **Tipo**: Hechizo inmediato — Ciclo · **Rareza**: Mítica · **Coste**: 2 gen + 2 ámbar
- **Reglas**: Todas tus unidades pueden moverse hasta 2 casillas. Tus Herbívoros ganan +1/+1 hasta el final del turno y tu Nexo recupera 1 de Vida por cada Herbívoro aliado.
- **Sabor**: «Siguen el mismo camino que sus abuelas. No saben que ya no lleva a ninguna parte.»
- **Prompt**: *ARCHIVO: la-larga-migracion. Una columna interminable de saurópodos cruzando una llanura inmensa hacia el horizonte al atardecer, cada vez más pequeños hasta perderse. Vista desde una colina, detrás de la columna. Polvo dorado levantado. En el cielo, ya bien visible, la estrella fugaz con su estela, más grande que en ninguna carta anterior. Paleta Colosos.*

---

### 4.4 Estructuras (7)

#### `nido-de-raptores`
- **Tipo**: Estructura — Nido · **Rareza**: Común · **Coste**: 1 ámbar · **Resistencia**: 3
- **Reglas**: Eclosión 2: crea una Cría de Cazador.
- **Sabor**: «Nacen sabiendo morder.»
- **Prompt**: *ARCHIVO: nido-de-raptores. Un nido de barro y hojas entre las raíces de un árbol enorme, con huevos alargados, y de uno de ellos asoma un pico diminuto rompiendo la cáscara. Primerísimo plano a la altura del nido. Sin adultos. Luz de amanecer entrando entre las raíces. Esporas flotando. Paleta Colosos.*

#### `nido-de-la-manada`
- **Tipo**: Estructura — Nido · **Rareza**: Común · **Coste**: 1 gen + 1 ámbar · **Resistencia**: 4
- **Reglas**: Eclosión 3: crea una Cría de Herbívoro.
- **Sabor**: «Huevos del tamaño de una piedra. Y casi tan pacientes.»
- **Prompt**: *ARCHIVO: nido-de-la-manada. Un montículo de arena en una duna junto a un río, con huevos redondos y grandes medio enterrados en espiral. Sin ningún animal. Niebla de mañana sobre el río. Visto desde un lado, a ras del suelo, con huellas enormes alrededor. Cambia el escenario respecto a las imágenes anteriores. Paleta Colosos.*

#### `bosque-de-helechos`
- **Tipo**: Estructura — Refugio · **Rareza**: Común · **Coste**: 1 gen + 1 ámbar · **Resistencia**: 4
- **Reglas**: Las unidades aliadas adyacentes no pueden ser atacadas por unidades con Alcance 2 o más.
- **Sabor**: «Dentro no se ve más allá de un paso. Ni falta que hace.»
- **Prompt**: *ARCHIVO: bosque-de-helechos. El interior de un bosque de helechos arborescentes gigantes, con las hojas abiertas como paraguas por encima, y rayos de sol bajo cruzando la bruma entre los troncos. Sin animales. Vista desde el suelo, mirando hacia arriba. Esporas brillando en los rayos. Paleta Colosos.*

#### `cienaga-de-cicadas`
- **Tipo**: Estructura — Refugio · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ámbar · **Resistencia**: 4
- **Reglas**: Las unidades enemigas adyacentes tienen −1 de Movimiento (mínimo 1). Al comienzo de tu turno, un Herbívoro aliado adyacente recupera 2 de Vida.
- **Sabor**: «Para unos es comida. Para otros, barro hasta el pecho.»
- **Prompt**: *ARCHIVO: cienaga-de-cicadas. Una ciénaga quieta llena de cícadas y juncos, vista a ras del agua oscura, con la bruma tendida sobre la superficie. Sin animales, solo círculos en el agua de algo que acaba de sumergirse. Luz de atardecer verdosa y dorada. Libélulas pequeñas. Paleta Colosos.*

#### `nidal-de-coll-de-nargo`
- **Tipo**: Estructura — Nido · **Rareza**: Infrecuente · **Coste**: 2 gen + 1 ámbar · **Resistencia**: 5
- **Reglas**: Tus Nidos tienen Eclosión −1 (mínimo 1).
- **Sabor**: «En aquella ladera todavía salen huevos de la tierra.»
- **Inspiración**: el yacimiento de Coll de Nargó (Lleida), uno de los mayores nidales de titanosaurio de Europa.
- **Prompt**: *ARCHIVO: nidal-de-coll-de-nargo. Una ladera entera cubierta de decenas de nidos en hileras, vista desde el aire al amanecer, como si volaras sobre ella. En algunos nidos, saurópodos echados; en otros, solo huevos. Bruma en el fondo del valle. Luz rasante que alarga las sombras de cada nido. Paleta Colosos.*

#### `las-huellas-de-enciso`
- **Tipo**: Estructura — Senda · **Rareza**: Rara · **Coste**: 2 gen + 1 ámbar · **Resistencia**: 5
- **Reglas**: Tus unidades que empiezan su turno adyacentes a esta tienen +1 de Movimiento.
- **Sabor**: «Pasaron por aquí. Sus pasos se quedaron.»
- **Inspiración**: las icnitas de Enciso (La Rioja), miles de huellas de dinosaurio en la roca.
- **Prompt**: *ARCHIVO: las-huellas-de-enciso. Una orilla de barro recién pisado con decenas de huellas frescas de distintos tamaños que se alejan hacia el horizonte, llenas de agua que refleja el cielo. Sin animales: solo las huellas. Sol bajo rasante que hace brillar cada huella. En el cielo, la estrella fugaz, ya grande. Paleta Colosos.*

#### `la-estrella-que-cae`
- **Tipo**: Estructura — Presagio · **Rareza**: Mítica · **Coste**: 2 gen + 2 ámbar · **Resistencia**: 6
- **Reglas**: Al entrar, empieza La Extinción con una cuenta atrás de 4 turnos. Si ya hay una cuenta atrás en marcha, la adelanta 1 turno. Si esta estructura es destruida antes de llegar a cero, la cuenta atrás se detiene.
- **Sabor**: «Todos miraron arriba. Fue la última vez que lo hicieron juntos.»
- **Prompt**: *ARCHIVO: la-estrella-que-cae. Una laguna quieta al atardecer y, en sus orillas, siluetas pequeñas de dinosaurios de todas las especies mirando hacia arriba. Medio cielo está ocupado por la estrella que cae: una bola de luz blanca y dorada con una estela de fuego larguísima, que lo ilumina todo y se refleja en el agua. Escala inmensa, las figuras diminutas. Es el centro de la imagen. Paleta Colosos.*

---

### 4.5 Fichas (no van en el mazo)

Las crea `Eclosión`. Necesitan arte igual que las cartas.

#### `cria-de-cazador`
- **Tipo**: Ficha — Unidad — Cazador · **ATQ/VID**: 1/1 · **Movimiento** 2
- **Reglas**: Manada.
- **Prompt**: *ARCHIVO: cria-de-cazador. Una cría de dinosaurio cazador recién salida del huevo, cubierta de plumón erizado, con trozos de cáscara todavía en la cabeza, abriendo la boca en su primer chillido. Primerísimo plano sobre la cáscara rota. Luz de amanecer cálida. Fondo de helechos desenfocado. Paleta Colosos.*

#### `cria-de-herbivoro`
- **Tipo**: Ficha — Unidad — Herbívoro · **ATQ/VID**: 0/3 · **Movimiento** 1
- **Reglas**: Rebaño.
- **Prompt**: *ARCHIVO: cria-de-herbivoro. Una cría de saurópodo dando sus primeros pasos sobre la arena de un nido, torpe, con las patas abiertas, mirando hacia arriba. Detrás, desenfocada y enorme, la pata de su madre. Luz dorada de mañana, polvo de arena en el aire. Paleta Colosos.*

---

## 5. Cómo se juega esta facción

Los Colosos empiezan **lentos y sólidos**. Los primeros turnos van de plantar
Nidos y un rebaño de herbívoros que aguante, con cazadores baratos como
`pelecanimimo-de-las-hoyas` para no quedarse quieta.

Hacia la mitad de la partida aparecen los superdepredadores. Un
`concavenator-el-jorobado` que se coma dos presas es un 6/5, y
`el-tirano-de-las-marismas` con Perforar cierra partidas. Pero tienen hambre:
si el rival se esconde, se debilitan o hay que darles de comer un herbívoro
propio.

La Extinción es la carta del final. El error típico es **lanzarla con tus
propios colosos en el tablero**: limpia el tuyo igual que el del rival. Se usa
cuando el rival va por delante en unidades grandes, y después la facción se
rehace con lo que sale de los Nidos, que suelen sobrevivir porque las crías
son pequeñas.

Su punto débil está puesto a propósito: **el rival que rompe Nidos y no se
deja cazar**. Las facciones que atacan de lejos y se esconden detrás de muros
dejan a los superdepredadores sin presa. Contra enjambres de unidades pequeñas,
en cambio, los Colosos se dan un festín.

---

## 6. Checklist de entrega

Nombres de archivo exactos (sin extensión, sin acentos):

```
turia-la-madre-de-la-manada        fuente-colosos
pelecanimimo-de-las-hoyas          aragosaurio-joven
repenomamo-ladron-de-huevos        iberomesornis-de-cuenca
demandasaurio-de-la-sierra         proa-de-teruel
raptor-emplumado                   lohuecosuco-de-la-orilla
europejara-de-cresta               rana-del-diablo
concavenator-el-jorobado           sanajeh-la-que-espera-en-el-nido
lohuecotitan-el-gigante-de-cuenca  el-tirano-de-las-marismas
hatzegopteryx-de-la-isla           estampida-del-rebano
bajo-los-helechos                  la-caza-en-manada
puesta-de-primavera                el-ambar-que-atrapa
el-mosasaurio-emerge               la-ley-del-mas-grande
la-larga-migracion                 nido-de-raptores
nido-de-la-manada                  bosque-de-helechos
cienaga-de-cicadas                 nidal-de-coll-de-nargo
las-huellas-de-enciso              la-estrella-que-cae
cria-de-cazador                    cria-de-herbivoro
```

- [ ] 34 ilustraciones: 31 cartas, el retrato del comandante y 2 fichas.
- [ ] Generadas con **ChatGPT**, con la instrucción permanente pegada al principio de la conversación.
- [ ] **Cada archivo renombrado en el momento** con el nombre que ChatGPT escribe encima («Guárdala como: …»).
- [ ] Formato vertical 2:3, mínimo 1024 × 1536.
- [ ] Todas en `tools/art-inbox/colosos-ilustraciones/`, y comprobadas con `tools/comprobar-arte-faccion.py`.
- [ ] Revisar que **los raptores tengan plumas** y tamaño de lobo, no de persona.
- [ ] Revisar que **no aparezca ningún humano**, herramienta ni construcción.
- [ ] Revisar que **no haya volcanes ni lava** en ninguna (eso es Furia).
- [ ] Revisar que **la estrella fugaz** aparezca en `turia-la-madre-de-la-manada`, `europejara-de-cresta`, `el-tirano-de-las-marismas`, `la-larga-migracion`, `las-huellas-de-enciso` y `la-estrella-que-cae`, cada vez más grande.
- [ ] Las cartas de noche o tormenta (`repenomamo-ladron-de-huevos`, `raptor-emplumado`, `rana-del-diablo`, `sanajeh-la-que-espera-en-el-nido`, `demandasaurio-de-la-sierra`, `el-tirano-de-las-marismas`, `puesta-de-primavera`) llevan esa luz a propósito. En todas las demás, amanecer o atardecer.

---

## 7. Decisiones originales y ampliación posterior

Se anota para que nadie lo «restaure» creyendo que falta.

**El aspecto de los dinosaurios de cine.** Raptores escamosos del tamaño de
una persona, el tiranosaurio rugiendo y el mosquito en ámbar son la imagen de
una franquicia concreta. `AGENTS.md` prohíbe introducir arte o marcas de
terceros. Las plumas, además, son lo que dice la ciencia actual, y hacen que la
facción se vea distinta.

**El tiranosaurio.** El núcleo inicial lo evitaba; el propietario pidió después
un T. rex reconocible. La ampliación lo incorpora con una escena propia,
distinta del Tirano de las Marismas y sin referencias visuales de franquicias.

**Los humanos.** Los humanos y los dinosaurios no coincidieron nunca. Si hace
falta la mezcla, es otra facción: la Tribu del Amanecer o la Edad de las
Cavernas, anotadas en `docs/IDEAS-FACCIONES.md`.

**Los animales de otras épocas.** El núcleo era solo mesozoico. La ampliación
reúne fauna de distintas eras mediante una fractura temporal ficticia del
Nexo, sin afirmar que convivieron. Incluye megalodón, mamut y dientes de
sable por petición posterior del propietario. Algunas especies de la Edad de
Hielo sí coexistieron con humanos; esta facción no los representa.
