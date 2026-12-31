import type { FactionId } from '../game'

export interface BookPage { readonly title: string; readonly text: string }

/** Victorias con un pueblo para abrir cada una de sus cuatro páginas: la primera se lee siempre. */
export const PAGE_WINS = [0, 1, 3, 6] as const
export const openPages = (wins: number): number => PAGE_WINS.filter((needed) => wins >= needed).length

/** El libro de cada pueblo (idea G28). Textos originales; la tercera página es siempre un episodio y la cuarta, lo que no cuentan. */
export const PEOPLE_BOOKS: Readonly<Record<FactionId, readonly [BookPage, BookPage, BookPage, BookPage]>> = {
  fury: [
    { title: 'La montaña que habla', text: 'Vivían en la ladera equivocada de un volcán. Cuando despertó, los demás pueblos huyeron valle abajo y ellos subieron. Dicen que alguien tenía que preguntarle qué quería. La respuesta fue un temblor, y todavía hoy se ponen en pie cada vez que lo oyen.' },
    { title: 'Nada se apaga', text: 'En la Caldera, dejar morir una brasa trae mala suerte: cada casa guarda una encendida desde el día en que nació su habitante más viejo. No construyen para que dure, construyen deprisa. Lo que arde se levanta otra vez por la tarde, un poco mejor.' },
    { title: 'La noche del yunque', text: 'Una riada de lava cortó el paso a la forja, con el fuego sagrado al otro lado. Borrán cruzó llevando el yunque a la espalda para no hundirse, y no volvió a soltarlo: se lo injertó. Kaela, que entonces era aprendiz, mantuvo la brasa viva soplando hasta el alba.' },
    { title: 'Lo que no cuentan', text: 'Kaela baja sola al cráter una vez al año. Todos creen que va a pedir fuerza. En realidad va a escuchar, porque la montaña habla cada vez más bajo. Por eso atacan tan pronto y tan lejos: buscan algo que la despierte antes de que se quede muda.' },
  ],
  arcane: [
    { title: 'Siete runas, seis respuestas', text: 'La Ciudadela flota sobre un lago helado porque sus fundadores no se pusieron de acuerdo sobre dónde apoyarla. Tallaron siete runas para explicar el mundo. Las seis primeras funcionan. La séptima solo hace preguntas, y es la que más custodian.' },
    { title: 'El silencio de las salas', text: 'Se habla poco y se escribe mucho. Cada error se archiva con el mismo cuidado que cada acierto, y hay quien ha dedicado su vida al ala de los errores. El hielo no es un arma para ellos: es la forma más educada de pedir a alguien que espere.' },
    { title: 'La tormenta detenida', text: 'Una tempestad iba a partir la torre en dos. Síalu salió al balcón y le habló, despacio, durante tres días. El rayo sigue ahí, quieto en el aire, y los estudiantes cuelgan de él los abrigos. Nadie ha querido preguntar qué ocurrirá cuando ella deje de hablar.' },
    { title: 'Lo que no cuentan', text: 'Oriel descifró la séptima runa hace años. La pregunta es muy corta: «¿Quién más está leyendo esto?». Desde entonces congela primero y pregunta después, y ha mandado tapar todas las ventanas que dan al vacío.' },
  ],
  nature: [
    { title: 'Antes que las montañas', text: 'El bosque estaba allí cuando las montañas aún eran una mala idea. Sus guardianes no lo plantaron ni lo gobiernan: un día se quedaron dormidos bajo los robles y despertaron con raíces pequeñas entre los dedos. Nadie se las cortó.' },
    { title: 'Un año para una puerta', text: 'Aquí nada se fabrica; se le pide a algo que crezca con esa forma. Una puerta tarda un año, un puente veinte. Los niños aprenden a esperar antes que a hablar. A cambio, ninguna de sus casas tiene goteras y todas dan fruta.' },
    { title: 'El hacha de plata', text: 'Un rey mandó talar el Robledal con un hacha que no se mellaba. Cortó mil árboles en una mañana y durmió satisfecho. Al despertar, el mango había echado hojas, el campamento tenía techo de ramas y no había salida. El hacha sigue allí. Da bellotas.' },
    { title: 'Lo que no cuentan', text: 'Márnak lleva tanto tiempo quieto que hay pájaros que lo heredan de sus padres. Verdania le lleva noticias cada primavera. La última vez él abrió los ojos y dijo una sola palabra: «Sequía». Desde ese día el bosque avanza, de noche, un paso.' },
  ],
  order: [
    { title: 'La primera vela', text: 'En la noche más larga, un soldado encendió una vela para no perder a su compañía. A la mañana siguiente había cuatro mil personas a su alrededor. El Bastión se levantó en ese mismo sitio, y la vela sigue encendida, con guardia a todas horas.' },
    { title: 'El turno de la luz', text: 'Todo el mundo hace guardia: reyes, panaderos y ángeles. Una hora al mes, junto a la vela, sin hablar. Se han firmado paces en esos silencios. Sus escudos llevan por dentro el nombre de quien está detrás, no el de quien los sostiene.' },
    { title: 'Las puertas del invierno', text: 'Con el enemigo encima, Veyra dejó abiertas las puertas hasta que entró el último campesino, que venía despacio porque traía una vaca. Costó una muralla. «El juramento no dice cuántos», respondió. A la vaca le pusieron su nombre y vivió dieciocho años.' },
    { title: 'Lo que no cuentan', text: 'La vela se apagó una vez. Fueron nueve segundos, en el turno de Asterin, que la volvió a encender con las manos temblando. No se lo ha contado a nadie. Desde entonces no ha vuelto a perder un combate, y tampoco ha vuelto a dormir una noche entera.' },
  ],
  shadow: [
    { title: 'Los que se quedaron', text: 'Hubo un funeral tan largo que los invitados envejecieron en él. Cuando terminó, algunos no supieron volver a casa y construyeron alrededor de la tumba. Así empezó la Corte del Luto: gente que un día fue a despedirse y no encontró la salida.' },
    { title: 'Buenos modales', text: 'En la Corte se cena tarde y se habla bajo. Todo se paga: un favor, un recuerdo, un año. Nadie roba, porque robar es de mala educación; se cobra un diezmo. A los muertos se les deja sitio en la mesa y, si no vienen, se les guarda el postre.' },
    { title: 'La risa de Malachar', text: 'Un asesino llegó hasta su cama y levantó el puñal. Malachar, sin abrir los ojos, se echó a reír. Rio hasta el amanecer. El asesino acabó sentado en el suelo, contándole su vida, y al salir el sol le pidió trabajo. Hoy le prueba la comida.' },
    { title: 'Lo que no cuentan', text: 'Orén lleva tres lutos. El primero es por su hermano y el segundo, por su rey. El tercero está doblado en un arcón, sin estrenar, con una nota que dice «todavía no». Malachar sabe para quién es, y por eso ya no se ríe cuando Orén entra en la sala.' },
  ],
  void: [
    { title: 'La orilla', text: 'El mundo tiene un borde, aunque casi nadie llega a verlo. Quienes lo encontraron se sentaron a mirar qué había después. Al cabo de un tiempo, lo que había después se sentó también, enfrente, y los miró a ellos.' },
    { title: 'Sin arriba', text: 'En la Orilla no se camina: se decide estar en otro sitio. Las casas no tienen puertas y los relojes marcan lo que les parece. No odian al resto del mundo; les parece demasiado seguro de sí mismo, y de vez en cuando le abren una grieta para que se ventile.' },
    { title: 'El barco que volvió antes', text: 'Mandaron una nave a medir la profundidad del vacío. Regresó el día anterior a zarpar, con la tripulación diez años mayor y el cuaderno en blanco. Zeph iba a bordo. Cuando le preguntaron qué había visto contestó: «A vosotros, desde abajo».' },
    { title: 'Lo que no cuentan', text: 'Nyxaris recuerda el Nexo entero, antes de que se rompiera en veintiocho tierras. Lo recuerda porque estaba dentro. No quiere destruir los demás Nexos: quiere volver a juntarlos, y no ve ninguna diferencia entre las dos cosas.' },
  ],
  duna: [
    { title: 'El Tribunal de Arena', text: 'Cuando el río dejó de crecer, los jueces bajaron al desierto a pedirle explicaciones. La arena contestó con un juicio: quien quisiera agua tendría que pesar su corazón. Desde entonces no lloran a sus muertos. Les dan un puesto en la administración.' },
    { title: 'Todo se apunta', text: 'Hay escribas para el trigo, para los sueños y para lo que cada cual se calló. Pagan por adelantado y cobran con intereses. Un habitante de Duna nunca dice «gracias»: dice «queda anotado», y es lo más cariñoso que vas a oírle.' },
    { title: 'El juicio del faraón', text: 'Un faraón se presentó ante la balanza con el corazón vaciado, para que no pesara. Khaeris lo miró un buen rato y dejó la pluma en la mesa. «No hay nada que pesar», dijo. Lo condenó a barrer el desierto. Lleva dos mil años y va por la mitad.' },
    { title: 'Lo que no cuentan', text: 'La balanza está trucada. Khaeris lo sabe, porque la arregló con sus propias manos: hace muchos siglos la inclinó a favor de un niño que no lo merecía del todo. Desde ese día gana siempre quien va perdiendo, y no piensa corregirlo.' },
  ],
  fimbul: [
    { title: 'El invierno que no termina', text: 'El sol se puso un martes y no volvió. Los clanes del norte se lo tomaron como un desafío. Encendieron el fuego en el salón, afilaron las hachas y acordaron que, si aquello era el final, más valía que alguien lo cantara bien.' },
    { title: 'El banco vacío', text: 'En el salón hay un banco para quienes cayeron ante alguien más fuerte, y otro, más corto, para quienes vencieron a alguien más débil. En el segundo nadie quiere sentarse. Las hachas se heredan y las cicatrices se explican una sola vez.' },
    { title: 'El duelo del lago', text: 'Un jarl retó a un gigante en mitad del lago helado. Pelearon hasta partir el hielo y cayeron juntos al agua. El gigante, que no sabía nadar, se agarró a él. Salieron abrazados. Desde entonces ese clan tiene un gigante en la mesa y muy poca comida.' },
    { title: 'Lo que no cuentan', text: 'Hildr elige a quién se lleva, y todos creen que escoge a los mejores. No es cierto: escoge a los que alguien echará de menos, porque son los únicos que cantarán en el salón. Lleva la cuenta de los que ha dejado vivir por no tener quien los llore.' },
  ],
  samsara: [
    { title: 'La rueda', text: 'Nadie recuerda quién la puso en marcha. Está en lo alto de los ghats, es de piedra y gira sola, muy despacio. Los primeros en llegar intentaron pararla. Ahora viven alrededor, al ritmo que ella marca, y procuran no meter los dedos.' },
    { title: 'Volver', text: 'Morir es una molestia, como mudarse. Al regresar te preguntan qué has aprendido y te devuelven tus cosas en una caja. Los elefantes suelen volver elefantes; dicen que ya acertaron a la primera. Las despedidas son cortas y los reencuentros duran tres días.' },
    { title: 'El músico y el demonio', text: 'Un demonio amenazó con comerse la aldea. El niño de la flauta le pidió escuchar antes una canción. Era tan larga que el demonio se murió de viejo, renació y volvió para oír el final. Todavía está allí, sentado. Dice que solo falta un trozo.' },
    { title: 'Lo que no cuentan', text: 'La rueda se para un instante cada noche. Indrayani es quien la empuja. Lo hace desde hace tantas vidas que ya no renace: no le queda tiempo. A veces mira a los que vuelven y les pregunta, como de pasada, qué tal es descansar.' },
  ],
  jade: [
    { title: 'El Mandato', text: 'El Cielo no nombra reyes: presta el Mandato. Es una tablilla de jade no mayor que una mano, y quien la tiene gobierna mientras la merezca. Se ha caído de las mangas de once emperadores. Siempre la encontró alguien que pasaba por allí.' },
    { title: 'La oficina celestial', text: 'Hasta la lluvia necesita un permiso con tres sellos. Hay un dragón encargado de las nubes y otro encargado de vigilar al primero. Funciona. En la corte, la cortesía es una forma de esgrima, y un té servido frío equivale a una declaración de guerra.' },
    { title: 'El melocotonero', text: 'Un general quiso robar un melocotón de la inmortalidad. Se coló en el jardín, trepó al árbol y descubrió que faltaban trescientos años para que madurasen. Decidió esperar en la rama. Es el jardinero jefe, y ya no recuerda por qué subió.' },
    { title: 'Lo que no cuentan', text: 'Xiwangmu tiene el Mandato en el bolsillo desde hace siglos. El que cambia de manos en las batallas es una copia, muy buena, que ella misma talló. Quería ver qué hacían con él. Aún no ha encontrado a nadie a quien darle el verdadero.' },
  ],
  olimpo: [
    { title: 'La medida', text: 'En lo alto de la Acrópolis hay una regla de bronce clavada en el suelo. Los dioses la dejaron para que los mortales supieran hasta dónde podían crecer. Es bastante generosa. Casi todos los héroes del lugar la han sobrepasado por un dedo.' },
    { title: 'Mármol y vino', text: 'Discuten en la plaza, compiten por todo y esculpen a los ganadores. Hay estatuas tan recientes que aún no han hecho lo que celebran. El mejor elogio es «a tu medida». El peor insulto, dicho en voz baja, es «qué ambición».' },
    { title: 'El que venció al eco', text: 'Un héroe ganó a todos los rivales de la ciudad y, como no quedaba nadie, desafió a su propio eco. Gritó más fuerte cada vez. El eco también. Aún se oye en los días claros. El héroe se marchó hace mucho, afónico, y cría cabras con bastante éxito.' },
    { title: 'Lo que no cuentan', text: 'Némesis midió a los dioses una vez, de noche, mientras dormían. Todos pasaban de la raya. No dijo nada. Se limitó a cambiar la regla de sitio, y desde entonces espera a que alguno pregunte por qué el Olimpo parece ahora un poco más bajo.' },
  ],
  sol: [
    { title: 'Cuatro soles antes', text: 'Hubo cuatro soles y los cuatro se apagaron: uno se lo comieron los jaguares, otro se lo llevó el viento. El quinto prometió quedarse, pero tiene hambre. Alguien debe levantarse antes que él y prepararle el desayuno.' },
    { title: 'La cuenta de los días', text: 'Aquí nadie pregunta «¿qué hora es?», sino «¿cuántos faltan?». El mercado empieza de noche y huele a cacao. Antes de cada batalla se canta, y quien va a ofrecerse elige la canción. Hay algunas muy alegres, y son las que más cuesta escuchar.' },
    { title: 'El guerrero que llegó tarde', text: 'Un guerrero jaguar se quedó dormido el día de su ofrenda. Corrió hasta el templo con el sol ya alto y los sacerdotes mirando al suelo. No había pasado nada. Aquella tarde se decidió no contárselo a nadie, y él aprendió a tejer.' },
    { title: 'Lo que no cuentan', text: 'Itzpapálotl también oyó la historia del guerrero dormido. Lleva desde entonces contando los días dos veces, por si el sol saliera solo. Todavía no se atreve a dejar uno sin ofrenda, porque si se equivocara no quedaría nadie a quien pedir perdón.' },
  ],
  bestiario: [
    { title: 'Donde acaba el mapa', text: 'Los cartógrafos escriben «aquí hay monstruos» cuando no saben qué poner. En este valle acertaron. Llegaron de todas partes, cada bestia con su leyenda a cuestas, hartas de que las persiguiera gente con lanza y ganas de estatua.' },
    { title: 'Pedir permiso', text: 'No hay jaulas ni silbatos. Quien quiere cruzar el valle se sienta a la entrada, deja comida y espera. A veces viene un cancerbero, huele tres veces y se aparta. A veces no. Los guardabestias llevan la ropa remendada y muy buen humor.' },
    { title: 'La siesta del kraken', text: 'Durante un verano, tres flotas buscaron una isla nueva que cambiaba de sitio. La última llegó a desembarcar, plantó un huerto y puso nombre a las colinas. En otoño, la isla abrió un ojo. Dejó que recogieran la cosecha antes de sumergirse.' },
    { title: 'Lo que no cuentan', text: 'Vaelith tiene en el brazo la marca de una mordedura muy antigua. No fue una bestia: fue un niño, el día en que ella, siendo cazadora, disparó a su madre behemot. Lo crio después. Ha crecido bastante, y los días de batalla es quien va delante.' },
  ],
  plaga: [
    { title: 'La puerta tapiada', text: 'Cuando empezaron las toses, la ciudad tapió el barrio pobre. Se oyó pedir pan, después agua y después nada. Al cabo de un mes, los golpes sonaron desde fuera de la muralla. Venían a devolver los ladrillos.' },
    { title: 'Todos cuentan', text: 'En la Cripta nadie se queda solo: es la primera norma y la única. Se camina junto, se espera al que perdió una pierna y se saluda a los recién llegados. No tienen prisa ni rencor. Muerden como otros dan la mano.' },
    { title: 'La boda', text: 'Una novia sana saltó el muro para casarse con un infectado. Los invitados apartaron la cara mientras el cura leía deprisa. Vivieron juntos once días y llevan juntos cuarenta años. Bailan muy mal. En la Cripta es la fiesta mayor.' },
    { title: 'Lo que no cuentan', text: 'Kessra no fue la primera en enfermar. Fue la médica que cerró la puerta del barrio por dentro, para que nadie pudiera culpar a los de fuera. Conserva la llave. De vez en cuando la mira y no recuerda qué abría, aunque sí que pesaba mucho.' },
  ],
  marea: [
    { title: 'Los hijos de la resaca', text: 'El mar se tragó su ciudad en una tarde. Ellos llegaron a la conclusión de que la ciudad estaba mal puesta. Se quedaron a vivir abajo y suben con la marea a ver cómo les va a los demás. Siempre se llevan algo de recuerdo.' },
    { title: 'Dos horarios', text: 'Con la bajamar se pesca, se discute y se tiende la ropa. Con la pleamar se reza, se nada y se invade. Mudarse de casa es normal: basta con soltarla. Dicen «hasta que vuelva» en vez de «adiós», y lo dicen en serio.' },
    { title: 'El faro que no quiso hundirse', text: 'Un farero siguió subiendo la luz mientras el agua cubría la torre: primero al tejado, luego a un mástil y al final la sostuvo en la mano. Los de abajo, admirados, le construyeron otro faro encima. Es la única torre del mar que guía en las dos direcciones.' },
    { title: 'Lo que no cuentan', text: 'Nerith oye la ciudad antigua cuando el agua está quieta: una campana y a alguien llamando a cenar. Bajó una vez a buscarla y encontró la mesa puesta. No ha vuelto a bajar, pero desde entonces la marea sube todos los años un palmo más.' },
  ],
  forja: [
    { title: 'El primer engranaje', text: 'Una relojera a la que todo se le rompía decidió construir algo que supiera arreglarse. Tardó cuarenta años. Cuando por fin se puso en pie, el autómata miró el taller, suspiró vapor y empezó por barrer. Así se fundó el Gremio.' },
    { title: 'El turno de noche', text: 'La Fundición no cierra. Las máquinas saludan a los relevos y tienen motes. Una pieza se firma por dentro, donde nadie la verá. Tirar algo que aún funciona es una falta grave, y por eso hay puertas que se abren con un remo.' },
    { title: 'La huelga de los titanes', text: 'Un invierno, los titanes de cuerda se pararon a la vez. No era una avería. Habían dejado en el suelo un tornillo cada uno, puestos en fila, que señalaban al maestro que llevaba tres noches sin dormir. Lo mandaron a la cama. Volvieron a andar al amanecer.' },
    { title: 'Lo que no cuentan', text: 'Torvald tiene una mano de hierro y dice que fue un accidente. La fabricó antes de necesitarla. Lleva los planos de la otra en el delantal, y los del corazón también. Solo le falta decidir en qué momento deja de ser el maestro y pasa a ser la obra.' },
  ],
  goblins: [
    { title: 'El Gremio de la Chispa', text: 'Se fundó tres veces, porque las dos primeras actas ardieron. Nació cuando un goblin apostó a que podía hacer volar un barril. Ganó la apuesta, perdió el barril y a los testigos se les cayeron las cejas. Preguntaron si podían apuntarse.' },
    { title: 'Normas de seguridad', text: 'La primera es no estar cerca. La segunda, avisar, si da tiempo. Todo se hace con chatarra de otros pueblos, que aquí se llama «materia prima abandonada». Los inventos se prueban en domingo, y los lunes hay un taller nuevo y mejores vistas.' },
    { title: 'El puente de Bromuro', text: 'Les encargaron un puente. Bromuro lo terminó en una tarde y lo inauguró con fuegos artificiales colocados debajo. El río cambió de cauce del susto. Como el agua ya no pasaba por allí, el puente no hacía falta, y cobraron por las dos cosas.' },
    { title: 'Lo que no cuentan', text: 'Bromuro no tiene tanta suerte. Lleva en el bolsillo una moneda con dos caras y la usa cuando alguien va a salir herido. Le quedan pocos trucos y cada vez más aprendices. Si algún día sale cruz, ha dejado escrito dónde esconder las mechas.' },
  ],
  tercios: [
    { title: 'El cuadro', text: 'Eran soldados de seis lenguas distintas que solo compartían las deudas. Alguien les enseñó a poner la pica junto a la del vecino y no moverse. Funcionó tan bien que siguieron haciéndolo cuando el reino que les debía la paga ya no existía.' },
    { title: 'La marmita', text: 'La compañía come de la misma olla: quien rompe la fila cena aparte, y es peor que un arresto. Se juega a los dados, se remienda y se discute de honor con los pies en el barro. Cada pica tiene nombre. Casi siempre es el de una madre.' },
    { title: 'El dique', text: 'Farnesio necesitaba cruzar un brazo de mar y no tenía barcos. Mandó hundir los que no tenía: carros, puertas, hasta la mesa de los mapas. Pasaron formados, con el agua al pecho y el tambor sobre la cabeza. El enemigo se quedó mirando y olvidó disparar.' },
    { title: 'Lo que no cuentan', text: 'En el centro del cuadro hay siempre un hueco del tamaño de un soldado. Los nuevos preguntan y los veteranos cambian de tema. Farnesio pasa revista cada noche, se detiene ante el hueco y dice un nombre distinto. Lleva veinte años y no ha repetido ninguno.' },
  ],
  kalevala: [
    { title: 'Al principio, un canto', text: 'En Pohjola el mundo no se hizo con las manos: alguien lo cantó, y desafinó un poco en la parte de los pantanos. Quien conoce la letra de una cosa puede pedirle que cambie. Por eso allí se saluda bajito y no se tararea cerca del agua.' },
    { title: 'Noches de seis meses', text: 'La noche dura medio año, y da tiempo a contar las historias enteras. Se tallan runas en abedul, se suda en cabañas de vapor y se corre desnudo por la nieve. El herrero del pueblo dice que una vez forjó el cielo. Nadie le lleva la contraria: se le nota.' },
    { title: 'El duelo de los cantores', text: 'Un joven retó a Väinämöinen a cantar. Empezó con brío. El viejo contestó con una estrofa y el muchacho estaba en el pantano hasta las rodillas; con la segunda, hasta la barba que aún no tenía. Se rindió. Al sacarlo, el viejo le pidió que le repitiera la melodía.' },
    { title: 'Lo que no cuentan', text: 'A Väinämöinen le falta un verso. Bajó a buscarlo al vientre de un gigante dormido, a la tierra de los muertos y al fondo del lago. Sabe que es el último, el que cierra la canción del mundo. Cada noche se alegra un poco de no encontrarlo.' },
  ],
  orcos: [
    { title: 'La hoguera que no se movió', text: 'Los clanes de la ceniza se reúnen donde el fuego lleva encendido generaciones. Recogen los cascos de quienes vencieron, y se los ponen encima de la pila con cuidado: son la memoria de gente que luchó bien. La pila ya se ve desde el mar.' },
    { title: 'Reparto', text: 'Entre clanes, un desafío decide quién dirige la marcha. Repartir el botín y cuidar de los pequeños decide quién merece seguir haciéndolo. Se come en corro, se grita por cariño y se marca la frente con ceniza, que es a donde todos vuelven.' },
    { title: 'El casco prestado', text: 'Una viuda cruzó sola el campamento para pedir el casco de su marido. Se hizo el silencio. Ghorak subió a la pila, lo encontró a la primera y le contó cómo había peleado. Ella lo llevó a casa. Al año siguiente lo devolvió: «Aquí se acuerda más gente».' },
    { title: 'Lo que no cuentan', text: 'Ghorak sabe de quién es cada casco; Ghorza sabe cuántos faltan. En la base de la pila hay uno sin nombre, pequeño y muy viejo, que no es de ningún enemigo. Cuando la Horda gasta sus trofeos, los dos comprueban primero que ese siga en su sitio.' },
  ],
  corsarios: [
    { title: 'El puerto sin mapa', text: 'Hay un puerto entre acantilados al que ningún mapa conduce dos veces. Lo levantaron tripulaciones que huían de guerras, de deudas y de señores. Tienen una sola ley: ningún barco abandona a otro de los suyos a la deriva.' },
    { title: 'Faroles verdes', text: 'La luz verde quiere decir «por aquí». La blanca, «ya te contaremos». Los pilotos dibujan cartas incompletas a propósito, y al casarse intercambian los trozos que faltan. En tierra bailan torcidos, porque echan de menos el balanceo.' },
    { title: 'El día sin niebla', text: 'Una mañana amaneció despejado y toda la flota del rey vio el puerto. Maera subió al farol, le puso un paño mojado encima y pidió que todos hirvieran agua. Cocinaron sopa para cuatro mil personas. A mediodía no se veía nada y olía estupendamente.' },
    { title: 'Lo que no cuentan', text: 'Marek tuvo puerto. Era el piloto que guio hasta allí a la flota del rey, por dinero, y que se arrepintió a mitad de camino. Encalló su propio barco para cerrar el paso. Lo rescataron sin preguntarle nada. Él sigue esperando la pregunta.' },
  ],
  hongos: [
    { title: 'Bajo la primera lluvia', text: 'En las cavernas de los ríos profundos crecieron ciudades de luz. Sus habitantes son de muchas formas y tamaños, y cada cual tiene su voz. Lo que comparten es la red: un hilo finísimo por el que viajan los avisos, los recuerdos y algún chiste.' },
    { title: 'Tender un hilo', text: 'Conectarse con alguien es un acto de confianza, y se puede deshacer. Se construyen puentes donde hace falta hablar. No hay plazas grandes, hay muchas pequeñas. Los ancianos se plantan cerca de los niños para que crezcan torcidos hacia ellos.' },
    { title: 'El minero perdido', text: 'Un minero cayó a la caverna con el pie roto. No veía a nadie, solo luces que se encendían de una en una, siempre un poco más adelante. Tardó dos días en salir. Al volver a casa encontró una seta diminuta en la bota. Le puso una lámpara al lado, por si acaso.' },
    { title: 'Lo que no cuentan', text: 'La red recibe recuerdos que no son suyos: una fragua, un mar, una vela que se apaga nueve segundos. Lumino los escucha y calla. Cree que el Nexo fue una red también, y que los veintiocho pueblos todavía estarían conectados si alguien contestara.' },
  ],
  enanos: [
    { title: 'Puertas más viejas que ellos', text: 'Excavaron buscando hierro y dieron con una puerta. Detrás había otra. Llevan mil doscientos años y van por la cuatrocientos ochenta y seis. Cada una tiene su llave y su guardián, porque detrás puede haber un camino, un refugio o algo con mucha paciencia.' },
    { title: 'Turnos de umbral', text: 'Los niños aprenden a cerrar antes que a abrir. En los salones hay cerveza, coros graves y una mesa para los que vuelven tarde. Regalar una llave es pedir matrimonio. Devolverla sin copia es un divorcio muy elegante.' },
    { title: 'La puerta que llamaba', text: 'La puerta doscientos nueve recibió tres golpes desde dentro. Se reunió el consejo, se armó el clan y se tardó un mes en decidir. Brottor abrió. Era otro enano, igual de armado, que llevaba un mes decidiéndose. Hoy los dos salones celebran juntos el invierno.' },
    { title: 'Lo que no cuentan', text: 'Más allá del gran umbral hay una grieta del Nexo. Brottor la oye respirar. Algunas noches abre el postigo un dedo, deja un plato de sopa y vuelve a cerrar. Por la mañana el plato está limpio, y una vez apareció una llave que ningún clan reconoce.' },
  ],
  centauros: [
    { title: 'Un hogar que se pliega', text: 'Las tribus siguen a las estaciones por la hierba alta. Todo lo que tienen se desmonta antes del alba: las tiendas, los telares, hasta el tribunal. Dicen que los pueblos con paredes acaban defendiendo las paredes.' },
    { title: 'El que va delante', text: 'El explorador sale primero y cena el último. Los ancianos recuerdan los pactos con cada valle y los cantan al cruzarlo, por si alguien los ha olvidado. Se compite en todo y se corre al lado de quien pierde, para que no llegue solo.' },
    { title: 'La carrera del río', text: 'Una crecida iba a alcanzar una aldea de gente a pie. Saira disparó flechas con cintas rojas de colina en colina, y la tribu entera galopó siguiéndolas. Llegaron antes que el agua. Se llevaron a todos a la grupa, incluido un cerdo muy digno.' },
    { title: 'Lo que no cuentan', text: 'Los ríos se están moviendo. Sairon dibuja las rutas nuevas y no enseña el mapa: todas se tuercen hacia el mismo punto, donde no debería haber nada. Allí el horizonte no se aleja cuando galopas. Lo ha probado tres veces. A la cuarta dio media vuelta.' },
  ],
  minotauros: [
    { title: 'Casas con pasillos', text: 'Las casas minotauro levantaron ciudades de piedra roja llenas de corredores. Los forasteros los llaman laberintos. Ellos los llaman «mi calle». Cada recodo recuerda a un antepasado, y quien se pierde aprende la historia de la familia a la fuerza.' },
    { title: 'La palabra en la arena', text: 'Los pleitos se resuelven en la arena, ante jueces y testigos, y el resultado obliga a los dos. Al terminar, el vencedor levanta al vencido y se come juntos. Un arquitecto de laberintos debe dejar siempre una salida: si no la hay, es una cárcel, y eso es de cobardes.' },
    { title: 'El hilo', text: 'Un héroe entró con espada y un ovillo para no perderse. En la tercera esquina encontró a una anciana minotauro que recogía el hilo, muy agradecida, porque hacía frío. Le tejió unos guantes y lo acompañó a la puerta. El héroe contó otra versión.' },
    { title: 'Lo que no cuentan', text: 'Dhorak ha oído pasos bajo la arena, en un corredor que ningún arquitecto dibujó. Avanza en línea recta y pasa por debajo de todas las casas. Ha prohibido hablar de él. Por las noches baja solo, cuenta las zancadas y vuelve antes de llegar al final.' },
  ],
  colosos: [
    { title: 'Antes de los nombres', text: 'No hay cronistas de esta era: nadie había inventado aún las palabras. Hay huellas del tamaño de una laguna, helechos altos como torres y un ruido grave que se siente en el pecho antes de oírse. Es la manada, que vuelve.' },
    { title: 'La ley de las crías', text: 'Las madres caminan por fuera y las crías por dentro. Los cazadores siguen de lejos, con más hambre que prisa. Cada cual sabe a quién teme y quién le teme, y con eso basta para que el valle amanezca entero la mayoría de los días.' },
    { title: 'El vado', text: 'La manada llegó a un río crecido con los cazadores detrás. Turia entró la primera y se quedó atravesada en la corriente, como un dique. Pasaron todos, uno a uno, pegados a su costado. También pasó, muy callado, un cazador joven. Ella lo vio y lo dejó.' },
    { title: 'Lo que no cuentan', text: 'Hay una estrella nueva que no se apaga de día. Turia ha dejado de mirar la hierba y mira arriba. No sabe lo que es, pero ha cambiado la ruta: ahora lleva a las crías hacia el norte, bajo tierra si hace falta, cada año un poco más deprisa.' },
  ],
  alba: [
    { title: 'La cinta blanca', text: 'Tras una guerra que perdieron todos, Ysolde ató una cinta blanca a un poste y se sentó a esperar. Llegó primero un orco con hambre, luego una elfa sin bosque. No preguntó de dónde venían. Preguntó si sabían pelar patatas.' },
    { title: 'Veintisiete formas de decir hola', text: 'En la Ciudadela hay una mesa larguísima donde nadie se sienta con los suyos. Se jura proteger a alguien concreto, con nombre, y se cumple. Las gestas se escriben en la pared, y las que salieron mal también, un poco más abajo.' },
    { title: 'Pip y la torre', text: 'Una torre enemiga cerraba el valle. Cinco campeones discutían la estrategia cuando se oyó un clic. Pip, que mide un metro, había entrado por la gatera, había quitado un tornillo y volvía con él en la mano. La torre tardó en darse cuenta. Después se sentó.' },
    { title: 'Lo que no cuentan', text: 'Hay un poste al que Ysolde no ha dejado atar ninguna cinta. Es el de su hermano Corvan, el primero al que pidió que viniera y el único que le dijo que no. En el otro bando lo llaman el Hombre de las Mil Marcas. La primera marca se la hizo ella.' },
  ],
  grillete: [
    { title: 'Los que sobraban', text: 'Cada pueblo tiene una puerta por la que echa a los suyos. Al otro lado se fueron encontrando: una curandera que envenenaba, un juez que cobraba, un sargento que corrió. Fundaron una cárcel, porque era lo único que sabían habitar, y tiraron la llave.' },
    { title: 'Precio y palabra', text: 'Todo tiene un precio y está escrito a la entrada. Nadie pregunta qué hiciste; se pregunta si volverías a hacerlo. No hay bandera. Hay un clavo donde colgaría, y cada cual le pone lo que trajo: una medalla, un anillo, un collar de perro.' },
    { title: 'La noche de las puertas', text: 'Un ejército rodeó la cárcel y exigió que se rindieran. Corvan abrió y sacó mesas, vino y una lista con lo que cobraban los soldados de fuera y lo que cobrarían dentro. Al amanecer el general seguía firme en su puesto. Estaba solo.' },
    { title: 'Lo que no cuentan', text: 'Corvan tiene la piel llena de marcas, una por cada pueblo que lo expulsó. Hay una más clara que las otras, en la muñeca, con forma de cinta. Cuando alguien quiere marcharse del Grillete, él la mira un momento y siempre deja la puerta abierta.' },
  ],

  genios: [
  {
    "title": "La Corte suspendida",
    "text": "Los puentes de latón unen patios que flotan sobre un mar de niebla. Ningún palacio ocupa el mismo lugar dos noches seguidas. Para volver a casa, sus habitantes siguen el sonido de la lámpara que dejaron encendida."
  },
  {
    "title": "Tres promesas",
    "text": "La lámpara concede tres Deseos y guarda memoria de cada uno. Recuperar una promesa exige un nuevo trato: no basta esperar otra noche. Los aprendices descubren pronto que saber callar también puede salvar una vida."
  },
  {
    "title": "El último contrato",
    "text": "La Guardiana custodia las lámparas y el Visir sus cláusulas. Ninguno puede devolver lo que no se ha gastado. Entre ambos conservan un acuerdo sin firmar, reservado para el día en que la Corte deje de flotar."
  },
  {
    "title": "El precio del reflejo",
    "text": "En los mosaicos se refleja cuanto falta. Quien compra una respuesta debe aprender a reconocer la ausencia que deja. Hay un patio donde nadie se mira desde que un mercader pidió olvidar la persona a la que esperaba."
  }
],
  licantropos: [
  {
    "title": "El valle que escucha",
    "text": "Entre abedules muertos y muros de pizarra, cada casa conserva dos puertas: una para quienes regresan andando y otra para quienes vuelven con la luna. Ninguna se cierra mientras quede un nombre sin responder en el claro."
  },
  {
    "title": "La herida y la forma",
    "text": "La transformación no cierra heridas. Cambia la fuerza y el paso de la misma criatura, que conserva su lugar en la manada. Por eso los veteranos protegen a los recién cambiados: la furia nunca ha servido de vendaje."
  },
  {
    "title": "La Vieja Alfa",
    "text": "No dirige a la manada desde un trono. Camina junto a los heridos y sabe qué aullido necesita una respuesta. Cada invierno escucha los nombres de quienes faltan y guarda para ellos un lugar junto a la hoguera más pequeña."
  },
  {
    "title": "Los que nunca cambian",
    "text": "Algunos lobos nacieron bajo un eclipse y permanecen siempre como bestias. Nunca necesitan una forma humana para reconocer a los suyos. Cuando el valle se pierde en la niebla, son ellos quienes encuentran primero la puerta de casa."
  }
],
}
