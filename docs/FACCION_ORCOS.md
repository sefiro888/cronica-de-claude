# Facción nueva · LA HORDA DE CENIZA — «Los que cuentan cascos»

Orcos. Dosier completo: identidad, mecánicas propias, comandante y
**31 cartas** con su prompt de arte.

---

## 0. CÓMO GENERAR EL ARTE

Lee `docs/GUIA-PROMPTS-ARTE.md` si no lo has hecho.

### Qué generador usar

**ChatGPT.** Gemini se atasca en gris y plano medio e ignora las instrucciones
de cámara; está comprobado con Inmortales. Gemini queda para los vídeos.

### Instrucción permanente — pégala UNA VEZ al empezar la conversación

Los prompts terminan en «Paleta Horda» y eso no significa nada si no has pegado
esto antes.

> A partir de ahora voy a pedirte una serie de ilustraciones para cartas de un
> juego de fantasía táctico. Todas comparten esta dirección artística y **no
> quiero que la cambies entre una y otra**. Cuando yo escriba «Paleta Horda» me
> refiero a todo esto:
>
> **Los orcos de este juego**: piel **gris ceniza y oliva muy oscuro**, nunca
> verde brillante. Corpulentos, de mandíbula ancha y colmillos inferiores que
> asoman, cicatrices visibles. Llevan la cara y los brazos pintados con **ceniza
> blanca**: huellas de mano, rayas, el contorno de los ojos. Armadura de cuero
> curtido, hueso y hierro forjado a martillo, desigual y remendada, **sin
> hombreras gigantes ni pinchos decorativos**. Pelo largo trenzado con anillas
> de hierro y dientes. Tienen cultura: tambores, rituales, honor y orgullo.
>
> **Color**: base gris ceniza y cuero oscuro; luz naranja de brasa y fuego;
> sombras de un **azul noche profundo**, nunca grises; acento en **rojo óxido**
> y en el blanco amarillento del hueso.
>
> **Luz**: casi siempre de noche o al anochecer, iluminado **desde abajo por
> hogueras, brasas o antorchas**, con media figura en sombra azul. Nunca
> mediodía. Unas pocas cartas (las que lo dicen) van al amanecer gris después
> de una batalla, con niebla y humo.
>
> **Aire**: siempre hay algo flotando: pavesas, chispas, humo iluminado por
> detrás, ceniza cayendo como nieve sucia.
>
> **Tono**: brutal pero **digno**. Dan respeto y algo de miedo, nunca risa (eso
> son los goblins) y nunca asco. Son un pueblo guerrero, no monstruos sin mente.
>
> **Prohibido**: el aspecto de orcos de otros juegos y películas conocidos —
> piel verde, hombreras enormes con pinchos, armadura de placas negras. Nada de
> máquinas ni engranajes. Nada de cascos con cuernos de vikingo. Nada de texto
> ni letras en la imagen.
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
ghorza-la-que-cuenta-cascos.png
rufian-de-primera-linea.png
fuente-orcos.png
```

Minúsculas, guiones, sin acentos, sin numeración. Al descargar desde ChatGPT
la imagen llega con un nombre genérico: **renómbrala en el momento**, antes de
generar la siguiente, copiando el nombre que ChatGPT ha escrito encima. Si se
acumulan sin nombre, identificarlas después cuesta una tarde entera (pasó con
Enjambre).

Guarda todas en `tools/art-inbox/orcos-ilustraciones/`. Al terminar, comprueba
que no falta ni sobra ninguna:

```bash
python tools/comprobar-arte-faccion.py docs/FACCION_ORCOS.md tools/art-inbox/orcos-ilustraciones
```

La lista completa de nombres está al final del documento.

### Ya ilustradas — NO repetir

Ninguna todavía.

---

## 1. Por qué esta facción y en qué se diferencia

Las diecinueve facciones del juego son mitologías, bichos o gremios. **No hay
nada del plantel clásico de fantasía**: ni orcos, ni elfos, ni enanos. Esta es
la primera.

Pero no entra por el tema, sino por la regla: **los orcos se alimentan de la
guerra, y les da igual de qué bando sean los muertos**. Ninguna facción gana
nada con las bajas del rival y las propias a la vez. Samsara e Inmortales viven
de que mueran **sus** unidades; Bestiario y Furia, de matar. La Horda cobra por
cada cuerpo que cae en el tablero, sea de quien sea.

Eso cambia cómo se juega contra ella: intercambiar piezas, que en cualquier
otro cruce es neutral, aquí siempre favorece al orco.

### Identidad visual

| Uso | Color |
| --- | --- |
| Base (ceniza, piel, cuero) | `#5f5c57`, `#3d3a35`, `#4a3424` |
| Luz (brasa, fuego, antorcha) | `#e0702a`, `#f2a14a` |
| Sombra (noche) | `#141c2b`, `#22314a` |
| Acento (óxido, hueso) | `#8e2f1f`, `#d9cfb8` |

**Materiales**: cuero curtido, hueso, hierro forjado a martillo, madera
quemada, tela basta teñida de rojo óxido, ceniza.

**Formas**: lo pesado y lo apilado. Empalizadas de troncos, montones de cascos,
tambores enormes de piel tensada, hogueras altas. Asimetría honrada: todo hecho
a mano y a golpes, pero **firme**, no destartalado como lo goblin.

**El detalle que lo identifica todo**: **la pintura de ceniza blanca**. Debe
verse en casi todas las cartas: la huella de una mano en la cara o en el
pecho, rayas en los brazos, el contorno de los ojos.

**El truco narrativo de esta facción**: **los cascos de los vencidos**. Los
orcos cuelgan como trofeo los cascos y escudos de quienes han derrotado. En
varias cartas tienen que verse colgados de cintos, estandartes y empalizadas,
y deben ser **cascos de otras facciones del juego**: un morrión con cresta de
los Tercios, un casco griego con penacho de Olimpo, un yelmo lacado de Jade.
Cuenta la mecánica de los Trofeos sin explicarla.

**Cuidado con Goblins, que es el choque serio**: los goblins dan risa, todo lo
suyo está mal remachado y lleno de máquinas. Los orcos dan respeto, no tienen
ninguna máquina y lo que hacen está hecho para durar. Si un orco sale gracioso
o rodeado de chatarra, está mal.

**Cuidado con Fímbul y Kalevala**: nada de vikingos. Ni cascos con cuernos, ni
barcos de proa de dragón, ni nieve como tema. La ceniza que cae no es nieve.

**Cuidado con Bestiario**: las bestias que aparecen (hienas, rinocerontes) son
**monturas y compañeros** de los orcos, no protagonistas salvajes.

**Cuidado con Plaga**: los Despojos son restos de batalla, no podredumbre. Nada
de gusanos, pus ni moscas.

---

## 2. Las mecánicas propias

### TROFEOS

> **Trofeos** — Cada vez que una unidad es destruida, **de cualquier bando**,
> ganas 1 Trofeo. Los Trofeos se acumulan durante toda la partida.
>
> Las cartas orcas mejoran por **umbrales**: «Con 3 Trofeos…», «Con 6…»,
> «Con 10…». Algunas cartas **queman** Trofeos (los gastan) a cambio de un
> efecto inmediato.

Tres decisiones que importan:

**Cuentan las bajas de los dos bandos.** Es lo que hace a la facción distinta
de todas las demás. Al rival no le basta con matar orcos: cada orco que mata
también los alimenta.

**Umbrales y no «+1 por Trofeo».** Un bono que crece sin techo es lo que más
se descontrola en este juego; ya pasó con Forja. Con umbrales, la mejora llega
a saltos visibles y se detiene en 10.

**Quemar Trofeos es una decisión real.** Gastarlos te da un golpe ahora, pero
te baja de umbral y debilita a todo el mazo. La horda tiene que elegir entre
crecer y rematar.

### DESPOJOS

> **Despojos** — Cuando una unidad es destruida, deja Despojos en su casilla.
> Una unidad **Orco** aliada que entra en una casilla con Despojos los
> **devora**: gana +1/+1 permanente y los Despojos desaparecen.

Es la parte táctica de la facción. Los Trofeos crecen solos; los Despojos
obligan a mover hacia donde ha habido sangre, aunque sea terreno peligroso. El
tablero se convierte en un mapa de los combates de la partida.

El rival tiene respuesta: ocupar o rodear las casillas con Despojos, o quemarlos
con efectos de área. Y los Despojos **no son Trofeos**: devorarlos no cuesta
nada del contador.

> Nota técnica: Trofeos es un contador por jugador que suma en cualquier evento
> de destrucción, como ya se cuentan otras cosas en el motor. Despojos es una
> marca de casilla parecida a los escombros del terreno, pero sin bloquear el
> paso. Los umbrales se leen del contador al resolver, como Formación de los
> Tercios lee las adyacencias. **La IA tiene que aprender a valorar los
> Despojos al mover**; si no, la facción rendirá muy por debajo de lo que vale,
> como pasó con Goblins.

---

## 3. El comandante

### `ghorza-la-que-cuenta-cascos`
- **Nombre**: Ghorza · **Título**: La que Cuenta Cascos · **Facción**: La Horda de Ceniza
- **Vida del Nexo**: 34
- **Pasiva**: La primera unidad enemiga destruida cada turno te da 1 Trofeo adicional.
- **Poder (una vez por partida, 2 genérico + 1 ceniza)**: «Otra vez» — quema 5 Trofeos: todas tus unidades que hayan atacado este turno pueden atacar una vez más.
- **Sabor**: «Se sabe de memoria de quién es cada casco. Los nombres no los recuerda.»
- **Prompt**: *ARCHIVO: ghorza-la-que-cuenta-cascos. Una orca vieja y enorme, de piel gris ceniza, con el pelo blanco recogido en trenzas gruesas llenas de anillas de hierro, sentada en un trono hecho de troncos y escudos apilados. Detrás de ella, ocupando toda la pared del fondo, cientos de cascos de distintas formas colgados en hileras como un archivo. Sostiene un casco en las manos y lo gira despacio, mirándolo como quien lee. La huella blanca de una mano de ceniza le cruza la cara. Luz de una hoguera baja delante de ella, desde abajo; el fondo se pierde en sombra azul. Pavesas en el aire. Paleta Horda.*

---

## 4. Las 31 cartas

---

### 4.1 Fuente

#### `fuente-orcos`
- **Nombre**: Esencia de Ceniza · **Tipo**: Esencia — Fuente · **Rareza**: Común
- **Coste**: 0 · **Reglas**: Agota esta fuente: genera 1 de Esencia de Ceniza.
- **Sabor**: «Lo que queda de la hoguera se lleva puesto.»
- **Prompt**: *ARCHIVO: fuente-orcos. Primerísimo plano de una mano grande de piel gris oscura hundida en un montón de ceniza todavía tibia, con brasas rojas asomando entre los dedos. La mano sale manchada de blanco hasta la muñeca. Sin figura completa, solo la mano y la ceniza. Fondo negro con chispas subiendo desenfocadas. Luz naranja de las brasas desde abajo. Paleta Horda.*

---

### 4.2 Unidades (15)

#### `rufian-de-primera-linea`
- **Tipo**: Unidad — Orco · **Rareza**: Común · **Coste**: 1 ceniza
- **ATQ/VID**: 2/1 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Cuando esta unidad es destruida, ganas 1 Trofeo adicional.
- **Sabor**: «Nadie recuerda su nombre. Todos recuerdan dónde cayó.»
- **Prompt**: *ARCHIVO: rufian-de-primera-linea. Un orco joven y flaco para ser orco, con una armadura de cuero que le queda grande y un hacha corta mellada, corriendo de frente en primera fila de una carga nocturna, gritando, con otros orcos borrosos detrás. Instante congelado a mitad de la zancada, los pies sin tocar el suelo. Antorchas detrás que lo dejan a contraluz. Polvo y chispas. Paleta Horda.*

#### `cachorro-de-la-horda`
- **Tipo**: Unidad — Orco · **Rareza**: Común · **Coste**: 1 gen + 1 ceniza
- **ATQ/VID**: 1/3 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Cuando devora Despojos, gana +2/+2 en vez de +1/+1.
- **Sabor**: «Come de todo. Crece a ojos vista.»
- **Prompt**: *ARCHIVO: cachorro-de-la-horda. Un orco adolescente sentado sobre una piedra en un campo de batalla al amanecer gris, devorando con hambre feroz un pedazo de pan negro y mirando de reojo al espectador, desconfiado. Lleva un casco ajeno demasiado grande, ladeado. Alrededor, armas caídas y niebla baja. Luz fría de amanecer, humo de hogueras apagadas. Paleta Horda.*

#### `arquera-de-colmillo`
- **Tipo**: Unidad — Orco · **Rareza**: Común · **Coste**: 1 gen + 1 ceniza
- **ATQ/VID**: 2/2 · **Alcance** 2 · **Movimiento** 2
- **Reglas**: Con 3 Trofeos: +1 de Ataque.
- **Sabor**: «Cada flecha lleva un diente. Dice que así vuelven.»
- **Prompt**: *ARCHIVO: arquera-de-colmillo. Primer plano de una orca tensando un arco de cuerno, con la cuerda tocándole la mejilla pintada de rayas de ceniza y un ojo cerrado. La punta de la flecha es un colmillo. El fondo, desenfocado, es una noche con fuegos lejanos. Luz de antorcha lateral que deja la mitad de su cara en sombra azul. Pavesas cruzando el encuadre. Paleta Horda.*

#### `jinete-de-hiena-gris`
- **Tipo**: Unidad — Orco · **Rareza**: Común · **Coste**: 1 gen + 1 ceniza
- **ATQ/VID**: 3/2 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Impulso.
- **Sabor**: «La hiena llega antes. La hiena siempre llega antes.»
- **Prompt**: *ARCHIVO: jinete-de-hiena-gris. Un orco montado sobre una hiena gigantesca de pelaje gris moteado que corre a ras de suelo, vista desde muy abajo y de lado, como si pasaran por encima del espectador. Polvo levantado, la boca de la hiena abierta, el jinete inclinado hacia delante con una lanza corta. Atardecer rojo detrás, silueta recortada. Paleta Horda.*

#### `tamborilero-de-guerra`
- **Tipo**: Unidad — Orco · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ceniza
- **ATQ/VID**: 1/4 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: Las unidades aliadas adyacentes tienen +1 de Ataque. Con 6 Trofeos: también tienen Impulso.
- **Sabor**: «El tambor no anima a nadie. Les dice cuándo.»
- **Prompt**: *ARCHIVO: tamborilero-de-guerra. Un orco enorme, con el torso desnudo pintado de huellas de manos blancas, golpeando con dos mazas de hueso un tambor gigantesco de piel tensada, más alto que él, en lo alto de una colina de noche. Las mazas en el instante del golpe, la piel del tambor vibrando. Abajo, fuera de foco, cientos de hogueras de un campamento. Luz de hoguera desde abajo. Paleta Horda.*

#### `comedor-de-despojos`
- **Tipo**: Unidad — Orco · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ceniza
- **ATQ/VID**: 2/4 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Devora también los Despojos de las casillas adyacentes.
- **Sabor**: «Después de la batalla pasa él. Después de él no queda nada.»
- **Prompt**: *ARCHIVO: comedor-de-despojos. Un orco grueso y viejo caminando despacio por un campo de batalla al amanecer, recogiendo armas, escudos y cascos de los caídos y metiéndolos en un saco enorme que arrastra. Visto de espaldas y desde lejos, pequeño en mitad del campo. Niebla, humo de hogueras apagadas, cuervos posados. Luz gris fría. Paleta Horda.*

#### `portador-de-cascos`
- **Tipo**: Unidad — Orco · **Rareza**: Infrecuente · **Coste**: 2 gen + 1 ceniza
- **ATQ/VID**: 2/3 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: +1/+1 por cada umbral de Trofeos alcanzado (3, 6 y 10).
- **Sabor**: «Cada casco pesa. Cada casco es otro brazo.»
- **Prompt**: *ARCHIVO: portador-de-cascos. Un orco de pie, de frente, con un poste de madera a la espalda del que cuelgan decenas de cascos atados con cuerdas: un morrión de cresta curva, un casco griego con penacho rojo, un yelmo lacado oriental, cascos de cuero, de bronce, abollados. Los cascos tintinean al moverse. Él mira al frente, orgulloso. Fondo de hogueras desenfocadas. Luz de fuego lateral. Paleta Horda.*

#### `chamana-de-la-ceniza`
- **Tipo**: Unidad — Orco · **Rareza**: Infrecuente · **Coste**: 1 gen + 2 ceniza
- **ATQ/VID**: 1/4 · **Alcance** 2 · **Movimiento** 1
- **Reglas**: Al comienzo de tu turno, puedes quemar unos Despojos de cualquier casilla: tu Nexo recupera 2 de Vida.
- **Sabor**: «Lee el humo. Siempre dice lo mismo: más.»
- **Prompt**: *ARCHIVO: chamana-de-la-ceniza. Una orca anciana y encorvada, con la cara completamente blanca de ceniza salvo los ojos, arrodillada ante una pira pequeña y soplando sobre ella. El humo que sube no se dispersa: forma en el aire siluetas de guerreros. Interior de una tienda de pieles, oscuro, iluminado solo por la pira. Primerísimo plano de su cara y del humo. Paleta Horda.*

#### `bruto-de-hierro-viejo`
- **Tipo**: Unidad — Orco · **Rareza**: Infrecuente · **Coste**: 2 gen + 1 ceniza
- **ATQ/VID**: 3/6 · **Alcance** 1 · **Movimiento** 1
- **Reglas**: Guardia.
- **Sabor**: «Su armadura es de tres guerras distintas. Ninguna de las tres la ganó otro.»
- **Prompt**: *ARCHIVO: bruto-de-hierro-viejo. Un orco gigantesco plantado en una brecha de una empalizada de troncos, cubriéndola entero con un escudo de puerta de madera claveteada. Su armadura es un remiendo de piezas de hierro de distintos orígenes, abolladas y oxidadas. Visto desde abajo, enorme. Flechas clavadas en el escudo. Noche, incendio detrás. Paleta Horda.*

#### `rastreadora-de-sangre`
- **Tipo**: Unidad — Orco · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ceniza
- **ATQ/VID**: 2/3 · **Alcance** 1 · **Movimiento** 3
- **Reglas**: Inflige 2 de daño adicional al atacar a una unidad que ya esté dañada.
- **Sabor**: «No persigue al más fuerte. Persigue al que cojea.»
- **Prompt**: *ARCHIVO: rastreadora-de-sangre. Una orca agachada en el barro de un bosque de noche, tocando con dos dedos una mancha oscura en una hoja y oliéndolos, con la cabeza alzada como un animal que olfatea. Lleva una capa de piel y un cuchillo largo en la otra mano. Luz de luna azul y una antorcha lejana naranja. Niebla entre los troncos. Paleta Horda.*

#### `berserker-de-la-pira`
- **Tipo**: Unidad — Orco · **Rareza**: Rara · **Coste**: 2 gen + 1 ceniza
- **ATQ/VID**: 3/3 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Golpe veloz. Con 6 Trofeos: también tiene Perforar.
- **Sabor**: «Salta a la pira antes de cada batalla. Sale de ella.»
- **Prompt**: *ARCHIVO: berserker-de-la-pira. Un orco saliendo de dentro de una hoguera gigantesca de un salto, con las llamas aún pegadas a los hombros y los brazos abiertos, dos hachas en las manos, rugiendo. Instante congelado en el aire. Brasas y chispas estallando a su alrededor. Contraluz total del fuego: la figura casi en silueta, los ojos brillando. Paleta Horda.*

#### `matriarca-del-hueso`
- **Tipo**: Unidad — Orco · **Rareza**: Rara · **Coste**: 2 gen + 1 ceniza
- **ATQ/VID**: 2/5 · **Alcance** 2 · **Movimiento** 1
- **Reglas**: La primera vez en cada turno que una unidad enemiga es destruida, roba 1 carta.
- **Sabor**: «Ha enterrado a cuatro jefes. Ha elegido a cinco.»
- **Prompt**: *ARCHIVO: matriarca-del-hueso. Una orca alta y severa con un manto de piel y un tocado hecho de vértebras y cráneos pequeños, de pie en la entrada de una gran tienda, con un bastón de hueso largo. Detrás de ella, dentro de la tienda, un consejo de orcos sentados en penumbra, todos mirándola. Visto desde fuera, a la altura de sus rodillas. Luz cálida saliendo de la tienda, noche azul fuera. Paleta Horda.*

#### `verdugo-de-la-horda`
- **Tipo**: Unidad — Orco · **Rareza**: Rara · **Coste**: 2 gen + 2 ceniza
- **ATQ/VID**: 4/4 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Una vez por turno, cuando esta unidad destruye a otra al atacar, puede atacar de nuevo.
- **Sabor**: «No grita. Ya gritan los demás.»
- **Prompt**: *ARCHIVO: verdugo-de-la-horda. Un orco con capucha de cuero negro que le tapa media cara, apoyado en el mango de un hacha de doble filo enorme clavada en un tocón, esperando. Detrás de él, una hilera de estandartes de cascos. Composición muy simétrica y quieta. Amanecer gris con humo, sin fuego. Calma inquietante. Paleta Horda.*

#### `el-que-vuelve-de-la-pila`
- **Tipo**: Unidad — Orco · **Rareza**: Mítica · **Coste**: 2 gen + 2 ceniza
- **ATQ/VID**: 5/5 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Con 10 Trofeos: si esta unidad está en tu cementerio, al comienzo de tu turno vuelve al juego en una casilla con Despojos (y los devora).
- **Sabor**: «Lo enterraron bajo la pila de cascos. La pila se movió.»
- **Prompt**: *ARCHIVO: el-que-vuelve-de-la-pila. Una montaña de cascos, escudos y armas abandonadas en un campo de batalla de noche, y de ella emerge un brazo enorme de orco, gris, cubierto de ceniza, agarrando el borde de un escudo. Los cascos caen rodando por la pendiente. Visto desde abajo, la pila llena el encuadre. Luz de un incendio lejano a la espalda. Ceniza cayendo. Paleta Horda.*

#### `rinoceronte-de-guerra`
- **Tipo**: Unidad — Bestia · **Rareza**: Mítica · **Coste**: 3 gen + 2 ceniza
- **ATQ/VID**: 6/6 · **Alcance** 1 · **Movimiento** 2
- **Reglas**: Perforar. Cuesta 1 genérico menos por cada umbral de Trofeos alcanzado.
- **Sabor**: «Lo trajeron para derribar puertas. Ha decidido que todo es una puerta.»
- **Prompt**: *ARCHIVO: rinoceronte-de-guerra. Un rinoceronte colosal acorazado con placas de hierro forjado y cuero, embistiendo de frente contra la empalizada de un enemigo, que salta en astillas. Sobre su lomo, una plataforma de madera con dos orcos agarrados. Visto de frente y desde abajo, el cuerno ocupando el primer plano. Polvo, astillas y chispas. Noche iluminada por incendios. Paleta Horda.*

---

### 4.3 Hechizos (8)

#### `grito-de-guerra`
- **Tipo**: Hechizo inmediato — Grito · **Rareza**: Común · **Coste**: 1 ceniza
- **Reglas**: Tus unidades tienen +1 de Ataque este turno. Con 6 Trofeos, +2.
- **Sabor**: «Primero el grito. El miedo llega solo.»
- **Prompt**: *ARCHIVO: grito-de-guerra. Una fila interminable de orcos vistos de perfil, todos con la boca abierta en el mismo grito, las armas alzadas, perdiéndose hacia el horizonte. El aire delante de ellos tiembla. Noche, cientos de antorchas. La fila ocupa toda la imagen en diagonal. Paleta Horda.*

#### `golpe-al-caido`
- **Tipo**: Hechizo inmediato — Grito · **Rareza**: Común · **Coste**: 1 gen + 1 ceniza
- **Reglas**: Inflige 2 de daño a una unidad. Si ya estaba dañada, inflige 4.
- **Sabor**: «No es cobardía. Es contabilidad.»
- **Prompt**: *ARCHIVO: golpe-al-caido. Primerísimo plano de un pie de orco calzado con cuero, plantado sobre un escudo caído en el barro, y la sombra de un hacha levantada proyectada sobre el escudo. El resto fuera de cuadro. Luz de antorcha rasante. Barro, chispas, ceniza. Paleta Horda.*

#### `reparto-del-botin`
- **Tipo**: Hechizo inmediato — Ritual · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ceniza
- **Reglas**: Roba 1 carta por cada umbral de Trofeos alcanzado (3, 6 y 10). Mínimo 1.
- **Sabor**: «Cada uno coge lo que ganó. Ghorza lo apunta.»
- **Prompt**: *ARCHIVO: reparto-del-botin. Vista desde arriba de una gran manta de piel extendida en el suelo, cubierta de botín: cascos, espadas, monedas, joyas, escudos. Alrededor, manos de orcos de piel gris alargándose para coger cada una su parte. Luz de hoguera desde un lado. Sin caras, solo manos y botín. Paleta Horda.*

#### `carne-para-la-horda`
- **Tipo**: Hechizo inmediato — Ritual · **Rareza**: Infrecuente · **Coste**: 1 ceniza
- **Reglas**: Destruye una unidad aliada. Hasta dos unidades Orco aliadas ganan +2/+2 permanente.
- **Sabor**: «Dio un paso al frente. Nadie se lo pidió dos veces.»
- **Prompt**: *ARCHIVO: carne-para-la-horda. Un orco joven de pie, solo, delante de una hoguera enorme, de espaldas al espectador, quitándose el casco. Al otro lado del fuego, en penumbra, decenas de orcos lo miran en silencio. Composición frontal y solemne. Pavesas subiendo. Noche cerrada. Paleta Horda.*

#### `sangre-en-la-tierra`
- **Tipo**: Hechizo inmediato — Grito · **Rareza**: Rara · **Coste**: 1 gen + 2 ceniza
- **Reglas**: Inflige 1 de daño a todas las unidades del tablero, las tuyas y las del rival.
- **Sabor**: «A la horda le da igual de quién sea. Cuenta igual.»
- **Prompt**: *ARCHIVO: sangre-en-la-tierra. Un campo de batalla visto desde muy arriba, a vista de pájaro, al amanecer gris: dos ejércitos chocando en el centro, diminutos, y una onda de polvo y ceniza que se expande en círculo desde el punto de choque y alcanza a los dos bandos por igual. Humo, niebla. Sin primer plano. Paleta Horda.*

#### `banquete-tras-la-batalla`
- **Tipo**: Hechizo inmediato — Ritual · **Rareza**: Rara · **Coste**: 1 gen + 1 ceniza
- **Reglas**: Quema todos los Despojos del tablero. Tu Nexo recupera 2 de Vida por cada uno.
- **Sabor**: «Se come en silencio. Luego se canta.»
- **Prompt**: *ARCHIVO: banquete-tras-la-batalla. Una mesa larguísima hecha de escudos puestos sobre troncos, en un campamento de noche, con orcos sentados a ambos lados comiendo, bebiendo de cuernos y riendo. Asados sobre hogueras. Cascos de enemigos colgados de postes alrededor. Vista desde la cabecera de la mesa, perdiéndose al fondo. Luz cálida de fuegos, noche azul encima. Paleta Horda.*

#### `la-noche-de-las-hogueras`
- **Tipo**: Hechizo inmediato — Ritual · **Rareza**: Rara · **Coste**: 2 gen + 1 ceniza
- **Reglas**: Hasta el final del turno, cada unidad destruida te da 2 Trofeos en vez de 1.
- **Sabor**: «Esa noche se encienden todas. Esa noche nadie duerme.»
- **Prompt**: *ARCHIVO: la-noche-de-las-hogueras. Un valle entero de noche, visto desde lo alto de una colina, cubierto de cientos de hogueras encendidas a la vez hasta el horizonte, como un cielo estrellado puesto en el suelo. Sin figuras en primer plano: solo el valle y el humo subiendo en columnas. Luna roja baja. Paleta Horda.*

#### `la-ultima-carga`
- **Tipo**: Hechizo inmediato — Grito · **Rareza**: Mítica · **Coste**: 2 gen + 2 ceniza
- **Reglas**: Quema todos tus Trofeos. Por cada 3 quemados, tus unidades tienen +1/+0 este turno. Todas tienen Perforar este turno.
- **Sabor**: «No se cuenta lo que se gasta. Se cuenta lo que se gana con ello.»
- **Prompt**: *ARCHIVO: la-ultima-carga. Una horda inmensa de orcos cargando cuesta abajo hacia el espectador, en una avalancha de cuerpos, armas y estandartes de cascos, con monturas de hienas y rinocerontes entre ellos. Vista desde el pie de la colina, como si fueran a pasar por encima. Amanecer rojo detrás, polvo dorado. Escala épica. Paleta Horda.*

---

### 4.4 Estructuras (7)

#### `tambor-de-la-horda`
- **Tipo**: Estructura — Campamento · **Rareza**: Común · **Coste**: 1 gen + 1 ceniza · **Resistencia**: 4
- **Reglas**: Con 3 Trofeos: tus unidades Orco tienen +1 de Ataque. Con 6: también tienen Impulso.
- **Sabor**: «Cuando suena de noche, el valle entero se despierta. Los dos valles.»
- **Prompt**: *ARCHIVO: tambor-de-la-horda. Un tambor gigantesco de piel tensada sobre una estructura de troncos, sin nadie tocándolo, en mitad de un campamento vacío de noche. La piel está pintada con una huella de mano blanca enorme. Sin figuras. Hogueras alrededor, humo. Visto desde abajo, monumental. Paleta Horda.*

#### `empalizada-de-huesos`
- **Tipo**: Estructura — Campamento · **Rareza**: Común · **Coste**: 1 gen + 1 ceniza · **Resistencia**: 5
- **Reglas**: Guardia. Cada vez que una unidad es destruida en una casilla adyacente, gana +1 de Resistencia.
- **Sabor**: «Cada vez que cae alguien al pie, la levantan un palmo.»
- **Prompt**: *ARCHIVO: empalizada-de-huesos. Una empalizada de troncos afilados reforzada con huesos enormes de bestias atados con cuero, con escudos y cascos clavados en las puntas, vista desde fuera y desde abajo, al amanecer gris con niebla. Sin figuras. Flechas clavadas en la madera. Paleta Horda.*

#### `hoguera-del-campamento`
- **Tipo**: Estructura — Campamento · **Rareza**: Común · **Coste**: 1 ceniza · **Resistencia**: 3
- **Reglas**: Al comienzo de tu turno, una unidad aliada adyacente recupera 2 de Vida.
- **Sabor**: «Alrededor del fuego se cuenta la batalla. Cada vez es más larga.»
- **Prompt**: *ARCHIVO: hoguera-del-campamento. Una hoguera grande en un claro, rodeada de troncos para sentarse y armas apoyadas, sin nadie alrededor. Las chispas suben en espiral hacia un cielo de noche estrellado. Primer plano de las llamas, el resto a oscuras. Paleta Horda.*

#### `pozo-de-despojos`
- **Tipo**: Estructura — Campamento · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ceniza · **Resistencia**: 4
- **Reglas**: Cuando una unidad es destruida en cualquier parte del tablero, crea también Despojos en una casilla libre adyacente a esta estructura (una vez por turno).
- **Sabor**: «Todo lo que sobra acaba aquí. Nada sobra mucho tiempo.»
- **Prompt**: *ARCHIVO: pozo-de-despojos. Un foso circular excavado en el suelo y lleno de armas rotas, escudos partidos y cascos, visto desde arriba en ángulo, con una rampa de tierra que baja hasta él. Antorchas clavadas en el borde. Humo saliendo del fondo. Sin figuras. Noche. Paleta Horda.*

#### `estandarte-de-cascos`
- **Tipo**: Estructura — Campamento · **Rareza**: Infrecuente · **Coste**: 1 gen + 1 ceniza · **Resistencia**: 3
- **Reglas**: Mientras esté en juego, cuentas con 2 Trofeos más para los umbrales.
- **Sabor**: «Se ve desde lejos. Para eso está.»
- **Prompt**: *ARCHIVO: estandarte-de-cascos. Un poste altísimo clavado en lo alto de una colina, del que cuelgan en racimo decenas de cascos de formas distintas —un morrión con cresta, un casco griego con penacho, un yelmo lacado— atados con tiras de tela roja que ondean al viento. Visto desde muy abajo, contra un cielo de atardecer rojo con nubes de humo. Sin figuras. Paleta Horda.*

#### `arena-de-desafios`
- **Tipo**: Estructura — Campamento · **Rareza**: Rara · **Coste**: 2 gen + 1 ceniza · **Resistencia**: 5
- **Reglas**: Tus unidades adyacentes tienen +1/+1 mientras atacan a unidades enemigas también adyacentes a esta estructura.
- **Sabor**: «Aquí se decide quién manda. Se decide a menudo.»
- **Prompt**: *ARCHIVO: arena-de-desafios. Un círculo de tierra pisada rodeado por una valla de troncos y, alrededor, gradas improvisadas de piedra llenas de orcos gritando, en sombra. En el centro, vacío, solo un escudo caído y una mancha oscura en la tierra. Vista desde lo alto de las gradas. Antorchas alrededor del círculo. Noche. Paleta Horda.*

#### `el-gran-tumulo`
- **Tipo**: Estructura — Monumento · **Rareza**: Mítica · **Coste**: 2 gen + 2 ceniza · **Resistencia**: 7
- **Reglas**: Al final de tu turno, si tienes 10 Trofeos o más, inflige 2 de daño al Nexo rival.
- **Sabor**: «Allí están todos los que no volvieron. Y los cascos de los que los mataron.»
- **Prompt**: *ARCHIVO: el-gran-tumulo. Un túmulo funerario gigantesco de tierra y piedra en una llanura al amanecer gris, coronado por un círculo de postes de los que cuelgan cientos de cascos. Al pie, diminutos, unos orcos de rodillas ante él. Niebla cubriendo la llanura y humo de ofrendas subiendo. Escala monumental. Paleta Horda.*

---

## 5. Cómo se juega esta facción

La Horda empieza **floja**. Con el tablero vacío no tiene Trofeos ni Despojos,
y sus unidades son mediocres para lo que cuestan. Los primeros turnos van de
**provocar choques**: los `rufian-de-primera-linea` existen para morir pronto y
encender el contador.

A partir del turno 10 o 12 cambia todo. Con 6 Trofeos, `tambor-de-la-horda` da
Impulso, `berserker-de-la-pira` perfora y `portador-de-cascos` es un 4/5 por
tres de coste. Cualquier orco que haya devorado un par de Despojos pega como
una unidad rara.

El error típico al pilotarla es **quemar Trofeos demasiado pronto**. El poder
de Ghorza y `la-ultima-carga` son golpes de gracia, no de apertura: si bajas de
6 a 1 Trofeo, todo el mazo vuelve a ser mediocre.

Su punto débil está puesto a propósito: **el rival que no intercambia**.
Orden, con muros y Guardia, o cualquiera que mate de lejos sin dejar que los
orcos lleguen a los Despojos, la deja sin combustible. Contra Samsara e
Inmortales, que mueren mucho a propósito, la Horda engorda.

---

## 6. Checklist de entrega

Nombres de archivo exactos (sin extensión, sin acentos):

```
ghorza-la-que-cuenta-cascos  fuente-orcos
rufian-de-primera-linea      cachorro-de-la-horda
arquera-de-colmillo          jinete-de-hiena-gris
tamborilero-de-guerra        comedor-de-despojos
portador-de-cascos           chamana-de-la-ceniza
bruto-de-hierro-viejo        rastreadora-de-sangre
berserker-de-la-pira         matriarca-del-hueso
verdugo-de-la-horda          el-que-vuelve-de-la-pila
rinoceronte-de-guerra        grito-de-guerra
golpe-al-caido               reparto-del-botin
carne-para-la-horda          sangre-en-la-tierra
banquete-tras-la-batalla     la-noche-de-las-hogueras
la-ultima-carga              tambor-de-la-horda
empalizada-de-huesos         hoguera-del-campamento
pozo-de-despojos             estandarte-de-cascos
arena-de-desafios            el-gran-tumulo
```

- [ ] 32 ilustraciones (31 cartas + retrato del comandante).
- [ ] Generadas con **ChatGPT**, con la instrucción permanente pegada al principio de la conversación.
- [ ] **Cada archivo renombrado en el momento** con el nombre que ChatGPT escribe encima («Guárdala como: …»).
- [ ] Formato vertical 2:3, mínimo 1024 × 1536.
- [ ] Todas en `tools/art-inbox/orcos-ilustraciones/`, y comprobadas con `tools/comprobar-arte-faccion.py`.
- [ ] Revisar que **ningún orco sea verde** ni lleve hombreras con pinchos: es el aspecto de otros juegos.
- [ ] Revisar que **la pintura de ceniza blanca** se vea en casi todas.
- [ ] Revisar que **los cascos de otras facciones** aparezcan en `ghorza-la-que-cuenta-cascos`, `portador-de-cascos`, `estandarte-de-cascos` y `el-gran-tumulo`.
- [ ] Revisar que **ninguno dé risa**: eso es Goblins.
- [ ] Las cartas de amanecer gris (`cachorro-de-la-horda`, `comedor-de-despojos`, `verdugo-de-la-horda`, `sangre-en-la-tierra`, `empalizada-de-huesos`, `el-gran-tumulo`) llevan esa luz a propósito. En todas las demás, noche o anochecer con fuego.

---

## 7. Lo que se ha evitado a propósito

Se anota para que nadie lo «restaure» creyendo que falta.

**El aspecto de los orcos conocidos.** Piel verde, hombreras gigantes con
pinchos y armadura de placas negras son el diseño de franquicias concretas de
videojuegos y cine. `AGENTS.md` prohíbe introducir arte o marcas de terceros, y
además dejaría a la facción sin identidad propia. Piel gris ceniza, pintura
blanca y cascos ajenos son la firma de esta.

**El grito de guerra de esas franquicias.** Ninguna carta ni texto usa
onomatopeyas ni lemas reconocibles de otros juegos.

**La esclavitud y el saqueo de aldeas.** Son tópicos de los orcos en la
fantasía clásica y no aportan nada al juego. Aquí la Horda es un pueblo
guerrero que vive de la batalla entre ejércitos, no de atacar a civiles.
