# Colosos · Archivo de las Eras

Ampliación artística solicitada después del núcleo de 31 cartas de
`FACCION_COLOSOS.md`. El Nexo abre estratos de tiempo distintos y permite
construir un mazo de fauna prehistórica de varias eras. Es una **premisa de
fantasía del juego**: estas especies no convivieron entre sí. Todas las
criaturas propuestas existieron; «míticas» aquí significa emblemáticas, no
dragones ni seres inventados. Algunas, como el mamut y el *Smilodon*,
coincidieron temporalmente con humanos, aunque aquí no aparecen personas.

## Estado real

- Doce ilustraciones nuevas terminadas en `arte-conceptual/colosos/`, en PNG
  vertical de 1024 × 1536. Son propuestas visuales y **no están integradas
  todavía como cartas jugables**.
- Tres alternativas más feroces de cartas del núcleo en
  `arte-conceptual/colosos/alternativas/`. Sus originales siguen en la carpeta
  principal. Se elegirá una versión al integrar las cartas.
- Los costes, estadísticas y reglas de abajo son una **primera especificación
  para implementación y prueba**, no resultados del motor ni de equilibrio.
  El mazo inicial seguirá teniendo 50 cartas; estas doce amplían el catálogo
  y habrá que elegir cuáles entran entre las 30 cartas que no son fuente.

## Identidad y épocas

| Criatura | Época | Papel en el mazo | Imagen |
| --- | --- | --- | --- |
| Dimetrodón · Vela del Pérmico | Pérmico | Cazador solitario de un mundo anterior | [Ver](arte-conceptual/colosos/dimetrodon-vela-del-permico.png) |
| Placerias del Primer Valle | Triásico tardío | Herbívoro protector de crías | [Ver](arte-conceptual/colosos/placerias-del-primer-valle.png) |
| Tiranosaurio rex · El Último Rey | Cretácico tardío | Cazador de alto coste que remata presas | [Ver](arte-conceptual/colosos/tiranosaurio-rex-el-ultimo-rey.png) |
| Estegosaurio · Guardián de las Placas | Jurásico tardío | Herbívoro que castiga el contacto | [Ver](arte-conceptual/colosos/estegosaurio-guardian-de-las-placas.png) |
| Cretoxyrhina · Tiburón de Hierro | Cretácico tardío | Cazador marino de objetivos heridos | [Ver](arte-conceptual/colosos/cretoxyrhina-el-tiburon-de-hierro.png) |
| Elasmosaurio del Estrecho | Cretácico | Cazador de cuello largo y alcance 2 | [Ver](arte-conceptual/colosos/elasmosaurio-del-estrecho.png) |
| Arquelón · Escudo del Mar | Cretácico tardío | Protector de unidades cercanas | [Ver](arte-conceptual/colosos/arquelon-escudo-del-mar.png) |
| Xiphactinus · Fauces de Plata | Cretácico tardío | Pez cazador que se recupera al cazar | [Ver](arte-conceptual/colosos/xiphactinus-fauces-de-plata.png) |
| Parapuzosia · Espiral Ancestral | Cretácico tardío | Cefalópodo evasivo | [Ver](arte-conceptual/colosos/parapuzosia-espiral-ancestral.png) |
| Megalodón · Sombra del Abismo | Mioceno a Plioceno | Superdepredador marino singular | [Ver](arte-conceptual/colosos/megalodon-sombra-del-abismo.png) |
| Smilodon · Colmillos del Ocaso | Pleistoceno | Cazador que persigue heridos | [Ver](arte-conceptual/colosos/smilodon-colmillos-del-ocaso.png) |
| Mamut · El Viejo Colmillo | Pleistoceno | Herbívoro de defensa y rebaño | [Ver](arte-conceptual/colosos/mamut-el-viejo-colmillo.png) |

Los animales marinos usan la cadena alimentaria de Colosos, **no** las mareas
ni empujes de Marea. Su presencia sobre un tablero terrestre se explica por
las fisuras del Nexo; al integrarlos hay que darles una representación de
casilla clara, sin obligar a que el escenario sea acuático.

## Textos de carta propuestos

Las cifras son ATQ/VID, seguidas de Alcance y Movimiento. «Gen» significa
Esencia genérica y «ámbar» la fuente propia de Colosos. Se aplican las reglas
de Rebaño, Manada, Depredar y Hambre definidas en `FACCION_COLOSOS.md`.

### Dimetrodón · Vela del Pérmico

- **Tipo:** Unidad — Cazador · Sinápsido · Rara.
- **Coste:** 2 gen + 1 ámbar. **3/4**, Alcance 1, Movimiento 2.
- **Regla:** Si comienza tu turno sin otra unidad aliada adyacente, obtiene
  +1 de Ataque hasta el final de ese turno. No tiene Manada.
- **Sabor:** «Su vela cortó el horizonte antes de que existiera el primer
  dinosaurio.»

### Placerias del Primer Valle

- **Tipo:** Unidad — Herbívoro · Sinápsido · Infrecuente.
- **Coste:** 1 gen + 1 ámbar. **2/4**, Alcance 1, Movimiento 1.
- **Regla:** Rebaño. Cuando entra, una Cría aliada adyacente gana +0/+2
  permanente. Si no hay ninguna, no aplica el efecto.
- **Sabor:** «Las primeras manadas ya sabían dejar a los pequeños en el
  centro.»

### Tiranosaurio rex · El Último Rey

- **Tipo:** Unidad — Cazador · Superdepredador · Única.
- **Coste:** 5 gen + 1 ámbar. **7/6**, Alcance 1, Movimiento 2.
- **Regla:** Depredar. Hambre. Si ataca a una unidad con menos Vida actual que
  su Ataque, obtiene +1 de Ataque durante ese combate. No gana esta ventaja
  contra el Nexo.
- **Sabor:** «No necesitaba rugir. El bosque callaba antes de verlo.»
- **Distinción:** la escena nocturna de coníferas y la cabeza maciza lo
  separan del Tirano de las Marismas, que acecha en tormenta.

### Estegosaurio · Guardián de las Placas

- **Tipo:** Unidad — Herbívoro · Infrecuente.
- **Coste:** 2 gen + 1 ámbar. **2/6**, Alcance 1, Movimiento 1.
- **Regla:** Rebaño. La primera vez por turno que una unidad enemiga lo
  ataque cuerpo a cuerpo, esa unidad recibe 1 de daño **antes** del golpe.
- **Sabor:** «Cada placa es una advertencia. La cola es la respuesta.»

### Cretoxyrhina · Tiburón de Hierro

- **Tipo:** Unidad — Cazador · Rara.
- **Coste:** 3 gen + 1 ámbar. **4/4**, Alcance 1, Movimiento 2.
- **Regla:** Manada. Al atacar a una unidad enemiga que ya haya perdido Vida
  este turno, obtiene +2 de Ataque solo para ese golpe.
- **Sabor:** «Primero olió el rastro. Después el mar quedó en silencio.»
- **Distinción:** tiburón cretácico veloz de tamaño contenido; el megalodón
  es la enorme amenaza de otra era.

### Elasmosaurio del Estrecho

- **Tipo:** Unidad — Cazador · Reptil marino · Infrecuente.
- **Coste:** 2 gen + 1 ámbar. **3/4**, Alcance 2, Movimiento 1.
- **Regla:** Puede atacar a una unidad a dos casillas en línea recta si no
  hay otra unidad u obstáculo entre ambas. No obtiene Manada por esa unidad
  distante.
- **Sabor:** «Lo último que vio el pez fue una cabeza demasiado pequeña para
  semejante sombra.»

### Arquelón · Escudo del Mar

- **Tipo:** Unidad — Reptil marino · Rara.
- **Coste:** 3 gen + 1 ámbar. **2/7**, Alcance 1, Movimiento 1.
- **Regla:** Guardia. Una vez por turno, reduce en 1 el daño que vaya a
  recibir otra unidad aliada adyacente. No puede reducir el daño a sí mismo.
- **Sabor:** «Bajo su sombra cabía una generación entera.»

### Xiphactinus · Fauces de Plata

- **Tipo:** Unidad — Cazador · Pez · Infrecuente.
- **Coste:** 2 gen + 1 ámbar. **4/2**, Alcance 1, Movimiento 2.
- **Regla:** Cuando destruye una unidad enemiga al atacar, recupera hasta 2
  de su propia Vida. La curación no supera su Vida máxima.
- **Sabor:** «En aquel mar, hasta los peces eran una amenaza enorme.»

### Parapuzosia · Espiral Ancestral

- **Tipo:** Unidad — Cefalópodo · Infrecuente.
- **Coste:** 1 gen + 1 ámbar. **1/5**, Alcance 1, Movimiento 1.
- **Regla:** La primera vez por turno que sea objetivo de un ataque, puede
  desplazarse a una casilla libre adyacente. Si no hay casilla libre, recibe
  el ataque normalmente. Este desplazamiento no consume su movimiento.
- **Sabor:** «Su concha guardó cien mares antes de que cayera la estrella.»

### Megalodón · Sombra del Abismo

- **Tipo:** Unidad — Cazador · Superdepredador · Única.
- **Coste:** 6 gen + 1 ámbar. **8/7**, Alcance 1, Movimiento 1.
- **Regla:** Depredar. Hambre. Al atacar a una unidad enemiga, inflige 1 de
  daño adicional a **otra** unidad enemiga adyacente al objetivo, si existe.
  Nunca aplica ese daño extra al Nexo.
- **Sabor:** «No se veía llegar. El océano entero parecía hundirse.»
- **Distinción:** amenaza lenta y gigantesca del Cenozoico, frente al
  Cretoxyrhina veloz que caza heridos.

### Smilodon · Colmillos del Ocaso

- **Tipo:** Unidad — Cazador · Mamífero · Rara.
- **Coste:** 2 gen + 1 ámbar. **4/3**, Alcance 1, Movimiento 2.
- **Regla:** Manada. Puede moverse 1 casilla adicional si termina el
  movimiento adyacente a una unidad enemiga herida. Sigue pudiendo atacar
  como de costumbre si tiene una acción de ataque disponible.
- **Sabor:** «Nunca corría detrás de todos. Elegía al que flaqueaba.»

### Mamut · El Viejo Colmillo

- **Tipo:** Unidad — Herbívoro · Única.
- **Coste:** 4 gen + 1 ámbar. **3/8**, Alcance 1, Movimiento 1.
- **Regla:** Guardia. Rebaño. Las otras unidades Herbívoro aliadas adyacentes
  no pueden ser desplazadas por efectos enemigos mientras el Mamut conserve
  Vida.
- **Sabor:** «La ventisca lo cubrió. La manada siguió caminando detrás.»

## Alternativas de depredadores existentes

| Carta del núcleo | Variante conservada | Intención |
| --- | --- | --- |
| Concavenator el Jorobado | `alternativas/concavenator-el-jorobado-feroz.png` | Cazador bajo la lluvia, criatura grande en el encuadre. |
| Raptor Emplumado | `alternativas/raptor-emplumado-feroz.png` | Salto de la manada hacia la cámara, plumas visibles. |
| El Tirano de las Marismas | `alternativas/el-tirano-de-las-marismas-feroz.png` | Acecho silencioso a ras del agua. |

La variante de Concavenator resuelve además la poca presencia del animal en
la imagen original. Ninguna de estas tres reemplaza automáticamente al arte
principal; el original queda disponible para otra carta o escena futura.

## Referencias de época y anatomía

- [T. rex y Cretácico tardío](https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html),
  [Estegosaurio y Jurásico tardío](https://www.nhm.ac.uk/discover/stegosaurus-interview-dinosaur-expert.html).
- [Dimetrodón, sinápsido anterior a los dinosaurios](https://www.nhm.ac.uk/discover/what-are-dinosaurs.html),
  [fósil de Placerias del Triásico](https://www.si.edu/object/nmnhpaleobiology_3448823).
- [Arquelón y sus mares cretácicos](https://www.nhm.ac.uk/discover/giant-prehistoric-turtles.html),
  [Elasmosaurio y plesiosaurios](https://www.nhm.ac.uk/discover/what-is-a-plesiosaur.html).
- [Cretoxyrhina en el Cretácico](https://ocean.si.edu/ocean-life/sharks-rays/sharks),
  [Xiphactinus](https://ocean.si.edu/through-time/xiphactinus),
  [Parapuzosia entre las amonitas](https://www.nhm.ac.uk/discover/what-is-an-ammonite.html).
- [Megalodón, mucho más reciente que los dinosaurios](https://www.nhm.ac.uk/discover/megalodon--the-truth-about-the-largest-shark-that-ever-lived.html),
  [Smilodon del Pleistoceno](https://www.nhm.ac.uk/discover/news/2022/march/one-of-earliest-sabre-toothed-mammals-discovered-usa.html),
  [mamuts y humanos](https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html).
