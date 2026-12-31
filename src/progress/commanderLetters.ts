import type { FactionId } from '../game'

/**
 * Cartas del comandante (idea G31): te escribe en tres momentos señalados.
 * - `first`: tu primera victoria con su pueblo.
 * - `slump`: tres derrotas seguidas con él.
 * - `legend`: llegas al rango más alto.
 * Cada una llega una sola vez. Las firma el pueblo y no un nombre, porque
 * puedes haber jugado con su segundo comandante.
 */
export type LetterMoment = 'first' | 'slump' | 'legend'

export const LETTER_TITLES: Readonly<Record<LetterMoment, string>> = {
  first: 'Tras tu primera victoria', slump: 'En una mala racha', legend: 'Al llegar a lo más alto',
}

export interface Letters extends Readonly<Record<LetterMoment, string>> { readonly from: string }

/** Una carta recibida. */
export interface ReceivedLetter { readonly faction: FactionId; readonly moment: LetterMoment; readonly at: number; readonly read: boolean }

export const COMMANDER_LETTERS: Readonly<Record<FactionId, Letters>> = {
  fury: {
    from: 'Desde la Caldera',
    first: 'Lo has conseguido, y sin quemarte las cejas. Aquí la primera victoria se celebra tirando algo al cráter: yo he tirado tu nombre, escrito en una piedra. La montaña ha contestado con un rugido corto. Eso es que le caes bien.',
    slump: 'Tres veces apagado, tres veces te he visto volver a soplar. No busques una llama más grande: guarda dos cartas en la mano y golpea cuando el otro crea que te has quedado frío. Las brasas engañan mucho.',
    legend: 'He bajado sola al cráter a contárselo. Hacía años que no hablaba tan alto. En la forja te están haciendo un martillo y nadie se pone de acuerdo sobre el tamaño, así que serán tres. Elige el que pese más.',
  },
  arcane: {
    from: 'Desde la Ciudadela Arcana',
    first: 'Tu victoria ha sido archivada en la sala de los aciertos, estante uno. Es un estante pequeño y con buena luz. Te ruego que no te acostumbres: los libros interesantes de verdad están en la otra sala.',
    slump: 'He consultado el ala de los errores y los tuyos son excelentes: distintos entre sí, que es lo que se pide a un buen error. Prueba a congelar antes de atacar. Un enemigo quieto da tiempo a pensar, y tú piensas bien.',
    legend: 'La séptima runa ha preguntado por ti. Llevaba cuarenta años con la misma pregunta. No te diré cuál es la nueva; te diré que he sonreído, que he abierto una ventana y que puedes venir a leer cuando quieras.',
  },
  nature: {
    from: 'Desde el Robledal',
    first: 'Ha brotado un roble en el sitio donde ganaste. Es del tamaño de tu dedo. Los abuelos dicen que tiene buen porte. Ven a verlo dentro de unos trescientos años; de momento, sirve con que nadie lo pise.',
    slump: 'El invierno no es una derrota, es una estación. Si te quitan la primera línea, no te des prisa en rehacerla entera: planta una Guardia, deja que se cansen contra ella y crece por detrás. Es lo que haría cualquier bosque.',
    legend: 'Hoy el viejo ha abierto los ojos y ha preguntado quién hacía tanto ruido de hojas. Le he dicho tu nombre. Ha movido una rama para dejarte sitio a la sombra. No sé si entiendes lo que significa. Yo llevo esperando esa rama doscientos años.',
  },
  order: {
    from: 'Desde el Bastión Celestial',
    first: 'Te hemos puesto en el turno de la vela: jueves, última hora de la noche. Es el mejor, se ve amanecer. Lleva abrigo y no hables. Lo has hecho bien, y eso incluye haber mirado atrás para ver si venían todos.',
    slump: 'El escudo no se levanta porque uno crea que va a ganar. Se levanta porque hay alguien detrás. Tú lo has levantado tres veces. Descansa esta noche, que la guardia la hago yo. De todos modos no duermo.',
    legend: 'Han grabado tu nombre por dentro de cuarenta escudos. Por dentro, sí: ahí va el de quien se protege. Ahora eres de los que están detrás de alguien, y te aseguro que se marcha de otra manera sabiéndolo.',
  },
  shadow: {
    from: 'Desde la Corte del Luto',
    first: 'Enhorabuena. Hemos brindado por ti, y por el otro también, que es lo educado. Tienes sitio en la mesa, a la izquierda de la ventana. No preguntes quién se sentaba ahí. Dejó muy buenas referencias.',
    slump: 'Tres funerales en una semana y te has vestido bien en los tres. Se nota la casa. Un consejo: los nuestros valen más cuando caen que cuando se quedan mirando. Gástalos sin pena, que ya volverán a cenar.',
    legend: 'Me he reído. No de ti: contigo, y hasta el amanecer, como en las grandes ocasiones. La Corte te concede el luto de honor, que es negro como los demás pero lleva bolsillos. Nadie se había quejado nunca de que faltaran. Tú tampoco. Pero lo pensaste.',
  },
  void: {
    from: 'Desde la Orilla',
    first: 'Esta carta la escribo antes de tu victoria, para que llegue a tiempo. Ha sido como la recordaba. Al fondo se ha movido algo, a modo de aplauso. No te asomes a saludar.',
    slump: 'Has caído tres veces. Aquí caer no significa nada: no hay suelo. Mira el tablero al revés, desde el Nexo hacia tu mano, y verás el hueco. Siempre hay un hueco. Yo vivo en uno.',
    legend: 'Ya no se distingue si miras tú al vacío o al contrario. Es el mayor cumplido que conocemos. Te hemos guardado un trozo de silencio de la mejor calidad. Está dentro del sobre. No, no está vacío.',
  },
  duna: {
    from: 'Desde el Tribunal de Arena',
    first: 'Queda anotada tu primera victoria, con fecha, testigos y una mancha de dátil de la que se ha abierto expediente. El escriba pregunta si deseas cobrar ahora o en la otra vida. Conviene la segunda: hay intereses.',
    slump: 'He revisado tus tres derrotas y en ninguna hay falta. Hay, eso sí, Ofrendas sin pagar. Dar un poco de Vida pronto pesa menos que darla toda al final. La balanza se inclina hacia quien se atreve a poner algo en el plato.',
    legend: 'He pesado tu corazón sin avisarte. Perdona, es la costumbre. La pluma ha bajado, él se ha quedado arriba, y el escriba ha tenido que cambiar de tinta por la emoción. Tu nombre va a la piedra. Con buena letra.',
  },
  fimbul: {
    from: 'Desde el Salón de los Escudos',
    first: '¡Te oímos ganar desde aquí! Hemos cantado tu combate y en la canción mides dos metros y medio. No lo corrijas. Hay un hueco en el banco largo, junto al fuego. Trae cuchara propia.',
    slump: 'Has perdido tres veces contra gente fuerte. ¿Sabes en qué banco se sienta eso? En el bueno. Sigue eligiendo al rival grande y deja de contar golpes: cuenta los que quedan en pie al final del turno. Con uno basta.',
    legend: 'Hoy he volado bajo solo para verte. No vengo a llevarte, tranquilízate, que se te ha puesto cara. Vengo a decirte que cuando llegue el día no tendré que elegir. Ya te echan de menos cuando sales a por leña.',
  },
  samsara: {
    from: 'Desde los Ghats de la Rueda',
    first: 'Has ganado por primera vez. Según mis cuentas, por primera vez en esta vida: en la anterior también se te daba bien, aunque eras un ganso. Te devuelvo una caja con tus cosas. Hay una pluma y un silbato.',
    slump: 'Abajo es solo una parte de la rueda. Si algo tuyo va a caer, que caiga pronto y en tu turno: lo que venga después entrará más fuerte. Nadie aprende a volver sin haberse ido unas cuantas veces.',
    legend: 'Esta noche he empujado la rueda y no pesaba. He mirado y eras tú, desde el otro lado, sin saberlo. Me he sentado un rato. Hacía muchas vidas que no me sentaba. Gracias.',
  },
  jade: {
    from: 'Desde la Corte de Jade',
    first: 'El Trono ha tenido noticia de tu victoria y la aprueba, con tres sellos. Se te concede un melocotón. No es de los de la inmortalidad: es de los de merendar. Aquellos siguen verdes y el jardinero se pone nervioso.',
    slump: 'El Mandato va y viene. Quien lo aprieta lo pierde. Reclámalo cuando te vaya a servir en ese mismo turno y no antes, que un trono vacío no cansa a nadie y uno ocupado sí. Y duerme. Un general con ojeras inspira poco.',
    legend: 'Te he invitado a tomar el té en el jardín. Verás que dejo algo sobre la mesa y miro hacia otro lado. Es una tablilla de jade. No es una copia. No la cojas: solo quería ver tu cara, y ya la he visto.',
  },
  olimpo: {
    from: 'Desde la Acrópolis',
    first: 'La ciudad te ha encargado una estatua. Como solo llevas una victoria, por ahora han hecho los pies. Son unos pies magníficos. El escultor dice que se tarda lo mismo en llegar a los hombros que en merecerlos.',
    slump: 'Has caído tres veces, y ninguna por soberbia. Es rarísimo aquí. Vigila tu Hybris: subirla deprisa llama a los rayos, y quedarte justo por debajo de la raya te deja golpear sin pagarlo. Lo sé porque la raya la puse yo.',
    legend: 'He ido de noche a medirte. Te pasas un dedo. A los demás, por mucho menos, les he mandado un desastre con nombre propio. A ti te he movido la raya. No lo cuentes, y termina ya de elegir los hombros de la estatua.',
  },
  sol: {
    from: 'Desde el Templo Mayor',
    first: 'Esta mañana ha salido el sol. Puede que hubiera salido igual, pero ha salido más rojo y mirando hacia tu casa. Los del mercado te mandan cacao. Es amargo; es el bueno. Se bebe antes del amanecer y en compañía.',
    slump: 'Tres noches largas. Lo que ofreces no se pierde si llega a tiempo: sacrifica pronto lo pequeño y la cuenta subirá antes que la prisa del otro. Y si un día no puedes más, quédate dormido. Una vez alguien lo hizo y no pasó nada. Esto no lo he escrito yo.',
    legend: 'He contado los días dos veces y las dos sale que hoy sobra uno. Es tuyo. Sin ofrenda, sin tambores. Sube al templo a ver amanecer y no hagas nada. Es el regalo más grande que tengo y me tiembla un poco el ala al dártelo.',
  },
  bestiario: {
    from: 'Desde el Desfiladero de los Alaridos',
    first: 'Las bestias te han olido la ropa al volver y nadie ha gruñido. En este valle eso es un desfile. El yeti ha dejado un pez en tu puerta. Es un regalo. Aunque huela, sobre todo si huele, es un regalo.',
    slump: 'Cuando una bestia pierde tres veces no se enfada: cambia de sitio. Prueba tú. Suéltalas más adelante o déjalas esperar detrás de una Guardia, pero no hagas otra vez lo mismo con más fuerza. Eso solo lo hacen los héroes, y mira cómo acaban.',
    legend: 'Hoy se ha sentado a tu lado el que va siempre delante. No se sienta con nadie. Lo crie yo y a mí me costó nueve años. No le toques la cabeza, no digas nada, y cuando se levante, levántate tú también. Ya eres del valle.',
  },
  plaga: {
    from: 'Desde la Cripta',
    first: 'Has… ganado. Todos muy contentos. Hemos bailado. A uno se le ha caído un brazo y lo hemos pasado de mano en mano, muy bonito. Te guardamos sitio. No hay prisa. Nunca hay prisa.',
    slump: 'No importa. Nosotros caímos todos una vez, y mira. Muerde a muchos un poco en vez de a uno mucho. Luego espera. Lo que está enfermo viene solo. Tápate bien por las noches. Eso lo digo de antes, de cuando era médica.',
    legend: 'Hoy he recordado qué abría la llave. Era la puerta de los que venían a ayudar. La he vuelto a colgar, por fuera. He pensado que tenías que saberlo tú. Los demás dicen que hueles muy bien. Es buena señal. Creo.',
  },
  marea: {
    from: 'Desde la Orilla de la Resaca',
    first: 'La marea ha traído a tu playa una caracola. Si te la acercas oirás a la gente de abajo celebrándolo. Si oyes además una campana y a alguien que llama a cenar, no contestes. Es de otra época.',
    slump: 'La bajamar también es mar. Cuando el agua se retira no se ataca: se colocan las redes. Espera a la Pleamar para jugar lo que empuja y verás que la misma carta, dos turnos más tarde, tira muros.',
    legend: 'He bajado a la ciudad vieja. Hacía mucho. La mesa seguía puesta y esta vez había un plato más, con tu nombre rascado en el borde. No sé quién lo ha hecho. He cenado allí. Estaba rico, y no estaba sola.',
  },
  forja: {
    from: 'Desde la Gran Fundición',
    first: 'Encajó a la primera. Te mando un tornillo. No sirve para nada: es el que sobró, y siempre sobra uno cuando algo sale bien. Los autómatas te han puesto un mote. No te lo digo porque pitan de risa.',
    slump: 'Se han roto tres máquinas y ninguna por el mismo sitio, o sea que vas arreglando cosas. Prueba a levantar un taller antes que un titán: lo que entra después entra más grande. Y si algo chirría, se escucha, no se tapa.',
    legend: 'Los titanes se han parado un momento a mediodía, todos a la vez. No era una avería. Habían dejado un tornillo cada uno en el suelo, en fila, señalando hacia tu casa. Yo he puesto el mío. Es el de la mano buena.',
  },
  goblins: {
    from: 'Desde el Gremio de la Chispa',
    first: '¡GANASTE! ¡Y el edificio sigue ahí! Bueno, el tuyo. Hemos lanzado un cohete en tu honor y ha vuelto. Adjunto un trozo. Si quema, sóplale. Si hace tic, no le soples.',
    slump: 'Tres petardos mojados seguidos. ¡Pasa! A mí me pasó con trece. No lo apuestes todo a una moneda: lanza muchas pequeñas y alguna saldrá cara. Y ponlos SEPARADOS, que si estalla uno estallan todos. Eso lo aprendí ayer.',
    legend: '¡LEYENDA! Te hago socio de honor: puedes apagar mechas sin pedir permiso. Y toma, mi moneda. La de la suerte. Mírala bien por los dos lados y no digas nada. Úsala solo cuando alguien vaya a salir herido. Ya lo entenderás.',
  },
  tercios: {
    from: 'Desde el Baluarte de Flandes',
    first: 'La plaza es vuestra. He dado vino a la compañía y he descontado el vino de la paga, que no ha llegado. Os corresponde un lugar en la marmita. Se come por orden de llegada, y hoy habéis llegado los primeros.',
    slump: 'Tres plazas perdidas y las tres veces os retirasteis en formación. Eso no lo sabe hacer cualquiera. Cerrad más las filas: dos vecinos por hombre, siempre. El que va suelto muere valiente, pero muere, y yo tengo que escribirle a su madre.',
    legend: 'Esta noche, al pasar revista, me he detenido ante el hueco del centro y he dicho vuestro nombre. No porque faltéis. Porque la fila entera contestó «presente» antes que yo. En veinte años no había ocurrido.',
  },
  kalevala: {
    from: 'Desde Pohjola',
    first: 'Tu victoria ya tiene canción. Es corta y se me ha quedado pegada, así que los abedules llevan toda la mañana tarareándola. Uno desafina. Le he dicho que siga, que así se nota cuál es.',
    slump: 'Yo también he estado en el pantano hasta la barba, y era una barba larga. Un canto no se grita: se deja crecer. Guarda los contadores, aguanta detrás de una buena roca y suelta la estrofa entera cuando ya nadie la espere.',
    legend: 'He buscado mi último verso en tres mundos y esta tarde lo has silbado tú, sin querer, camino de casa. No te diré cuál era. Me he alegrado, me he tapado los oídos y he seguido andando. Que no se acabe todavía.',
  },
  orcos: {
    from: 'Desde el Bastión de la Ceniza',
    first: '¡Buen casco! ¡Buena pelea! Lo he puesto arriba, donde le da el sol. He contado a todos cómo luchó el otro y cómo luchaste tú, y han gritado en los dos sitios. Hay carne. Hay sitio en el corro. Ven con hambre.',
    slump: 'Tres cascos nuestros en otras pilas. Bien están, si los cuidan. No cargues de uno en uno: junta Trofeos, espera, y cuando la Horda corra que corra entera. Y come algo. Nadie piensa bien con la tripa vacía, y tú menos.',
    legend: 'Hay un casco pequeño en la base de la pila. No tiene nombre. Nunca he contado de quién es. Ven esta noche y te lo cuento. Solo lo sabemos dos, y hemos votado que seas tú quien se acuerde cuando ya no estemos.',
  },
  corsarios: {
    from: 'Desde el puerto sin mapa',
    first: 'Nadie vio llegar tu barco y todos han visto el botín: así se hace. Te mando un trozo de carta marina. Falta la mitad. La otra mitad te la daré cuando nos hagan falta las dos. Quema esto. O no, que está mojado.',
    slump: 'Has encallado tres veces. Escucha a uno que encalló a propósito: el arrecife enseña dónde está el canal. Pega y vuelve a la Niebla antes de que te apunten; no te quedes en cubierta a ver cómo arde lo del otro.',
    legend: 'Hoy hemos dejado encendido el farol verde de día. Es una tontería, no se ve. Pero en este puerto se enciende así cuando alguien vuelve a casa, y Maera ha dicho que a ti ya no hace falta guiarte: solo esperarte.',
  },
  hongos: {
    from: 'Desde la Caverna del Micelio',
    first: 'Tu alegría ha llegado por el hilo antes que tú. En el túnel norte han crecido once setas azules, todas a la vez. Alguien ha contado un chiste y no se entiende, porque era tuyo. ¿Puedes repetirlo despacio?',
    slump: 'Cuando se corta un hilo, los demás tiran un poco más. Eso es todo lo que sabemos sobre perder. Prueba a juntar a los tuyos antes de avanzar: uno solo es una seta, siete son un sitio al que volver. Te dejamos una luz en la entrada.',
    legend: 'Hemos escuchado muy lejos, por debajo de todo, y alguien ha contestado. Solo un golpecito. Creemos que ha sido porque tu nombre pasó por la red a la vez en todos los túneles. No se lo cuentes aún a los otros pueblos. O sí. Quizá es eso.',
  },
  enanos: {
    from: 'Desde la Puerta Profunda',
    first: 'Se ha abierto un barril y se ha cerrado una puerta, que es como celebramos aquí. Te envío una llave pequeña. No te emociones: es la de la despensa. Pero hay quien lleva ochenta años pidiéndola.',
    slump: 'La piedra no se rinde, se asienta. Si te han pasado tres veces por el mismo sitio, ahí es donde va la puerta. Ciérrala, siéntate detrás y deja que se cansen de llamar. La sopa está caliente. No tenemos ninguna prisa.',
    legend: 'Ayer dejé el plato de siempre en el gran umbral y por la mañana había dos: el vacío y otro lleno, con una nota que decía «para quien gana tanto». No sé quién vive ahí. Le caes bien. He puesto otro cubierto por si vienes.',
  },
  centauros: {
    from: 'Desde las Grandes Llanuras',
    first: 'Has corrido bien. Hemos atado una cinta roja a la colina desde la que se veía. El viento se la llevará el jueves y entonces ataremos otra: así no se queda ninguna victoria mirando siempre al mismo sitio.',
    slump: 'Cuando el camino falla tres veces, el error es el camino. Da un rodeo. Muévete antes de atacar, ataca y vuelve a moverte: a quien no se queda quieto cuesta mucho cobrarle. Hoy corro a tu lado. Despacio. Tú marcas el paso.',
    legend: 'He galopado hacia el punto donde el horizonte no se aleja. La cuarta vez di media vuelta. La quinta voy a ir contigo, si quieres. No sé qué hay. Sé que contigo el horizonte se comporta. Salimos antes del alba. Trae queso.',
  },
  minotauros: {
    from: 'Desde el Laberinto de Bronce',
    first: 'La arena ha elegido, y tú has levantado al vencido antes de saludar. Lo ha visto toda la grada. Mi casa le pone tu nombre a un recodo: segundo pasillo, tercera a la izquierda. Es un recodo con mucha luz.',
    slump: 'Perder en la arena obliga a comer juntos, así que habrás comido bien tres veces. Oye: coge carrera. Dos casillas rectas antes de cada golpe. El que embiste desde el sitio empuja; el que viene de lejos, derriba.',
    legend: 'Hay un pasillo que nadie dibujó. Bajo solo y cuento los pasos. Esta noche han sonado otros a mi lado, al mismo ritmo, y no eran del pasillo: eran los tuyos, en la arena de arriba, entrenando. He llegado más lejos que nunca.',
  },
  colosos: {
    from: 'Desde el Valle de los Colosos',
    first: '(No hay letra. Hay una huella enorme en barro seco y, dentro, colocada con mucho cuidado, una flor sin pisar. Quien la trajo dice que la manada entera esperó a que se marchara antes de seguir.)',
    slump: '(Un helecho doblado en tres. Un guardabestias ha escrito al margen: «Significa que la manada no deja a nadie atrás. También, que pongas a los grandes por fuera y a los pequeños por dentro, y que no corras. Creo. Es un helecho».)',
    legend: '(La huella de la primera carta, otra vez. Ahora hay dos: la grande y, a su lado, la tuya. Nadie sabe cuándo la tomaron. Al margen: «Van hacia el norte. Te han dejado sitio en el centro, con las crías».)',
  },
  alba: {
    from: 'Desde la Ciudadela del Alba',
    first: 'Hemos atado una cinta blanca con tu nombre. Pip quería ponerla en lo más alto y no llegaba, así que la ha puesto donde llega Pip. Es el mejor sitio: la ve todo el mundo al entrar. Hoy hay patatas. Te guardamos unas cuantas.',
    slump: 'En la pared de las gestas también se escriben las que salieron mal. Las tuyas están ahí, con tu letra pequeña debajo de la nuestra. Protege a uno solo, al que más falte, y no a todos. Una promesa se cumple mejor cuando tiene cara.',
    legend: 'Hay un poste en el que nunca he dejado atar nada. Ayer alguien dejó allí una cinta. No era de los nuestros: el nudo era de los que hace mi hermano. Creo que ha venido a ver a quien gana tanto. No me lo dijo. Te lo digo yo. Gracias.',
  },
  grillete: {
    from: 'Desde la Prisión del Grillete',
    first: 'Bien. Cobras el viernes. Hay un clavo en la pared con tu número encima; cuelga lo que quieras. Nadie va a preguntar. Yo sí te digo una cosa, que es gratis y no suelo: peleas como quien tiene algo que perder. Consérvalo.',
    slump: 'Tres trabajos sin cobrar. Pasa. Aquí hemos perdido todos algo peor. No vayas a por el que está entero: ve a por el que ya cojea. No es bonito. Funciona. La puerta sigue abierta, por si lo estabas pensando. Para salir y para volver.',
    legend: 'No doy medallas. Las que hay en los clavos las trajo cada uno. Pero hay una marca que no me hizo un pueblo, y tiene forma de cinta. Ayer fui a ver un poste. No estaba en mis planes. Es culpa tuya. Doble paga este mes.',
  },

  genios: {
  "from": "Desde la Corte de las Lámparas",
  "first": "Has cumplido tu primer contrato. No olvides qué parte has pagado: un Deseo a tiempo vale más que una mano llena de promesas. La Corte reconoce a quien aprende a pedir sin olvidar lo que queda detrás.",
  "slump": "Los acuerdos difíciles enseñan a leer despacio. Conserva tus Deseos para abrir una brecha y apoya a tus genios con sus estructuras. Una cláusula bien guardada puede cambiar el rumbo de la próxima batalla.",
  "legend": "La novena puerta se ha abierto. No porque hubieras pedido más, sino porque aprendiste cuándo bastaba con un solo Deseo. Hemos dejado una lámpara encendida al otro lado; sabrás reconocer su luz."
},
  licantropos: {
  "from": "Desde la Manada de la Luna",
  "first": "Tu nombre ya se oye junto a las hogueras. Has aprendido que una herida puede despertar fuerza, pero no devuelve la Vida perdida. Regresa al claro antes del alba: la manada quiere escuchar cómo encontraste el camino.",
  "slump": "La luna no exige precipitarse. Protege a los heridos hasta su transformación y recuerda que la bestia también necesita llegar al enemigo. Mañana caminaremos otra vez; nadie aprende todas sus huellas en una noche.",
  "legend": "La Vieja Alfa ha callado para escuchar tu aullido. Hay quien domina una batalla; tú has aprendido a mantener unida a la manada. Cuando vuelvas al valle, encontrarás sitio junto a quienes guardan sus nombres más antiguos."
},
}
