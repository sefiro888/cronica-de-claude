# Corsarios de la Niebla: diseño de cartas

**Estado: primera selección de nueve cartas registrada para pruebas locales; faltan el resto del dosier y el escenario propio.** Los valores pueden cambiar tras las partidas del propietario. La ilustración existente de cada nombre debe revisarse antes de incorporarla. No borrar alternativas.

Avance técnico parcial: el motor dispone de los marcadores experimentales `corsair-loot-draw`, `corsair-loot-shield` y `corsair-loot-nexus`: cada copia con una de estas habilidades puede robar, ganar escudo 1 o infligir 1 de daño al Nexo enemigo una vez por turno propio al destruir una unidad enemiga mediante daño atribuible. Las pruebas usan cartas sintéticas y comprueban bajas repetidas, silencio, contraataque en turno rival y activaciones simultáneas; el Capitán, el Guardián, el Navío y el resto del mazo todavía no están registrados. Quedan por implementar las otras variantes de Saqueo, sus elecciones y el comportamiento completo de todas las cartas.

La variante de Saqueo que escruta sigue pendiente: el Escrutinio actual se abre desde un evento visual después de resolver la acción. Si otro efecto simultáneo roba antes de abrirlo, puede presentar una carta distinta de la que correspondía al dispararse. Hay que definir el orden y preservar la elección real antes de activar esa variante.

El marcador experimental `corsair-mist-attack` aplica el bono al calcular un ataque iniciado en Niebla, sin modificar permanentemente la ficha. Una prueba con carta sintética contrasta previsión y combate y comprueba que el silencio elimina el bono. El Abordador todavía no está registrado.

Avance de elecciones: el motor y el panel táctico permiten elegir varias casillas distintas de Niebla y renunciar a las restantes. Hay pruebas sintéticas de resolución y de renuncia. Se han preparado también el marcador de curación tras Saqueo y una valoración básica de protección para la IA. Las cartas y el mazo de Corsarios aún no están registrados; este avance no equivale a una facción jugable.

## Reglas comunes propuestas

- Coste `G+B` significa G esencias genéricas y B de Bruma. Una fuente cuesta cero y produce una Bruma al agotarse, igual que las fuentes actuales.
- **Niebla:** marca una casilla hasta el comienzo del siguiente turno de quien la creó. Una unidad en ella recibe 1 menos de daño de ataques originados a dos o más casillas; mínimo 0. No reduce hechizos ni daño a estructuras. Ambas partes ven la casilla; varias marcas no acumulan reducción. Si se crea de nuevo, se sustituye su caducidad por la nueva.
- **Saqueo:** se activa una vez por turno de su dueño cuando una unidad enemiga es destruida por daño de una carta o unidad que controla. Cada habilidad indicada se resuelve por separado; destruir varias unidades a la vez no repite la misma habilidad ese turno.
- **Adyacente** significa una casilla ortogonal. Si se pide una casilla vacía debe estar dentro del tablero, sin unidad, estructura u obstáculo. Movimiento adicional no concede ataques extra. Los escudos y la curación usan las reglas existentes.

Las columnas de unidad son coste, ataque/vida, alcance y movimiento. Las frases entre comillas son sabor, no reglas. En las estructuras se indica resistencia.

## Fuente

**Fuente de Bruma** · común · coste 0. Agota esta fuente: genera 1 de Esencia de Bruma. «Hay rutas que solo el farol recuerda».

## Unidades

| Carta | Rareza | Coste | ATQ/VID | ALC | MOV | Reglas | Sabor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Vigía de la Niebla | Común | 1B | 1/2 | 2 | 2 | Al entrar, crea Niebla en su casilla. | «La costa no desapareció; aprendió a esconderse». |
| Timonel del Arrecife | Común | 1B | 2/2 | 1 | 2 | Al entrar, puedes mover otra unidad aliada adyacente a una casilla vacía adyacente a ella. | «Una cuarta a estribor puede salvar una vida». |
| Cartógrafo de Mareas Viejas | Infrecuente | 1G+1B | 1/3 | 1 | 2 | Al entrar, escruta 2. Si ocupa Niebla, roba 1 carta. | «Aquí el mapa termina. La ruta no». |
| Abordador del Velo | Común | 1G+1B | 3/2 | 1 | 2 | Impulso. Si empieza su ataque en Niebla, gana +1 Ataque durante ese ataque. | «Cuando ven el garfio, ya es tarde». |
| Contramaestre del Puerto Oculto | Infrecuente | 2G+1B | 2/4 | 1 | 2 | Saqueo: otra unidad aliada gana +1 Ataque hasta el final del turno. | «Reparte el botín antes de repartir órdenes». |
| Artillero de la Bruma | Infrecuente | 2G+1B | 2/3 | 3 | 1 | Al atacar desde Niebla, inflige 1 de daño al objetivo antes del daño de combate. | «La detonación llega después de la sorpresa». |
| Buzo del Naufragio | Común | 1G+1B | 2/3 | 1 | 2 | Al entrar, si tienes una carta en tu descarte, escruta 1. | «Cada naufragio guarda una segunda oportunidad». |
| Cocinero de a Bordo | Común | 1G+1B | 1/4 | 1 | 1 | Al comienzo de tu turno, cura 1 de Vida a otra unidad aliada adyacente dañada. | «Nadie lucha bien con el estómago vacío». |
| Navegante del Faro Roto | Infrecuente | 2G+1B | 2/3 | 1 | 3 | Una vez por turno, después de moverse, puede crear Niebla en la casilla que acaba de abandonar. | «Su brújula señala aquello que otros olvidan». |
| Espadachín del Muelle | Común | 1G+1B | 3/2 | 1 | 2 | Golpe veloz. | «La cubierta mojada decide quién sigue en pie». |
| Grumete de la Campana | Común | 1B | 1/2 | 1 | 2 | Al entrar, una unidad aliada adyacente gana +1 Ataque hasta el final del turno. | «Toca una vez por peligro y dos por gloria». |
| Guardián del Botín | Infrecuente | 2G+1B | 2/5 | 1 | 1 | Guardián. Saqueo: gana escudo 1. | «La llave duerme debajo de su almohada». |
| Capitán de la Quilla Negra | Rara | 3G+1B | 4/4 | 1 | 2 | Al entrar, crea Niebla en hasta dos casillas vacías. Saqueo: roba 1 carta. | «No hay puerto capaz de encadenar su barco». |
| Cazador de Recompensas | Rara | 2G+1B | 3/3 | 2 | 2 | La primera vez cada turno que destruye una unidad enemiga, roba 1 carta. | «Prefiere los contratos que tienen nombre». |
| Corsario de las Mil Tormentas | Mítica | 4G+2B | 5/5 | 2 | 3 | Impulso. Al atacar desde Niebla, inflige 2 de daño al Nexo enemigo. | «Ninguna tormenta consiguió reclamarlo». |

## Hechizos inmediatos

| Carta | Rareza | Coste | Reglas | Sabor |
| --- | --- | --- | --- | --- |
| Manto de Niebla | Común | 1B | Crea Niebla en hasta dos casillas elegidas. | «El mar borró los testigos». |
| Abordaje entre Brumas | Infrecuente | 1G+1B | Una unidad aliada en Niebla gana +2 Ataque hasta el final del turno y puede moverse una casilla. | «Tres garfios bastan para cambiar una bandera». |
| Rumbo Desconocido | Común | 1B | Escruta 2 y roba 1 carta. | «No todos los tesoros figuran en un mapa». |
| Tesoro del Naufragio | Infrecuente | 2G+1B | Roba 2 cartas. Si activaste Saqueo este turno, cura 2 de Vida a tu Nexo. | «El fondo del mar cobra por guardar secretos». |
| Emboscada del Faro | Infrecuente | 1G+1B | Inflige 3 de daño a una unidad enemiga. Si está en Niebla, inflige 4 en su lugar. | «La señal era para nosotros». |
| Señal de la Campana | Común | 1B | Una unidad aliada gana +2 Ataque hasta el final del turno. Crea Niebla en su casilla. | «Una campanada y todas las velas responden». |
| Escape entre Arrecifes | Infrecuente | 1G+1B | Mueve una unidad aliada hasta dos casillas a un destino legal y crea Niebla en su casilla final. No recupera su ataque. | «Quien conoce las rocas no teme la persecución». |
| La Última Travesía | Rara | 3G+2B | Inflige 2 de daño a cada unidad enemiga. Crea Niebla en las casillas de tus unidades supervivientes. | «No todos regresaron, pero la flota sí». |

## Estructuras

| Carta | Rareza | Coste | Resistencia | Reglas | Sabor |
| --- | --- | --- | --- | --- | --- |
| Faro del Puerto Oculto | Común | 1G+1B | 3 | Al comienzo de tu turno, crea Niebla en una casilla aliada ocupada elegida. | «Su luz se ve solo desde casa». |
| Muelle de las Cadenas | Común | 1G+1B | 4 | La primera unidad aliada que entra cada turno gana +1 Vida permanente. | «Las cadenas sujetan barcos, no voluntades». |
| Almacén de Botín | Infrecuente | 2G+1B | 3 | Saqueo: escruta 1. | «Hay un estante para cada historia». |
| Taberna del Sin Puerto | Infrecuente | 2G+1B | 4 | Al comienzo de tu turno, cura 1 de Vida a una unidad aliada dañada elegida. | «En esta mesa nadie pregunta de dónde vienes». |
| Astillero de Niebla | Infrecuente | 2G+1B | 4 | La primera vez que una unidad aliada entra en Niebla cada turno, gana escudo 1. | «Los mejores barcos se construyen lejos de las miradas». |
| Observatorio de las Rocas | Rara | 3G+1B | 4 | Al comienzo de tu turno, escruta 1. Si controlas una unidad en Niebla, roba 1 carta. | «Desde aquí incluso el horizonte tiene escondites». |
| Navío de la Quilla Negra | Mítica | 4G+2B | 6 | Al comienzo de tu turno, crea Niebla en hasta dos casillas elegidas. Saqueo: inflige 1 de daño al Nexo enemigo. | «Su sombra llega al puerto antes que su tripulación». |

## Comandante propuesto

**Marek, el Sin Puerto** · Nexo 35. Pasiva: la primera vez cada turno que una de tus unidades entra en Niebla, gana +1 Ataque hasta el final del turno. **Poder único — Marea de velos:** coste 2G+1B; crea Niebla en hasta tres casillas y roba 1 carta. Sabor: «El hogar es la cubierta que elegimos defender».

Pendiente: definir en el motor las decisiones de casilla, la caducidad de Niebla por creador, la interacción con ataques simultáneos, los eventos de Saqueo y la elección de la IA; implementar y probar cada texto antes de activar estas cartas.

## Selección inicial para probar

El mazo `Corsarios de la Niebla · prueba` contiene 50 cartas: 20 fuentes de Bruma y 30 cartas de ocho diseños. Están registrados Vigía, Abordador, Espadachín, Guardián, Capitán, Manto, Tesoro y Navío, además de la fuente. Marek tiene activo el poder de elegir tres casillas de Niebla y robar y su pasiva: la primera unidad propia que entra en Niebla cada turno obtiene +1 Ataque hasta el final de ese turno. La prueba usa el Vigía registrado y comprueba límite y caducidad. El Capitán permite elegir cualquier casilla no bloqueada, en lugar de exigir casilla vacía: variación provisional que figura en su texto. El escenario automático usa la costa de Marea provisionalmente. El marco y las ilustraciones se copiaron sin borrar los originales. No equivale al dosier completo.
