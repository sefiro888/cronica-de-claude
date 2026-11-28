# Centauros de las Grandes Llanuras: diseño propuesto

**Prototipo jugable parcial en local.** Once diseños registrados (fuente, ocho unidades, un hechizo y una estructura), Sairon y mazo de 50 cartas. Las otras veinte propuestas no están registradas. Marcha, Retirada y el poder usan reglas reales del motor; las pruebas de marcha y poder pasan, y la selección llega a batalla a 1920 × 1080 y 1366 × 768. Faltan partidas completas, equilibrio y escenario propio; el escenario automático usa Barranco de las Bestias provisionalmente. `G+H` son esencias genéricas y del Horizonte. A/V: ataque/vida; ALC: alcance; MOV: movimiento; RES: resistencia. Las frases son sabor.

Avance parcial: el motor registra el turno de un movimiento propio normal o elegido por efecto y admite marcadores experimentales para Ataque en marcha, escudo tras moverse, el aura de otras unidades en marcha y el primer movimiento potenciado por Sairon y los estandartes. La retirada experimental ofrece, tras el combate, una casilla legal a la atacante superviviente o permite renunciar, sin recuperar el ataque; usa el diálogo táctico existente. Las pruebas usan cartas sintéticas, comprueban que el empuje enemigo no cuenta, que la bonificación temporal caduca y que el silencio afecta al aura, y comparan previsión y combate. Faltan la revisión visual y estratégica de la retirada, otras vías de movimiento, las cartas reales y el mazo; la facción no está jugable.

**En marcha:** una unidad está en marcha si efectuó un movimiento propio legal en este turno. Un empuje enemigo no cuenta. Un movimiento adicional no restablece el ataque ni permite superar otros límites. **Retirada:** después de resolver su ataque y cualquier contraataque, si sigue viva, puede moverse una casilla ortogonal vacía legal; como máximo una retirada por unidad y turno, sin recuperar ataque. Toda referencia a «este turno» termina al ceder el turno.

## Fuente

**Fuente del Horizonte** · común · coste 0. Agota esta fuente: genera 1 de Esencia del Horizonte. «El camino comienza donde termina la vista».

## Unidades

| Carta | Rareza | Coste | A/V | ALC | MOV | Reglas | Frase |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mensajero de la Llanura | Común | 1H | 1/2 | 1 | 3 | Impulso. | «Ninguna noticia duerme en la hierba». |
| Arquero de la Colina | Común | 1G+1H | 2/2 | 2 | 2 | En marcha: +1 Ataque durante su ataque. | «Dispara donde estará la presa». |
| Lancero del Campamento | Común | 1H | 2/3 | 1 | 2 | Guardián. | «La casa viaja con quienes la defienden». |
| Rastreador de las Hierbas | Común | 1G+1H | 2/3 | 1 | 3 | Al entrar, escruta 1. | «Una brizna doblada cuenta una historia». |
| Guardián de las Tiendas | Infrecuente | 2G+1H | 2/5 | 1 | 2 | Guardián. Al entrar, otra unidad aliada adyacente gana escudo 1. | «Nadie duerme solo bajo su guardia». |
| Sanador del Rebaño | Infrecuente | 2G+1H | 1/4 | 1 | 2 | Al entrar, cura 3 a otra unidad aliada. | «Sabe qué raíces curan sin detener la marcha». |
| Vigía del Horizonte | Común | 1G+1H | 2/3 | 2 | 2 | Al entrar, escruta 1. | «La tormenta todavía es un punto». |
| Constructor de Estandartes | Infrecuente | 2G+1H | 2/3 | 1 | 2 | Al entrar, otra unidad aliada gana +1 Movimiento hasta final de turno. | «Cada cinta señala un hogar». |
| Corredor del Río | Común | 1G+1H | 3/2 | 1 | 3 | Impulso. | «Cruza antes de que el agua vuelva a cerrarse». |
| Jinete de la Tormenta | Rara | 3G+1H | 4/3 | 1 | 3 | En marcha: +2 Ataque durante su ataque. | «Galopa con el trueno a la zaga». |
| Arquero de la Luna | Infrecuente | 2G+1H | 3/2 | 2 | 3 | Retirada. | «Sus flechas llegan antes que la luz». |
| Heraldo de las Tribus | Rara | 3G+1H | 3/4 | 1 | 3 | Al entrar, tus otras unidades ganan +1 Movimiento hasta el final del turno. | «Tres estandartes, una llamada». |
| Defensor de la Caravana | Infrecuente | 2G+1H | 2/5 | 1 | 2 | Guardián. En marcha: gana escudo 1 tras moverse. | «Su escudo viaja al final de la fila». |
| Veterano del Alba | Rara | 3G+1H | 4/4 | 2 | 2 | Retirada. En marcha: +1 Ataque durante su ataque. | «Recuerda cada amanecer que mereció defender». |
| Señor de las Grandes Llanuras | Mítica | 4G+2H | 5/5 | 2 | 3 | Impulso. Tus otras unidades en marcha tienen +1 Ataque. | «Su reino no tiene muros». |

## Hechizos

| Carta | Rareza | Coste | Reglas | Frase |
| --- | --- | --- | --- | --- |
| Carga de las Llanuras | Común | 1H | Una unidad aliada gana +2 Ataque hasta el final del turno. | «La hierba se abre ante ellos». |
| Flecha en Movimiento | Común | 1G+1H | Inflige 3 de daño a una unidad enemiga. Si controlas una unidad en marcha, inflige 4 en su lugar. | «La flecha no necesita detenerse». |
| Rumbo al Horizonte | Común | 1H | Una unidad aliada gana +2 Movimiento hasta final de turno. | «Siempre queda terreno por descubrir». |
| Vuelta entre Hierbas | Infrecuente | 1G+1H | Mueve una unidad aliada hasta dos casillas a un destino legal. No recupera su ataque. | «Donde hubo una huella aparecen dos». |
| Alarma de la Caravana | Infrecuente | 1G+1H | Tus unidades ganan escudo 1. | «El cuerno reúne a la familia». |
| Lluvia de Flechas | Rara | 3G+1H | Inflige 2 de daño a todas las unidades enemigas. | «El cielo se oscureció sin nubes». |
| Retirada Fingida | Infrecuente | 1G+1H | Una unidad aliada gana +1 Ataque y Retirada hasta el final del turno. | «Retroceder también puede abrir camino». |
| El Gran Galope | Mítica | 4G+2H | Tus unidades ganan +2 Ataque y +1 Movimiento hasta el final del turno. | «La llanura entera empezó a moverse». |

## Estructuras

| Carta | Rareza | Coste | RES | Reglas | Frase |
| --- | --- | --- | --- | --- | --- |
| Campamento de las Tribus | Común | 1G+1H | 4 | Al comienzo de tu turno, cura 1 de Vida a tu Nexo. | «El hogar se levanta antes del alba». |
| Estandarte del Viento | Infrecuente | 2G+1H | 3 | La primera unidad aliada que mueves cada turno gana +1 Ataque hasta final de turno. | «Nadie pierde de vista a su tribu». |
| Tienda del Sanador | Común | 1G+1H | 4 | Al comienzo de tu turno, cura 1 a una unidad aliada dañada elegida. | «Siempre queda una cama para quien vuelve». |
| Mirador de la Llanura | Infrecuente | 2G+1H | 4 | Al comienzo de tu turno, escruta 1. | «Desde aquí se ve llegar el mañana». |
| Corral de la Caravana | Infrecuente | 2G+1H | 4 | La primera unidad aliada que entra cada turno gana +1 Vida permanente. | «Las cargas descansan bajo vigilancia». |
| Círculo de los Ancianos | Rara | 3G+1H | 4 | Al comienzo de tu turno, si controlas tres unidades, roba 1 carta. | «Cada ruta se decide escuchando». |
| Refugio del Horizonte | Mítica | 4G+2H | 6 | Al comienzo de tu turno, tus unidades ganan +1 Movimiento hasta el final del turno. | «La última tienda siempre espera a los rezagados». |

## Comandante

**Sairon, explorador del horizonte** · Nexo 35. Pasiva: la primera vez en cada uno de tus turnos que mueves una unidad aliada, gana +1 Ataque hasta el final del turno. **Poder único — La llanura despierta:** 2G+1H; tus unidades ganan +1 Ataque y +1 Movimiento hasta el final del turno; roba 1 carta. «Un horizonte compartido nunca está lejos».

Pendiente: implementar movimiento propio, oportunidad de retirada, decisiones de casilla y IA; probar efectos que alteran movimiento y ataques antes de activar el mazo.
