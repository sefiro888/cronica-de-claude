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
  'genios-ave-roc': 'Anidó sobre una cúpula que aún flotaba cuando la ciudad desapareció bajo la niebla. Desde entonces recoge los tejados perdidos y los devuelve a una Corte que ya no los recuerda.',
  'genios-genio-de-las-nueve-puertas': 'Ocho puertas separan el deseo de su consecuencia. La novena no conduce a otro lugar: obliga a quien la cruza a reconocer qué estaba dispuesto a perder cuando llamó a la lámpara.',
  'genios-reina-del-humo-negro': 'Le prometieron una corona que nadie podría arrebatarle. La recibió de humo y reinó sobre un palacio que solo aparecía al apagar las luces. Sus súbditos aprendieron a obedecer a oscuras.',
  'genios-forja-de-la-llama-azul': 'La primera llama nació de un juramento pronunciado bajo el agua. Ningún martillo la apagó ni la lluvia consiguió enfriarla. La Corte lleva siglos intentando terminar la pieza que empezó aquella noche.',
  'licantropos-lobo-blanco-ancestral': 'Los menhires del valle fueron jóvenes cuando él aprendió a reconocer la luna. Ahora casi no ve, pero cada árbol le devuelve el olor de una senda y cada aullido le cuenta quién sigue vivo.',
  'licantropos-lobo-del-eclipse-ciego': 'Nació durante una noche sin reflejos y nunca necesitó mirar al cielo. Sigue a la manada por el temblor del suelo; cuando el eclipse regresa, todos esperan a que dé el primer paso.',
  'licantropos-alfa-de-la-garganta': 'Perdió a su clan al otro lado del desfiladero. Su primer aullido no recibió respuesta; el segundo desprendió la nieve de las cumbres. Al tercero, los supervivientes encontraron el camino de vuelta.',
  'licantropos-soberano-del-eclipse': 'No reclamó el mando con una mordedura. Se quedó en el paso estrecho hasta que cruzó el último herido. Desde entonces la manada reconoce su llamada incluso cuando la luna no deja ninguna sombra.',
  'la-ciudad-que-vuelve-a-encenderse': 'La última noche de la guerra quedó entera a oscuras. Una niña puso una lámpara en su ventana para que su padre encontrara la casa, y antes del amanecer había una luz en cada calle.',
  'amanecer-en-la-herida-del-cielo': 'La grieta llevaba abierta desde antes de los primeros mapas. Los Campeones no supieron cerrarla: se quedaron debajo, de pie, hasta que el sol lo hizo por ellos.',
  'corona-de-la-falsa-salida': 'Baruk talló cien puertas que no llevaban a ninguna parte. Esta es la única que brilla, y todavía hay quien corre hacia ella.',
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
  'mamut-el-viejo-colmillo': 'Guio a su manada a través de cuarenta ventiscas. En la última se quedó atrás para marcar el camino, y la manada todavía lo sigue.',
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
  // Expansión nuevas cartas (17 míticas)
  'el-desterrado-del-monte': 'Cuando le cerraron el santuario de mármol, bajó a la ladera con la espada desnuda y juró no volver sino como tormenta.',
  'laberinto-cubico-del-abismo': 'Nadie dibuja sus seis caras dos veces igual. Quien entra buscando una salida descubre que el techo acaba de convertirse en suelo.',
  'ballena-cosmica-del-horizonte-invertido': 'Cruza el cielo nocturno como si el firmamento fuera un océano boca abajo, y cada coletazo deja una estela de constelaciones rotas.',
  'el-juez-desterrado-y-la-balanza-rota': 'Partió su propio fiel cuando comprendió que ninguna ley pesaba igual el hambre de un reino y la soberbia de un rey.',
  'mamut-del-fiordo-sin-sol': 'Lleva siglos de escarcha pegados al pelaje. Cuando brama entre los acantilados, el hielo antiguo responde resquebrajándose.',
  'el-elefante-de-las-cicatrices-doradas': 'Cada herida que sobrevivió en la arena fue sellada con oro fundido; hoy camina como un relicario vivo que aplasta murallas.',
  'ultimo-giro-del-renacimiento': 'Nadie recuerda qué forma tenía al principio de la rueda, solo que al cerrarse el ciclo todo vuelve a empezar distinto.',
  'el-trono-vacio-de-los-cinco-elementos': 'Cinco coronas descansan sobre sus brazos de piedra, pero quien intenta sentarse en él descubre que exige gobernarlas a todas a la vez.',
  'ciudad-de-las-cupulas': 'Sus torres doradas reflejan el ocaso mucho después de que el valle quede a oscuras, como si la ciudad recordara un día más largo.',
  'reina-de-las-campanas-coral': 'Cada toque suyo bajo la espuma reúne a los bancos perdidos y hace encallar a los barcos que olvidaron su tributo.',
  'titan-de-los-tres-caminos': 'Sus tres pasos marcan las fronteras del páramo; nadie ha logrado cruzar entre sus piernas sin pagar peaje.',
  'boveda-de-las-siete-llaves': 'Siete gremios forjaron una cerradura distinta cada uno para que ningún maestro pudiera abrirla a solas.',
  'la-maestra-del-cerrojo-ancestral': 'No necesita forzar ninguna puerta: escucha el metal un instante y cada pasador recuerda quién lo templó.',
  'puerta-de-bronce-entre-hielo-y-fuego': 'De un lado sopla la ventisca eterna; del otro arde la fragua profunda. El bronce del umbral nunca se enfría ni se funde.',
  'hoguera-que-no-se-apaga': 'Se encendió con el primer juramento del Alba y todavía hoy basta acercarle una astilla para encender cien estandartes.',
  'cuerno-del-primer-acuerdo': 'Su sonido no llama al saqueo ni a la venganza, sino a recordar que los primeros clanes sobrevivieron juntos.',
  'el-cielo-antes-del-silencio': 'Quienes lo vieron abrirse dicen que durante un latido no se oyó el viento ni la guerra, solo la luz cayendo entera sobre la tierra.',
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

/**
 * Historia de cada comandante (ampliación de la 111). Se lee en la página de
 * Mazos, bajo el comandante del mazo elegido. Textos originales.
 */
export const COMMANDER_STORIES: Readonly<Record<string, string>> = {
  'genios-la-guardiana-de-la-lampara': 'Custodia las lámparas que nadie se atreve a encender. No impide pedir: acompaña a quien regresa a pagar. Su autoridad nació el día en que devolvió un Deseo sin reclamar nada para sí.',
  'genios-el-visir-del-trato': 'Aprendió a leer antes de aprender a pedir y descubrió que ningún contrato describe todo lo que toma. Conserva una cláusula sin firmar para el día en que necesite comprar su propia libertad.',
  'licantropos-la-vieja-alfa': 'Vio arder tres empalizadas y enterró a quienes juraron que la cuarta resistiría. Ahora guía por los nombres, no por la fuerza: nadie abandona el claro sin que ella recuerde quién debe volver.',
  'licantropos-el-cazador-mordido': 'Siguió durante años el rastro de una bestia que siempre lograba escapar. Una herida le enseñó por qué reconocía sus pasos. Volvió al valle para aprender a caminar junto a aquellos a quienes había perseguido.',
  'kaela-corazon-caldera': 'Nació en las faldas de la Caldera el año en que la montaña tembló tres veces. Aprendió a leer la lava antes que las letras, y su pueblo la sigue porque nunca ha confundido una erupción con una amenaza.',
  'oriel-custodio-septima-runa': 'Seis custodios antes que él murieron intentando leer la Séptima Runa. Oriel no la leyó: se sentó a su lado veinte años, hasta que la runa decidió hablarle.',
  'verdania-guardiana-raices': 'Dicen que se durmió en el bosque siendo niña y despertó siendo su guardiana. No recuerda su nombre de antes; los árboles le pusieron este.',
  'asterin-protector-luz': 'Hizo un juramento a los quince años y no ha tenido que romperlo nunca, aunque muchos le han dado motivos. Su escudo lleva marcados todos los golpes que paró por otros.',
  'malachar-reidor-sombra': 'Fue bufón de una corte que ya no existe. Aprendió allí que el miedo se contagia mejor con una sonrisa, y desde entonces no ha dejado de sonreír.',
  'nyxaris-heraldo-vacio': 'Nadie la ha visto llegar a ninguna parte; siempre estaba ya allí. Los cartógrafos dejaron de dibujarla en los mapas porque nunca coincidía con su posición.',
  'borran-yunque-vivo': 'El herrero más terco de la Caldera se negó a soltar su yunque ni para dormir. Un día la forja decidió que eran la misma cosa, y ya no hubo forma de separarlos.',
  'sialu-lengua-de-hielo': 'Pronuncia cada palabra como si pesara, y el frío le hace caso. En la torre la llaman cuando hay que callar a una tormenta.',
  'marnak-raiz-profunda': 'Se plantó a meditar en un claro y el bosque creció a su alrededor. Cuando por fin abre los ojos, los animales del lugar ya no le tienen miedo: le tienen respeto.',
  'veyra-espada-consagrada': 'Heredó la espada de su maestra junto con una sola instrucción: no desenvainarla por orgullo. En veinte años la ha sacado muchas veces, y ninguna por eso.',
  'oren-el-tercer-luto': 'Perdió a su familia, después a su pueblo y después a su miedo. Viste de negro por los tres, y nadie se atreve a preguntarle por el cuarto.',
  'zeph-sin-orilla': 'No tiene patria ni recuerdos de infancia. Apareció un día en mitad de un mar sin costa, y desde entonces todos los caminos le parecen igual de cortos.',
  'khaeris-la-balanza': 'Fue escriba del tribunal del desierto hasta que el tribunal se quedó sin jueces. Ocupó el sitio vacío sin que nadie se lo pidiera, y nadie se ha atrevido a quitárselo.',
  'hildr-la-que-elige': 'Recorre los campos de batalla del norte cuando cae la tarde. No se lleva al más fuerte ni al más valiente: se lleva al que todavía tiene algo que hacer.',
  'indrayani-la-rueda': 'Ha visto a su pueblo morir y renacer tantas veces que ya no llora ninguna de las dos cosas. Se limita a empujar la rueda para que no se detenga.',
  'xiwangmu-la-reina-madre': 'Cuida un jardín cuyos frutos tardan milenios en madurar. Los emperadores le piden uno; ella les pide paciencia, que es más difícil de conseguir.',
  'nemesis-la-que-mide': 'Lleva una vara de medir y una balanza, y nunca le falta trabajo. Los héroes la temen más que a los monstruos, porque los monstruos no le preocupan.',
  'itzpapalotl-mariposa-obsidiana': 'Sus alas son de navajas de obsidiana y su vuelo anuncia el alba. Lo que toma para el sol lo devuelve en luz, y nunca ha faltado un amanecer.',
  'vaelith-la-guardabestias': 'Creció entre criaturas que nadie más se atrevía a mirar. No les dio órdenes: les preguntó, una a una, si querían acompañarla. Casi todas dijeron que sí.',
  'kessra-paciente-cero': 'Fue la primera en caer enferma y la única que no se fue del todo. Ahora camina delante de la plaga como quien guía a un rebaño hambriento.',
  'nerith-voz-de-la-resaca': 'Habla con la voz del mar que se retira. Los pescadores aprenden su canto antes que a nadar, porque saben que el mar siempre regresa a por lo suyo.',
  'torvald-maestro-del-yunque': 'Dirige el gremio desde un banco de trabajo, no desde un trono. Ha montado más máquinas de las que recuerda y no ha firmado ninguna.',
  'bromuro-el-afortunado': 'Ha sobrevivido a cada experimento del gremio, aunque no siempre entero. Los demás goblins lo siguen convencidos de que la suerte también se contagia.',
  'farnesio-duque-de-parma': 'Pasó más años en campaña que en casa y conoce cada plaza fuerte por su barro. Sus soldados dicen que nunca grita: espera a que el cuadro haga el trabajo.',
  'vainamoinen-el-cantor-eterno': 'Vino al mundo ya anciano, con la voz hecha y la barba larga. Canta para que los barcos naveguen y las heridas cierren, y sabe que cada canto le cuesta algo.',
  'ghorak-el-que-cuenta-cascos': 'Guarda en su memoria el nombre de cada casco de la pila de trofeos. Cuando la horda duda, él recita la lista entera, y la horda deja de dudar.',
  'ghorza-memoria-de-la-pila': 'Fue la primera en colgar un casco en la pared, el del hombre que quemó su aldea. Hoy la pared no se acaba, y las viudas de la horda van a sentarse con ella para que les diga cuál es el suyo.',
  'maera-la-del-farol': 'Pasó once inviernos encendiendo el faro para barcos que nunca volvían. Una noche descolgó la luz, se la llevó a un timón y fue ella a buscarlos.',
  'marek-el-sin-puerto': 'Lo expulsaron de todos los puertos de la costa, así que convirtió su cubierta en uno. Su tripulación es la única que nunca ha pedido volver a tierra.',
  'lumino-voz-de-la-red': 'Siente cada pisada de la caverna a través del micelio. Cuando habla, no lo hace él: lo hacen todos los que están conectados a la red.',
  'brottor-guardian-del-umbral': 'Lleva las llaves de todas las puertas de la fortaleza colgadas del cinturón. Sabe que abrir una a tiempo vale tanto como mantenerla cerrada.',
  'saira-flecha-del-ocaso': 'De potrilla la dejaban atrás en cada marcha, así que aprendió a disparar corriendo. Hoy es la última en irse de cada campo, y nadie ha conseguido alcanzarla.',
  'sairon-explorador-del-horizonte': 'Ha galopado más lejos que cualquier otro centauro de la llanura y siempre vuelve. Dice que el horizonte se alcanza, pero solo si se va acompañado.',
  'dhorak-rey-del-umbral-de-arena': 'Ganó su corona en la arena, embistiendo en línea recta contra todo un ejército. Desde entonces ningún minotauro le discute el camino más corto.',
  'turia-la-madre-de-la-manada': 'Guía a la manada desde hace cuarenta inviernos y conoce cada ruta de migración. Últimamente se detiene a mirar el cielo, como si esperara algo que todavía no ha llegado.',
  'ysolde-la-que-reune-pueblos': 'No pidió a nadie que olvidara su estandarte ni su tierra. Solo ató una cinta blanca y oro en lo alto de la colina y esperó a que llegaran quienes todavía creían en algo.',
  'el-hombre-de-las-mil-marcas': 'Cada pueblo le grabó una marca de destierro antes de cerrarle la puerta. Ahora camina bajo la luna con las llaves de todas esas puertas.',
  // Segundos comandantes del 25 de diciembre de 2026.
  'nebet-cartografa-de-las-dunas': 'Trazó la única ruta hasta la ciudad que se tragó la arena, y el viento se la cambió esa misma noche. Desde entonces no dibuja en papel: dibuja en la arena que sopla, y el desierto se lo piensa antes de llevarle la contraria.',
  'eldrik-herrero-de-la-escarcha': 'Forjó el ancla del último drakkar y fue él quien soltó la cadena para que los suyos escaparan del hielo. Algunas noches todavía la oye arrastrarse por el fondo del fiordo.',
  'viren-barquero-de-la-rueda': 'Cobraba un recuerdo por cruzar el río, hasta que un pasajero le pagó con la voz de su hijo. Desde esa noche no cobra a nadie, y en su barca siempre hay sitio para quien ya no tiene nada.',
  'shen-luo-maestro-de-las-esclusas': 'Construyó los canales de la corte y, cuando llegó el asedio, abrió todas las compuertas sin pedir permiso. Se perdieron los arrozales y se salvó la capital. Nadie ha vuelto a discutirle una esclusa.',
  'melanto-alfarero-de-los-juramentos': 'Grababa en sus vasijas las promesas de los atletas antes de cada carrera. Cuando el barro se quebró con la primera mentira, fundió todos los pedazos en un solo toro, y ese no ha vuelto a romperse.',
  'tecuan-guardian-del-eclipse': 'Midió la sombra del primer eclipse y en ella vio una noche que no terminaba. Mandó guardar fuego dentro de las piedras, por si algún día hay que encender el cielo a mano.',
  'odran-pastor-de-grifos': 'Recogió un huevo de un derrumbe y aprendió a silbar antes de que se rompiera el cascarón, para que lo primero que oyera fuese su voz. Ahora silba una vez y acude la bandada entera.',
  'morbel-sepulturero-del-pantano': 'Enterró él solo a una aldea entera, y la ciénaga le fue devolviendo los nombres uno a uno. Los talla en el mango de la pala, y todavía no ha terminado.',
  'brum-piloto-de-arrecifes': 'Ponía boyas sobre los naufragios hasta que una tormenta se llevó la costa entera. Ahora pilota por encima de su antiguo barrio, y siempre avisa cuando pasa sobre su casa.',
  'yrsa-sopladora-de-vidrio': 'Heredó un horno agrietado que perdía el aire por todas partes y, en lugar de taparlo, aprendió a soplar con él. Dentro de cada una de sus máquinas queda un poco de aquel primer aliento.',
  'pizca-jefa-de-evacuacion': 'Contaba las explosiones del taller para batir la marca, hasta que un día contó también a los que faltaban. Desde entonces nadie enciende una mecha sin que ella haya señalado antes la salida.',
  'ines-de-lujan-maestra-de-puentes': 'Cruzó el río de noche, a nado, con una cuerda entre los dientes, y al alba pasó por ella la compañía entera. Sus puentes duran exactamente lo que tarda en cruzar el último.',
  'ailikki-zurcidora-de-auroras': 'Un invierno el cielo se rasgó de punta a punta, y ella subió a su trineo con aguja e hilo. Cada puntada guarda una estrofa: por eso, cuando canta, la aurora se mueve.',
  'velo-mensajera-de-las-esporas': 'Nació en una rama que no tocaba a ninguna otra, y fue la única de la red que supo lo que es el silencio. Un día cargó con una espora y saltó. Desde entonces el micelio también sabe volar.',
  'sigrun-escucha-de-las-vetas': 'Oyó golpes al otro lado de la falla, donde todos decían que no había nada, y contestó con el martillo. Tardaron once días en encontrarse, y hoy allí hay una puerta.',
  'ardea-trazadora-del-laberinto': 'Se aprendió todos los muros del laberinto que se mueven, y una madrugada encontró una grieta en el único que no lo hacía. Ahora enseña a perderse a propósito, que es la forma más rápida de llegar.',
  'kirr-vigia-del-risco': 'Vio venir la inundación antes que nadie y subió los huevos uno a uno hasta el risco más alto. No todos eran suyos. Ahora sí.',
  'beltran-custodio-de-los-nombres': 'Perdió la espada en la retirada y volvió cargado con los escudos de los que no volvían. Graba sus nombres a cincel y los recita antes de cada batalla, sin saltarse ninguno.',
  'nara-cerrajera-del-motin': 'Fabricó todos los candados del presidio y un día reconoció su marca en la celda de su hermana. Dentro de cada bisagra había escondido una llave. Solo tuvo que volver a buscarlas.',
}
