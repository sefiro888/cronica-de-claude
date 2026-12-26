# Pueblo de los Hongos Luminosos: diseño propuesto

**Prototipo jugable parcial en local.** Hay once diseños registrados (fuente, nueve unidades y Santuario), Lumino y un mazo seleccionable de 50 cartas. Las otras veinte propuestas del dosier siguen sin registrar. Las pruebas de red y poder pasan, así como la entrada a batalla a 1920 × 1080 y 1366 × 768; falta revisar partidas completas y el equilibrio. El escenario automático usa Arboleda provisionalmente. Coste `G+M`: genérico y Micelio. Las unidades indican ataque/vida, alcance y movimiento; las estructuras, resistencia. Las frases son ambientación.

Avance parcial: el motor identifica redes de unidades y estructuras propias mediante el marcador experimental `mycelium-node`, admite bonos de Ataque por redes de dos o tres piezas, alcance adicional y Vida máxima mientras haya conexión. Las pruebas usan cartas sintéticas, comprueban conexión transitiva, separación, enemigos y silencio, caída al perder el último punto de apoyo, y contrastan previsión y combate. Faltan las elecciones, el resto de habilidades y las cartas reales; la facción aún no está jugable.

También hay marcadores experimentales para robar al comenzar el turno si la fuente está conectada y para curar a otra unidad dañada de su red. La curación automática elige la unidad con mayor daño; deberá revisarse cuando el texto exija una elección del jugador. Las pruebas distinguen piezas conectadas y aisladas.

Al desplegar una unidad conectada se prepararon también la pasiva propuesta de Lumino y los efectos de entrada del Nido y el Santuario, limitados a una activación por fuente y turno. Las comprobaciones siguen usando cartas sintéticas y no cubren todavía todas las formas de invocar unidades.

El diálogo táctico admite una elección de otra unidad de la misma red para curarla o darle +1/+1 permanente al entrar un Sanador o Tejedor experimental. Hay pruebas de conexión, exclusión de unidades aisladas y resultados; siguen pendientes las cartas reales y la revisión visual.

El tablero puede dibujar enlaces dorados provisionales entre piezas de Hongos vecinas del mismo bando. La selección de enlaces se ha probado con redes sintéticas; queda pendiente revisar su aspecto y legibilidad con las cartas reales en partida.

**Red:** una unidad forma parte de la misma red que otra si están conectadas mediante unidades o estructuras aliadas de Hongos en casillas ortogonalmente adyacentes. La conexión se recalcula al entrar, moverse o salir una ficha; nunca atraviesa casillas vacías ni enemigas. Una pieza aislada constituye una red de una pieza. Los bonos indicados como permanentes permanecen al separarse. Ningún efecto se acumula consigo mismo salvo que el texto lo diga.

## Fuente

**Fuente de Micelio** · común · coste 0. Agota esta fuente: genera 1 de Esencia de Micelio. «Bajo cada raíz, la comunidad escucha».

## Unidades

| Carta | Rareza | Coste | ATQ/VID | ALC | MOV | Reglas | Frase |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Jardinero de Esporas | Común | 1M | 1/3 | 1 | 2 | Al entrar, cura 1 a otra unidad aliada de su red. | «Cultiva luz donde nadie miraba». |
| Explorador de las Geodas | Común | 1M | 2/2 | 1 | 2 | Al entrar, escruta 1. | «Cada cristal guarda una dirección». |
| Guardián del Micelio | Común | 1G+1M | 2/4 | 1 | 1 | Guardián. Mientras comparta red con otra pieza, tiene +1 Vida máxima. | «Sus raíces llegan antes que sus pasos». |
| Constructor del Micelio | Infrecuente | 1G+1M | 2/3 | 1 | 2 | Al entrar, una estructura aliada de su red recupera 2 de Resistencia. | «Todo puente empieza por un hilo». |
| Portador de Luz Esporada | Común | 1G+1M | 2/2 | 2 | 2 | Al entrar, otra unidad aliada de su red gana +1 Ataque hasta el final del turno. | «Lleva el alba bajo tierra». |
| Vigía del Puente Vivo | Infrecuente | 2G+1M | 2/4 | 2 | 1 | Mientras comparta red con otra pieza, tiene +1 Alcance. | «Observa donde terminan las raíces». |
| Maestro Cultivador | Infrecuente | 2G+1M | 2/4 | 1 | 1 | Al comienzo de tu turno, cura 1 a otra unidad aliada dañada de su red. | «Crecer también es una forma de cuidar». |
| Caminante de Raíces | Común | 1G+1M | 2/3 | 1 | 3 | Impulso. | «Ningún sendero permanece quieto». |
| Sanador de la Comunidad | Infrecuente | 2G+1M | 1/4 | 1 | 2 | Al entrar, cura 2 a otra unidad aliada de su red. | «Una herida de uno preocupa a todos». |
| Corredor del Estanque | Común | 1G+1M | 3/2 | 1 | 3 | Si comparte red con otra pieza al atacar, gana +1 Ataque durante ese ataque. | «La superficie apenas llega a tocarlo». |
| Anciano de las Geodas | Rara | 3G+1M | 2/5 | 2 | 1 | Al comienzo de tu turno, si comparte red con otra pieza, escruta 1. | «Escuchó crecer la piedra». |
| Defensor de las Láminas | Infrecuente | 2G+1M | 3/4 | 1 | 1 | Guardián. Al entrar, gana escudo 1 si comparte red con otra pieza. | «Sus láminas resisten como escudos». |
| Mensajero de la Red | Común | 1M | 1/2 | 1 | 3 | Al entrar, otra unidad aliada de su red gana +1 Movimiento hasta el final del turno. | «Una noticia viaja por mil raíces». |
| Tejedor de Filamentos | Rara | 2G+1M | 2/3 | 2 | 2 | Al entrar, otra unidad aliada de su red gana +1/+1 permanente. | «Anuda fuerzas, no destinos». |
| Coloso de la Caverna | Mítica | 4G+2M | 5/6 | 1 | 1 | Guardián. Si comparte red con al menos otras dos piezas aliadas, tiene +2 Ataque. | «El techo tiembla cuando protege a los suyos». |

## Hechizos

| Carta | Rareza | Coste | Reglas | Frase |
| --- | --- | --- | --- | --- |
| Espora Protectora | Común | 1M | Una unidad aliada gana escudo 2. | «Lo frágil también sabe proteger». |
| Canto de los Filamentos | Común | 1G+1M | Una unidad aliada y hasta otra unidad aliada de su red ganan +1 Ataque hasta el final del turno. | «Una voz encuentra a las demás». |
| Resplandor Subterráneo | Infrecuente | 1G+1M | Cura 3 a una unidad aliada; escruta 1. | «La oscuridad no siempre es ausencia». |
| Enlace Vivo | Infrecuente | 1G+1M | Mueve una unidad aliada una casilla a un destino legal. Si queda conectada a otra pieza, gana +1/+1 permanente. | «El camino se forma al encontrarse». |
| Ecos de la Comunidad | Infrecuente | 2G+1M | Roba 1 carta; roba otra si controlas una red de al menos tres piezas. | «Una memoria pertenece a todos». |
| Luz entre Sombras | Común | 1M | Inflige 2 de daño a una unidad enemiga. | «Hasta la sombra conoce el brillo». |
| Floración del Valle | Rara | 3G+1M | Cura 2 a todas tus unidades y repara 2 a tus estructuras. | «La caverna despertó de golpe». |
| La Gran Conexión | Mítica | 4G+2M | Elige una unidad aliada: ella y las demás unidades aliadas de su red ganan +2/+2 permanente. | «Miles de caminos, una sola promesa». |

## Estructuras

| Carta | Rareza | Coste | Resistencia | Reglas | Frase |
| --- | --- | --- | --- | --- | --- |
| Torre de las Raíces | Común | 1G+1M | 4 | Al comienzo de tu turno, cura 1 a una unidad aliada dañada de su red. | «Sus cimientos buscan compañía». |
| Huerto de la Caverna | Común | 1G+1M | 3 | Al comienzo de tu turno, cura 1 de Vida a tu Nexo. | «Alimenta a quienes mantienen la luz». |
| Puente de Filamentos | Infrecuente | 2G+1M | 4 | Cuenta como pieza de Hongos para conectar la red. Al entrar, escruta 1. | «El abismo no interrumpe la conversación». |
| Santuario de Esporas | Infrecuente | 2G+1M | 4 | La primera unidad aliada que entra en su red cada turno gana escudo 1. | «Cada recién llegado encuentra refugio». |
| Observatorio de Geodas | Rara | 3G+1M | 4 | Al comienzo de tu turno, si comparte red con otra pieza, roba 1 carta. | «Las estrellas también crecen bajo la tierra». |
| Nido de Luz | Infrecuente | 2G+1M | 3 | La primera unidad aliada que entra en su red cada turno gana +1 Vida permanente. | «La primera luz siempre se comparte». |
| Corazón del Micelio | Mítica | 4G+2M | 6 | Al comienzo de tu turno, otra unidad aliada de su red elegida gana +1/+1 permanente. | «Ninguna raíz late sola». |

## Comandante

**Lumino, voz de la red** · Nexo 35. Pasiva: la primera vez en cada uno de tus turnos que una unidad aliada entra conectada a otra pieza de Hongos, gana escudo 1 y cura 1 a tu Nexo. **Poder único — Comunidad floreciente:** 2G+1M; elige una unidad aliada; ella y las demás unidades aliadas de su red ganan +1/+1 permanente. «Un pueblo entero responde a cada llamada».

Pendiente: implementar conectividad, bonos continuos y máximos de Vida, decisiones de objetivos y comportamiento de IA. La separación de redes y la pérdida de Vida máxima deben resolver destrucciones con las mismas reglas que el motor existente.
