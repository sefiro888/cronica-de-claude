# Enanos de las Puertas Profundas: diseño propuesto

**Prototipo jugable parcial en local.** Once diseños registrados (fuente, siete unidades, un hechizo y dos estructuras), Brottor y mazo seleccionable de 50 cartas. Las otras veinte propuestas aún no están registradas. Las reglas de puertas y las jugadas del Cantero y Brottor pasan pruebas, así como la entrada a batalla a 1920 × 1080 y 1366 × 768. Falta una partida completa, revisión visual y equilibrio. El escenario automático usa Fundición provisionalmente. `G+U` indica esencias genéricas y del Umbral. A/V son ataque y vida; ALC, alcance; MOV, movimiento; RES, resistencia. Las frases son ambientación.

Avance parcial: hay una operación interna de creación de puertas con límite por propietario y validación de casillas; el motor puede abrirlas o cerrarlas, bloquear paso y tiro mientras estén cerradas y destruirlas con un ataque terrestre. El marcador experimental `dwarf-entry-gate` permite elegir una casilla adyacente al desplegar, y la pasiva propuesta de Brottor cura en la primera creación por turno. Existe una representación 3D provisional, una descripción para lectores de pantalla y controles en el panel lateral para abrir o cerrar las puertas propias. La acción de cambio se valida también en multijugador. Las pruebas usan cartas sintéticas y cubren elección, ocupación, límite, destrucción y empujes bloqueados. Aún faltan las cartas reales, la revisión visual y de usabilidad en partida, el resto de efectos y decisiones de la IA: la facción no está jugable.

La IA tiene una heurística inicial para abrir una puerta propia cuando habilita un ataque o es el único avance, y evita destruir sus propias puertas. No cubre todavía el cierre defensivo ni todas las consecuencias tácticas y necesita partidas de prueba con el mazo real.

Con cartas sintéticas se han comprobado además los bonos de Ataque condicionados a puertas propias cerradas y la curación del Bastión al comenzar el turno. Las cartas del catálogo definitivo aún no están conectadas a esos marcadores.

El marcador experimental `dwarf-extra-gate-toggle` permite a cada Maestro de Llaves conceder un cambio adicional por turno; se comprueban su consumo y el silencio tanto en el motor como al habilitar el control. Falta probarlo con la carta definitiva.

El marcador experimental `dwarf-spell-gate` permite crear una puerta mediante un hechizo y bloquea su lanzamiento si ya no hay una casilla válida o se alcanzó el límite. Las pruebas usan un hechizo sintético; Sellar el Umbral aún no está registrado.

Se ha preparado también `dwarf-first-move-shield` para la primera unidad que mueva cada propietario del Pasadizo en su turno. La prueba cubre dos movimientos consecutivos; la carta real aún no está registrada.

**Puerta:** obstáculo neutral colocado en casilla vacía, con 1 Resistencia, que bloquea a ambos bandos mientras está cerrado. Su creador puede abrirlo o cerrarlo una vez durante su turno, sin gastar acción de unidad, siempre que su casilla esté vacía; una puerta abierta permite el paso. Una unidad terrestre adyacente puede gastar su ataque para destruir una puerta cerrada de un golpe. Volador la atraviesa conforme a las reglas de obstáculos. Máximo tres puertas creadas por jugador; no se puede crear otra si ya controla tres. Destruir una puerta no cuenta como muerte de unidad. Al abandonar la partida su propietario, la puerta desaparece.

## Fuente

**Fuente del Umbral** · común · coste 0. Agota esta fuente: genera 1 de Esencia del Umbral. «Hasta la piedra guarda una llave».

## Unidades

| Carta | Rareza | Coste | A/V | ALC | MOV | Reglas | Frase |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cantero del Portón | Común | 1U | 1/3 | 1 | 2 | Al entrar, crea una puerta cerrada en una casilla vacía adyacente. | «La primera defensa es una piedra bien colocada». |
| Escudero de la Puerta | Común | 1U | 2/2 | 1 | 2 | Guardián. | «Su escudo es mayor que sus dudas». |
| Explorador del Umbral | Común | 1G+1U | 2/2 | 1 | 3 | Al entrar, escruta 1. | «Conoce el otro lado de cada cerradura». |
| Maestro de Llaves | Infrecuente | 2G+1U | 2/3 | 1 | 2 | Una vez durante tu turno puedes cambiar el estado de una puerta propia adicional. | «Cada llave tiene su historia». |
| Vigía de las Murallas | Común | 1G+1U | 2/3 | 2 | 1 | Mientras esté adyacente a una puerta propia cerrada, tiene +1 Ataque. | «Ve la amenaza antes que el horizonte». |
| Heraldo del Portón | Infrecuente | 1G+1U | 2/3 | 1 | 2 | Al entrar, otra unidad aliada adyacente gana +1 Ataque hasta el final del turno. | «Una nota basta para despertar la montaña». |
| Veterano de las Profundidades | Común | 2G+1U | 3/4 | 1 | 1 | Guardián. | «Ha resistido más inviernos que una muralla». |
| Guardián del Umbral | Infrecuente | 2G+1U | 2/5 | 1 | 1 | Guardián. Mientras esté adyacente a una puerta propia cerrada tiene +1 Ataque. | «Nadie cruza sin dar su nombre». |
| Tallador de Runas de Piedra | Infrecuente | 2G+1U | 2/3 | 1 | 2 | Al entrar, una estructura aliada recupera 2 de Resistencia. | «Cada marca sostiene otra piedra». |
| Constructor de Murallas | Infrecuente | 2G+1U | 2/4 | 1 | 1 | Al entrar, crea una puerta cerrada en una casilla vacía adyacente. | «Levanta caminos para quienes vendrán». |
| Lancero del Pasadizo | Común | 1G+1U | 3/2 | 2 | 2 | Si está adyacente a una puerta propia cerrada, tiene +1 Ataque. | «El pasillo estrecho favorece su lanza». |
| Centinela del Salón | Infrecuente | 2G+1U | 3/3 | 1 | 2 | Al entrar, gana escudo 1. | «Su puesto nunca queda vacío». |
| Portador del Gran Escudo | Rara | 3G+1U | 2/6 | 1 | 1 | Guardián. Al entrar, otra unidad aliada adyacente gana escudo 1. | «Su sombra protege a tres». |
| Defensor de los Ancestros | Rara | 3G+1U | 4/5 | 1 | 1 | Mientras controles una puerta cerrada, tiene +1 Ataque. | «Recuerda a quienes sostuvieron el umbral». |
| Coloso de las Puertas | Mítica | 4G+2U | 5/7 | 1 | 1 | Guardián. Al entrar, crea hasta dos puertas cerradas en casillas vacías adyacentes. | «Las puertas lo reconocen como hermano». |

## Hechizos

| Carta | Rareza | Coste | Reglas | Frase |
| --- | --- | --- | --- | --- |
| Sellar el Umbral | Común | 1U | Crea una puerta cerrada en una casilla vacía. | «Esta noche no». |
| Abrir las Puertas | Común | 1U | Abre hasta dos puertas propias. Una unidad aliada gana +1 Movimiento hasta el final del turno. | «Ahora avanzamos nosotros». |
| Alarma del Baluarte | Infrecuente | 1G+1U | Tus unidades ganan escudo 1. | «La montaña respondió al cuerno». |
| Cerco de Escudos | Infrecuente | 2G+1U | Dos unidades aliadas elegidas ganan escudo 2 cada una. | «Codo con codo, el acero se vuelve hogar». |
| Última Línea | Rara | 2G+1U | Una unidad aliada gana +2/+2 permanente y Guardián. | «La retirada termina aquí». |
| Camino Seguro | Común | 1U | Mueve una unidad aliada una casilla a un destino legal; gana escudo 1. | «Deja una luz para los que siguen». |
| Juramento del Portero | Infrecuente | 1G+1U | Una unidad aliada gana +1/+2 permanente. Si está adyacente a una puerta propia, roba 1 carta. | «Mi turno dura hasta que regresen». |
| La Puerta Resiste | Rara | 2G+1U | Repara 3 de Resistencia a una estructura aliada y cura 3 de Vida a tu Nexo. | «Aún quedan manos para sostenerla». |

## Estructuras

| Carta | Rareza | Coste | RES | Reglas | Frase |
| --- | --- | --- | --- | --- | --- |
| Puerta de los Ancestros | Común | 1G+1U | 4 | Al entrar, crea una puerta cerrada en una casilla vacía adyacente. | «Toda bisagra recuerda». |
| Sala de las Llaves | Infrecuente | 2G+1U | 4 | Al comienzo de tu turno, si controlas una puerta cerrada, escruta 1. | «Cada llave espera a quien la merece». |
| Muralla del Salón | Común | 1G+1U | 5 | Al entrar, una unidad aliada adyacente gana escudo 1. | «La piedra protege a la piedra». |
| Atalaya de Piedra | Infrecuente | 2G+1U | 4 | Al comienzo de tu turno, inflige 1 de daño a la unidad enemiga más cercana; en empate, eliges. | «Sus centinelas nunca dejan de observar». |
| Bastión del Umbral | Rara | 3G+1U | 5 | Al comienzo de tu turno, cura 1 de Vida a tu Nexo por cada puerta propia cerrada, máximo 2. | «Cada cierre compra un amanecer». |
| Pasadizo de los Clanes | Infrecuente | 2G+1U | 4 | La primera unidad aliada que muevas cada turno gana escudo 1 al finalizar el movimiento. | «Todos los clanes encuentran su camino». |
| Gran Puerta Profunda | Mítica | 4G+2U | 7 | Al entrar, crea hasta dos puertas cerradas en casillas vacías adyacentes. Al comienzo de tu turno, repara 1 a esta estructura. | «Tras ella descansa una ciudad entera». |

## Comandante

**Brottor, guardián del umbral** · Nexo 35. Pasiva: la primera vez en cada uno de tus turnos que creas una puerta, tus unidades junto a ella ganan escudo 1 y tu Nexo se cura 1. **Poder único — Las puertas resisten:** 2G+1U; crea hasta dos puertas cerradas en casillas vacías y tus unidades ganan escudo 2. «Una puerta abierta también es una promesa».

Pendiente: decidir cómo seleccionar puertas y casillas en interfaz y enseñar a la IA a abrir, cerrar y destruir; implementar y probar todas las reglas antes de activar las cartas.
