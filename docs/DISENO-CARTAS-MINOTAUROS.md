# Reyes Minotauro: diseño propuesto

**Prototipo jugable parcial.** Hay once diseños registrados, Dhorak y una baraja de 50 cartas. Carga, Arena de los Reyes, Desafío de Honor y el poder de Dhorak tienen reglas conectadas al motor y pruebas con cartas reales. El escenario automático usa provisionalmente la Acrópolis de Olimpo. Las demás cartas del dossier siguen siendo propuestas; faltan escenario propio, revisión de IA y equilibrio. `G+L`: esencias genéricas y del Laberinto. A/V: ataque/vida; ALC: alcance; MOV: movimiento; RES: resistencia. Las frases son sabor.

Avance parcial: el motor registra una Carga tras un movimiento propio recto de al menos dos casillas con recorrido despejado y admite el marcador experimental `minotaur-charge-attack`. El bono solo se aplica al primer ataque posterior. Hay marcadores para la primera Carga potenciada por la arena, la pasiva propuesta de Dhorak y el daño adicional del hechizo condicionado a haber cargado, incluso después del ataque. Las pruebas usan cartas sintéticas y comprueban empujes, trayectos cortos y obstáculos; faltan las cartas reales, las demás habilidades, indicadores e IA. La facción todavía no está jugable.

**Carga:** una unidad ha cargado si en su movimiento propio de este turno recorrió al menos dos casillas en línea recta ortogonal, sin cambiar de dirección. No cuentan empujes ni teletransportes. Una casilla ocupada u obstáculo bloquea el recorrido conforme a las reglas de movimiento; no se atraviesan fichas. Las bonificaciones de carga indicadas para un ataque se aplican solo al primer ataque realizado después de ese movimiento, y desaparecen al terminar el turno. El movimiento no concede un ataque extra.

## Fuente

**Fuente del Laberinto** · común · coste 0. Agota esta fuente: genera 1 de Esencia del Laberinto. «Toda senda empieza en el corazón de la piedra».

## Unidades

| Carta | Rareza | Coste | A/V | ALC | MOV | Reglas | Frase |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Guerrero del Umbral | Común | 1L | 2/2 | 1 | 2 | Carga: +1 Ataque durante el ataque. | «El primer paso ya es un desafío». |
| Heraldo de los Reyes | Común | 1G+1L | 2/3 | 1 | 2 | Al entrar, otra unidad aliada gana +1 Ataque hasta final del turno. | «Su voz anuncia a cada casa». |
| Veterano de la Arena | Común | 2G+1L | 3/4 | 1 | 2 | Guardián. | «Las cicatrices recuerdan todos sus nombres». |
| Arquitecto del Laberinto | Infrecuente | 2G+1L | 2/4 | 1 | 1 | Al entrar, una estructura aliada recupera 2 de Resistencia. | «Diseña caminos para volver a casa». |
| Guardia del Pasaje | Común | 1G+1L | 2/4 | 1 | 1 | Guardián. | «Una puerta, un juramento». |
| Campeón de Bronce | Rara | 3G+1L | 4/4 | 1 | 2 | Carga: +2 Ataque durante el ataque. | «El bronce conoce su forma». |
| Juez de los Desafíos | Infrecuente | 2G+1L | 2/4 | 1 | 2 | Al entrar, una unidad aliada gana escudo 2. | «El honor necesita testigos». |
| Lancero del Corredor | Común | 1G+1L | 3/2 | 2 | 2 | Carga: +1 Ataque durante el ataque. | «Una línea libre es una invitación». |
| Defensor de las Puertas | Infrecuente | 2G+1L | 2/5 | 1 | 1 | Guardián. Al entrar, gana escudo 1. | «La salida está detrás de él». |
| Portaescudo del Laberinto | Infrecuente | 2G+1L | 2/4 | 1 | 2 | Al entrar, otra unidad aliada adyacente gana escudo 1. | «Un escudo puede proteger dos historias». |
| Caminante del Laberinto | Común | 1G+1L | 2/3 | 1 | 3 | Impulso. | «Conoce hasta las vueltas olvidadas». |
| Heredero del Asta Rota | Rara | 2G+1L | 3/3 | 1 | 2 | Al recibir daño y sobrevivir por primera vez cada turno, gana +1/+1 permanente. | «Una derrota no decide una vida». |
| Vigía de la Arena | Común | 1L | 1/3 | 2 | 2 | Al entrar, escruta 1. | «Desde lo alto ve comenzar los desafíos». |
| Señor de la Puerta | Rara | 3G+1L | 4/5 | 1 | 2 | Guardián. Carga: +1 Ataque durante el ataque. | «Abre sus puertas a quien se atreve». |
| Titán de los Pasajes | Mítica | 4G+2L | 6/6 | 1 | 2 | Perforar. Carga: +2 Ataque durante el ataque. | «Cuando avanza, hasta la piedra escucha». |

## Hechizos

| Carta | Rareza | Coste | Reglas | Frase |
| --- | --- | --- | --- | --- |
| El Último Desafío | Rara | 2G+1L | Una unidad aliada gana +3 Ataque hasta final de turno y escudo 2. | «Un último paso ante todos». |
| Carga del Rey | Común | 1L | Una unidad aliada gana +2 Movimiento hasta final de turno. | «La arena se abre ante el rey». |
| Grito de la Arena | Común | 1L | Una unidad aliada gana +2 Ataque hasta final de turno. | «Las gradas responden». |
| Cerrar el Pasaje | Infrecuente | 1G+1L | Una unidad enemiga pierde 2 Movimiento hasta final de su próximo turno, mínimo 0. | «El camino dejó de ser suyo». |
| Furia del Campeón | Infrecuente | 1G+1L | Una unidad aliada gana +2/+2 permanente. | «La victoria empieza con una decisión». |
| Desafío de Honor | Infrecuente | 1G+1L | Inflige 3 de daño a una unidad enemiga. Si controlas una unidad que ha cargado este turno, inflige 4 en su lugar. | «Que la arena decida». |
| Rugido del Laberinto | Rara | 3G+1L | Tus unidades ganan +2 Ataque hasta final de turno. | «La piedra devolvió mil voces». |
| La Gran Embestida | Mítica | 4G+2L | Tus unidades ganan +2 Movimiento y Perforar hasta final de turno. | «Las puertas no detienen al horizonte». |

## Estructuras

| Carta | Rareza | Coste | RES | Reglas | Frase |
| --- | --- | --- | --- | --- | --- |
| Arena de los Reyes | Común | 1G+1L | 4 | La primera unidad aliada que cargas cada turno gana +1 Ataque hasta final de turno. | «Cada casa tiene un lugar en las gradas». |
| Puerta del Laberinto | Común | 1G+1L | 5 | Al entrar, una unidad aliada adyacente gana escudo 1. | «Cada puerta pregunta quién eres». |
| Salón de los Escudos | Infrecuente | 2G+1L | 4 | Al comienzo de tu turno, una unidad aliada dañada elegida recupera 1 Vida. | «Cada escudo guarda una historia». |
| Corredor de Bronce | Infrecuente | 2G+1L | 4 | La primera unidad aliada que mueves cada turno gana +1 Ataque hasta final de turno. | «El eco anuncia su paso». |
| Gradas de los Clanes | Infrecuente | 2G+1L | 4 | Al comienzo de tu turno, escruta 1. | «Ningún desafío se celebra en soledad». |
| Tumba de los Campeones | Rara | 3G+1L | 5 | La primera vez cada turno que muere una unidad aliada, cura 1 de Vida a tu Nexo. | «Sus nombres sostienen a los vivos». |
| Corazón del Laberinto | Mítica | 4G+2L | 6 | Al comienzo de tu turno, una unidad aliada elegida gana +1/+1 permanente. | «Todos los caminos recuerdan su centro». |

## Comandante

**Dhorak, rey del umbral de arena** · Nexo 35. Pasiva: la primera vez en cada uno de tus turnos que una unidad aliada carga, gana escudo 1. **Poder único — El desafío del rey:** 2G+1L; tus unidades ganan +1 Ataque y +1 Movimiento hasta final de turno y tu Nexo recupera 2 de Vida. «El honor se demuestra avanzando».

Pendiente: comprobar en el motor el historial de movimiento, la activación de Carga y su consumo, la vista previa de ataque y las decisiones de IA antes de activar el mazo.
