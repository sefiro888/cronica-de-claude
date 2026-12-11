/**
 * Historias desbloqueables por carta (checklist 111, elegida por el
 * propietario el 11 dic.). Cada carta mítica tiene una historia que amplía su
 * frase de ambientación; se desbloquea en la Galería al jugarla
 * `STORY_UNLOCK_PLAYS` veces. Textos originales.
 *
 * Las cartas sin historia escrita muestran igualmente su crónica personal
 * (veces jugada, bajas, Nexos derribados) desde `cardStats`.
 */
export const STORY_UNLOCK_PLAYS = 3

export const CARD_STORIES: Readonly<Record<string, string>> = {
  // Corsarios de la Niebla
  'corsarios-corsario-de-las-mil-tormentas': 'Dicen que ha cruzado mil tormentas, pero él solo cuenta las que perdió. Navega de noche con una sola linterna verde, y los puertos que la ven no saben si encender la suya o apagarla.',
  'corsarios-navio-de-la-quilla-negra': 'Nadie recuerda quién lo botó. Cada capitán que lo manda jura que el barco elige el rumbo, y ninguno ha conseguido llevarlo a un puerto donde no hubiera algo que saquear.',
  // Pueblo de los Hongos Luminosos
  'hongos-la-gran-conexion': 'Una vez por generación, todas las raíces de la caverna se tocan a la vez. Durante un instante, cada habitante siente lo que sienten los demás, y nadie vuelve a estar solo del todo.',
  'hongos-corazon-del-micelio': 'Late tan despacio que hace falta una vida entera para oír dos latidos. Los ancianos se sientan a su lado para que el último que escuchen sea ese.',
  'hongos-coloso-de-la-caverna': 'Brotó bajo el techo más bajo de la caverna y creció hasta sostenerlo. Si algún día se mueve, la cueva tendrá que decidir si se cae o aprende a sostenerse sola.',
  // Enanos de las Puertas Profundas
  'enanos-gran-puerta-profunda': 'Se tardó cuatro generaciones en tallarla y tiene escritos los nombres de todos los que la defendieron. Queda sitio para muchos más: los canteros fueron previsores.',
  'enanos-coloso-de-las-puertas': 'Es de la misma piedra que la Gran Puerta, sacada de la misma veta. Cuando la puerta se cierra, él se sienta delante; cuando se abre, es el primero en salir.',
  // Centauros de las Grandes Llanuras
  'centauros-el-gran-galope': 'Una vez al año, todas las caravanas corren juntas de un extremo de la llanura al otro. Quien se queda atrás no es castigado: simplemente, ese año no ha visto el mundo entero.',
  'centauros-refugio-del-horizonte': 'No tiene paredes, solo postes y lonas que se levantan en una tarde. Lo que lo convierte en refugio es que todos saben dónde estará la próxima luna.',
  'centauros-senor-de-las-grandes-llanuras': 'No heredó el título: lo ganó llegando el primero a todos los horizontes. Gobierna desde el lomo, y su consejo se reúne al galope.',
  // Reyes Minotauro
  'minotauros-la-gran-embestida': 'En la arena se dibuja una línea recta de punta a punta. El que la recorre entera sin detenerse es aclamado; el que se detiene, aprende por qué se llama embestida.',
  'minotauros-corazon-del-laberinto': 'En el centro del laberinto no hay un monstruo, sino un trono vacío. Cada rey minotauro lo busca, y el que lo encuentra descubre que ya no quiere salir.',
  'minotauros-titan-de-los-pasajes': 'Abre pasillos donde no los había, a fuerza de cuernos. Los mapas del laberinto se rehacen cada vez que pasa, y nadie se queja.',
  // Horda de Ceniza
  'el-que-vuelve-de-la-pila': 'Lo dieron por muerto tres veces y las tres salió de la pila de caídos pidiendo su parte. La horda ya no lo cuenta entre los vivos ni entre los muertos: lo cuenta aparte.',
  'la-ultima-carga': 'Cuando la horda sabe que no ganará, no se retira: carga. Los cronistas de otros pueblos lo llaman locura; la horda lo llama acabar bien.',
  'rinoceronte-de-guerra': 'Lo entrenaron para una sola cosa y la aprendió demasiado bien. Ahora la horda camina detrás de él a cierta distancia y lo llama, con respeto, el Abrelatas.',
  'el-gran-tumulo': 'Cada guerrero que no vuelve deja su casco en el túmulo, y cada enemigo vencido, el suyo. Desde lejos parece una colina; de cerca, una conversación que no termina.',
  // La Era de los Colosos
  'el-tirano-de-las-marismas': 'Nadie lo ha visto entero: solo el lomo saliendo del agua y la estela que deja. En las marismas no se pesca los días en que el agua está demasiado quieta.',
  'hatzegopteryx-de-la-isla': 'En una isla sin rivales, el más alto también era el que caminaba. Cuando por fin echó a volar, no fue para huir: fue para ver si había algo más grande al otro lado del mar.',
  'la-larga-migracion': 'Las manadas siguen rutas que trazaron sus abuelas cuando el mundo era otro. Algunas terminan en lugares que ya no existen, y aun así llegan y esperan.',
  'la-estrella-que-cae': 'Todas las especies miraron arriba esa noche. Fue la última vez que compartieron algo, y la primera en que el cielo les pareció pequeño.',
  'tiranosaurio-rex-el-ultimo-rey': 'Fue el último en reinar antes de que cayera la estrella. No llegó a saberlo, y siguió cazando con la misma calma hasta el final.',
  'megalodon-sombra-del-abismo': 'Los peces más pequeños aprendieron a nadar en bancos por su culpa. Los más grandes no tuvieron tiempo de aprender nada.',
  'mamut-el-viejo-colmillo': 'Guió a su manada a través de cuarenta ventiscas. En la última se quedó atrás para marcar el camino, y la manada todavía lo sigue.',
  // Furia
  'dragon-caldera': 'La montaña lo llevaba dentro desde antes de que hubiera pueblos. Cuando por fin despertó, los de la Caldera no huyeron: se arrodillaron y le pidieron que eligiera enemigo.',
  'draco-magma': 'Deja caminos de cristal por donde vuela. Los caravaneros los siguen de noche porque reflejan las estrellas, aunque saben quién los dejó.',
  'coloso-de-escoria': 'Está hecho con lo que la forja tira: escoria, ceniza y hierro mal fundido. Es lo más feo que ha salido de la Caldera, y lo que más ciudades ha derribado.',
  // Arcano
  'archivo-viviente': 'Empezó como una biblioteca y un día empezó a leerse a sí misma. Hoy camina, cataloga y presta libros, pero nunca deja que nadie lea el último estante.',
  'dragon-escarcha': 'Duerme en lo alto de la torre más fría, sobre un lecho de libros helados. Cuando despierta, el invierno llega a la ciudad media hora antes que el aviso.',
  'custodio-del-solsticio': 'Lleva la cuenta de cada amanecer en un cuaderno de hielo. El año en que se equivoque de día será el año en que el sol no vuelva.',
  // Naturaleza
  'ancestro-del-bosque': 'Fue el primer árbol que decidió moverse, y le costó tanto que no lo volvió a intentar en mil años. El bosque lo rodea en círculos, como quien rodea a un abuelo dormido.',
  // Orden
  'arcangel-del-veredicto': 'Asistió a todos los juicios desde el primero. No necesita oír la defensa: recuerda cómo acabó cada caso parecido, y casi nunca se equivoca.',
  // Sombra
  'senor-osario': 'Se sentó a esperar a sus enemigos y estos fueron muriendo, uno a uno, de viejos. Con sus huesos se fue levantando el trono, y él no ha tenido que levantarse nunca.',
  'senora-de-la-mortaja': 'Teje sin parar una sola tela que nunca termina. Cada vez que corta un trozo, en algún lugar alguien deja de necesitar abrigo.',
  // Vacío
  'leviatan-abismal': 'No vive en el vacío: el vacío es lo que queda alrededor de donde ha pasado. Los astrónomos lo descubrieron por las estrellas que faltaban.',
  'arquitecta-del-vacio': 'Construye al revés: primero la puerta, luego la habitación, luego el mundo que la contiene. Sus edificios tienen más salidas que entradas.',
  // Duna
  'coloso-de-la-necropolis': 'Duerme bajo la ciudad de los muertos y solo se levanta cuando alguien rompe el silencio dos veces. La primera vez, la arena tiembla; la segunda, ya es tarde.',
  'devoradora-del-inframundo': 'Espera bajo la balanza con paciencia de siglos. No juzga a nadie: solo come lo que la balanza le entrega, y no ha pasado hambre nunca.',
  'balanza-de-maat': 'En un platillo, el corazón; en el otro, una pluma. Los pocos que vencieron a la pluma no lo cuentan, porque desde entonces nadie los cree.',
  'necropolis': 'Sus calles son rectas, sus casas iguales y sus vecinos muy tranquilos. Es la ciudad mejor gobernada del desierto, y nadie quiere mudarse.',
  // Fimbul
  'gigante-de-la-escarcha': 'Viene de más allá del último mapa, donde el frío ya no tiene nombre. Cada paso que da hacia el sur, el invierno avanza una semana.',
  'serpiente-del-mundo': 'Rodea la tierra entera bajo el mar y aprieta un poco cada siglo. Los pescadores del norte notan las olas más altas y no preguntan por qué.',
  'ocaso-de-los-dioses': 'Los dioses del norte saben cuándo y cómo acabarán. Lo único que eligen es cómo pelear ese día, y llevan siglos ensayando.',
  'salon-de-los-caidos': 'Los guerreros que caen con honor entran por cualquiera de sus puertas. Pasan el día luchando y la noche celebrándolo, esperando la última batalla.',
  // Samsara
  'avatar-del-jabali': 'Cuando la tierra se hundió en el océano, bajó a buscarla y la sacó en los colmillos. Por eso todavía hay montañas con forma de mordisco.',
  'danzante-de-la-destruccion': 'Su baile deshace el mundo, paso a paso, para que pueda empezar de nuevo. Los que lo ven bailar no sienten miedo: sienten que ya era hora.',
  'karma': 'No llega cuando quieres ni como esperas, pero llega. Hay quien lleva cuentas de por vida para saber cuánto le queda por pagar.',
  'montana-batida': 'Dioses y demonios la usaron para batir el océano de leche. De aquello salió el néctar de la inmortalidad, y a la montaña nadie le dio las gracias.',
  // Jade
  'dragon-del-rio-amarillo': 'Trazó el curso del río con la cola antes de que hubiera nadie para verlo. Las crecidas son su manera de recordar que la orilla es suya.',
  'general-de-los-mil-estandartes': 'Nunca ha perdido una guerra porque nunca termina una que vaya perdiendo. Tiene mil estandartes y solo necesita que el último siga en pie.',
  'decreto-de-jade': 'Basta un trazo del pincel imperial para cambiar el destino de una provincia. Los escribas tiemblan cuando tienen que copiarlo, por si se equivocan de nombre.',
  'palacio-de-jade': 'Sus salas son tantas que algunos funcionarios han vivido toda su vida dentro sin encontrar la salida. Ninguno se ha quejado: el sueldo es bueno.',
  // Olimpo
  'heroe-de-los-doce-trabajos': 'Le encargaron doce tareas imposibles y las hizo todas, cada una peor que la anterior. Cuando le preguntaron qué había aprendido, contestó que aún le quedaban fuerzas.',
  'hidra-de-lerna': 'Cada cabeza que pierde vuelve doble, y cada una tiene su propia opinión. Discuten entre ellas tanto que, a veces, el héroe se marcha solo.',
  'titan-encadenado': 'Robó el fuego a los dioses y se lo dio a los mortales. Lleva siglos encadenado a una roca y, cuando ve una hoguera en el valle, sonríe.',
  'hybris': 'Los dioses toleran casi todo menos que un mortal se compare con ellos. El castigo no es inmediato: es exacto.',
  'altar-de-los-doce': 'Los sacerdotes reparten la ofrenda en doce partes iguales, medidas con balanza. Aun así, cada año algún dios se ofende.',
  // Quinto Sol
  'serpiente-emplumada': 'Se marchó por el mar del este prometiendo volver. Cada amanecer, alguien sube al templo a mirar el horizonte por si es hoy.',
  'tzitzimitl-estrella-caida': 'Baja del cielo en los eclipses para comprobar si el sol ha muerto. Si ve un solo fuego encendido, se vuelve arriba a esperar otra ocasión.',
  'cuenta-de-los-dias': 'Los sacerdotes cuentan los días que le quedan a este sol, uno por uno, en piedra. Nadie se atreve a mirar cuántos faltan.',
  'templo-mayor': 'Tiene dos escalinatas y dos santuarios en lo alto, uno para la lluvia y otro para la guerra. Los fieles suben por la que más les hace falta ese año.',
  // Bestiario
  'bakunawa': 'Sale del mar para tragarse la luna y la gente golpea ollas para que la escupa. Siempre la escupe, pero cada vez tarda un poco más.',
  'aspidoquelone': 'Duerme en la superficie tanto tiempo que le crecen árboles en el caparazón. Los marineros desembarcan, encienden fuego, y ahí termina el viaje.',
  'kraken-del-abismo': 'Sube desde la fosa más honda por curiosidad, no por hambre. Le gusta mirar los barcos de cerca, y a veces mira demasiado de cerca.',
  'behemot': 'Pasta en mil colinas y bebe ríos enteros, y aun así la tierra no lo nota. Los pastores dicen que fue creado para que nada más grande se atreviera a existir.',
  'terror-ancestral': 'Es el miedo que todas las bestias recuerdan sin haberlo vivido. Un rugido lejano basta para que toda la manada eche a correr.',
  'osamenta-ancestral': 'Encontraron el esqueleto entero y lo dejaron donde estaba, montado de pie. Los niños del pueblo lo visitan para entender por qué sus abuelos no salían de noche.',
  // Plaga
  'alcalde-caido': 'Juró que no abandonaría a ningún vecino y cumplió: sigue al frente de todos ellos. El pueblo nunca ha estado tan unido ni tan callado.',
  'horda-sin-fin': 'No se sabe cuántos son porque los que caen se levantan antes de que acabes de contarlos. Los ejércitos que la enfrentan pierden primero la paciencia.',
  'titan-de-la-plaga': 'Fue un hombre, después un brote y, al final, la enfermedad entera con forma de gigante. Por donde camina, las flores se marchitan antes de verlo.',
  'plaga-que-no-cesa': 'No tiene origen conocido ni cura buscada. Las ciudades no la combaten: aprenden a convivir con ella hasta que dejan de ser ciudades.',
  'monumento-a-la-plaga': 'Lo levantaron los propios caídos, piedra a piedra, en su segunda vida. En la placa no hay nombres: solo una lista de tareas cumplidas.',
  // Marea
  'leviatan-de-las-simas': 'Sube a la superficie una vez por generación y cada pueblo de la costa cuenta una historia distinta de aquel día. Todas coinciden en que el mar se quedó callado.',
  'oraculo-de-las-mareas': 'Lee el futuro en la espuma que deja cada ola al retirarse. Nunca se equivoca, pero sus respuestas llegan siempre con la marea siguiente.',
  'voragine': 'Cuando el mar decide tragar, abre un remolino del tamaño de un puerto. Lo que cae dentro reaparece años después en otra costa, siempre mojado y siempre confuso.',
  'altar-de-la-resaca': 'Los pescadores dejan en él lo que el mar les devuelve: redes, maderas, a veces un anillo. Es su forma de decir que no se van a quedar con nada.',
  // Forja
  'coloso-de-la-fundicion': 'Tardan un mes en montarlo y nadie lee el manual hasta el final. El último paso, en letra pequeña, explica cómo apagarlo.',
  'cronista-de-laton': 'Anota cada pieza, cada turno y cada accidente del gremio con letra perfecta. Ha escrito tanto que tiene un archivo propio, y otro cronista que lo ordena.',
  'horno-a-plena-carga': 'El día de la gran entrega, el gremio enciende todos los hornos a la vez. Esa noche no hay invierno en la ciudad, y tampoco nadie duerme.',
  'reloj-del-gremio': 'Marca la hora en que todo estará terminado, y nunca ha marcado la misma dos veces. Los maestros dicen que no se equivoca: el trabajo crece.',
  // Goblins
  'el-gran-petardo': 'Tres generaciones de goblins han añadido piezas sin plano. Nadie sabe qué hará cuando por fin explote, y por eso todos quieren estar delante.',
  'fiesta-de-la-polvora': 'Una vez al año, cada taller presenta su mejor explosión. Gana el más ruidoso, y el jurado se elige entre los que todavía oyen.',
  'la-fabrica': 'Produce el doble que cualquier taller del mundo y explota el triple. El capataz cuelga los dos gráficos juntos porque dice que van de la mano.',
  // Tercios
  'el-ultimo-cuadro': 'Rodeados y sin munición, cerraron filas y siguieron con las picas. Les ofrecieron rendirse tres veces y tres veces contestaron con la misma palabra.',
  'el-gran-capitan': 'Su idea fue sencilla: picas para aguantar y arcabuces para disparar, juntos en el mismo cuadro. Durante un siglo, nadie supo cómo romperlo.',
  'rocroi': 'La batalla en que el cuadro dejó de ser invencible. Los que quedaron en pie pidieron contar a los suyos antes de hablar de condiciones.',
  'el-cuartel-de-invierno': 'Medio año sin batallas, con barro, frío y poco pan. Es ahí donde los novatos aprenden a ser tercio, y los veteranos a soportarlos.',
  // Kalevala
  'aguila-de-pohjola': 'La señora del norte se convirtió en un águila del tamaño de una tormenta para perseguir a los ladrones. Sus plumas todavía caen como nieve en el norte.',
  'vieja-madre-del-agua': 'Flotaba en el mar primordial antes de que hubiera cielo, y de un huevo roto en su rodilla salió el mundo. A veces se rasca la rodilla y tiembla la tierra.',
  'el-robo-del-sampo': 'Lo sacaron de la montaña de cobre a remo y cantando. La persecución fue tan larga que los cantos se volvieron leyenda antes de que acabara.',
  'el-sampo': 'Un molino mágico que molía harina, sal y oro sin que nadie lo empujara. Cuando se rompió, sus pedazos se repartieron por el mar, y por eso la costa es rica.',
}

export type CardStoryState =
  | { readonly status: 'unlocked'; readonly text: string }
  | { readonly status: 'locked'; readonly remaining: number }

/** Estado de la historia de una carta según las partidas en que la jugaste; undefined si no tiene. */
export const cardStoryState = (cardId: string, played: number): CardStoryState | undefined => {
  const text = CARD_STORIES[cardId]
  if (!text) return undefined
  return played >= STORY_UNLOCK_PLAYS ? { status: 'unlocked', text } : { status: 'locked', remaining: STORY_UNLOCK_PLAYS - Math.max(0, played) }
}
