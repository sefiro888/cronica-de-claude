import type { FactionId } from '../game'

/**
 * Alianzas y odios entre pueblos (idea G29) y lo que se dicen sus comandantes
 * al encontrarse (G32). `talk` va en el mismo orden que `between`: habla el
 * primero y contesta el segundo. No nombran a nadie, porque un pueblo puede
 * venir con su segundo comandante.
 */
export interface Bond {
  readonly between: readonly [FactionId, FactionId]
  readonly kind: 'amistad' | 'odio'
  readonly why: string
  readonly talk: readonly [string, string]
}

export const BONDS: readonly Bond[] = [
  { between: ['genios', 'arcane'], kind: 'amistad', why: 'La Corte presta lámparas a quienes estudian las runas. Los sabios devuelven cada una con una pregunta nueva grabada en su base.', talk: ['Traigo una respuesta con tres cláusulas.', 'Me basta con entender la primera.'] },
  { between: ['genios', 'void'], kind: 'odio', why: 'Un contrato exige que las palabras permanezcan. El Vacío borra las promesas antes de que llegue la hora de cumplirlas.', talk: ['Lo prometiste por escrito.', 'Ya no existe aquel papel.'] },
  { between: ['licantropos', 'nature'], kind: 'amistad', why: 'La Arboleda esconde a los heridos cuando las campanas del valle llaman a la caza. La Manada protege sus raíces al regresar.', talk: ['Guardasteis nuestro rastro.', 'El bosque también reconoce a su familia.'] },
  { between: ['licantropos', 'plaga'], kind: 'odio', why: 'La mordedura de la Manada conserva a quien cambia. El Contagio pretende borrar incluso su nombre, y el valle no lo tolera.', talk: ['La herida sigue siendo mía.', 'Pronto no recordarás de quién era.'] },
  { between: ['alba', 'order'], kind: 'amistad', why: 'El Bastión les prestó las primeras tiendas y nunca las ha pedido. La Compañía hace guardia junto a la vela una noche al año.', talk: ['Vuestra vela se ve desde nuestra torre.', 'Y vuestra torre, desde la vela. Empecemos con cuidado.'] },
  { between: ['alba', 'hongos'], kind: 'amistad', why: 'La red guía a los que llegan heridos de noche hasta la Ciudadela. Nadie se lo pidió. Alguien dejó una seta luminosa en la puerta y así empezó.', talk: ['Anoche trajisteis a tres de los nuestros. Gracias.', 'Eran cuatro. El cuarto se quedó a cenar.'] },
  { between: ['order', 'tercios'], kind: 'amistad', why: 'Defendieron la misma muralla durante un invierno. Unos ponían la fe y otros la pólvora, y descubrieron que compartían sopa.', talk: ['¿Aún os falta un hombre en el centro del cuadro?', 'Aún. Y a vosotros, dormir.'] },
  { between: ['enanos', 'forja'], kind: 'amistad', why: 'Los clanes ponen el metal y el Gremio, la cuerda. Cada puerta nueva lleva una bisagra firmada por dentro.', talk: ['¿Cómo va mi bisagra?', 'No chirría. En nuestro pueblo eso es un poema.'] },
  { between: ['enanos', 'minotauros'], kind: 'amistad', why: 'Unos hacen puertas y otros pasillos: el encargo perfecto. Cada década construyen juntos algo de lo que tardan un mes en salir.', talk: ['Aquel pasillo vuestro no llevaba a ninguna parte.', 'Llevaba a la taberna. Vosotros girasteis mal.'] },
  { between: ['nature', 'hongos'], kind: 'amistad', why: 'Bajo tierra, las raíces y los hilos se dan la mano. El bosque sabe lo que ocurre en las cavernas antes que las cavernas.', talk: ['Vuestros hilos hacen cosquillas a mis raíces.', 'Es que preguntan por ti.'] },
  { between: ['nature', 'centauros'], kind: 'amistad', why: 'Las tribus rodean el bosque para no pisar los brotes, y el bosque les abre un claro cada otoño para que acampen.', talk: ['Has dado un rodeo de tres días para no pisar un brote.', 'Cuatro. Había dos brotes.'] },
  { between: ['orcos', 'centauros'], kind: 'amistad', why: 'Comparten la costumbre de moverse y la de cuidar de los pequeños. Una vez al año corren juntos y nadie apunta quién gana, aunque todos lo recuerdan.', talk: ['¡Este año corremos más!', 'Eso gritaste el pasado, desde muy atrás.'] },
  { between: ['colosos', 'bestiario'], kind: 'amistad', why: 'La manada cruza el valle de las bestias sin que nadie levante la cabeza. Los guardabestias se descalzan cuando pasa.', talk: ['…', 'Lo sé, vieja amiga. Yo tampoco quería que fuera hoy.'] },
  { between: ['corsarios', 'marea'], kind: 'amistad', why: 'Tienen un trato: lo que se hunde es de unos y lo que flota es de otros. Lo que se queda a media agua se juega a los dados.', talk: ['Aquel cofre flotaba. Tengo testigos.', 'Tus testigos respiran agua desde ayer.'] },
  { between: ['corsarios', 'goblins'], kind: 'amistad', why: 'Los corsarios compran pólvora sin preguntar y los goblins la venden sin avisar. Es la amistad más ruidosa de la costa.', talk: ['Tu último barril estalló antes de llegar.', '¡Entrega rápida! ¿De qué te quejas?'] },
  { between: ['marea', 'void'], kind: 'amistad', why: 'Los dos viven junto a algo que no tiene fondo. Se visitan sin hablar y a ambos les parece una conversación excelente.', talk: ['Tu abismo está más abajo que el mío.', 'El tuyo, al menos, tiene peces.'] },
  { between: ['fimbul', 'kalevala'], kind: 'amistad', why: 'Son vecinos del frío. Unos cuentan la batalla a gritos, los otros la cantan bajito, y luego comparten la cabaña de vapor hasta que se les olvida el motivo.', talk: ['Después de esto, vapor y cerveza.', 'Después de esto, una canción. Larga.'] },
  { between: ['jade', 'arcane'], kind: 'amistad', why: 'Se mandan libros con notas en los márgenes desde hace siglos. La nota más reciente ocupa ya tres libros.', talk: ['Aún me debes la respuesta de la página noventa.', 'Está en el margen de la noventa y uno.'] },
  { between: ['jade', 'samsara'], kind: 'amistad', why: 'Comparten un río y la idea de que todo se resuelve con paciencia y un té. A la tercera taza suelen haber cambiado de tema.', talk: ['¿Otra vez tú? ¿En esta vida también?', 'Me gustaba el té.'] },
  { between: ['duna', 'samsara'], kind: 'amistad', why: 'Cada cien años se sientan a discutir qué pasa después de morir. Ninguno convence al otro, y los dos preparan la siguiente discusión con mucha ilusión.', talk: ['Tu gente vuelve sin pasar por el Tribunal.', 'Tu gente podría volver si le dejaras la puerta abierta.'] },
  { between: ['duna', 'olimpo'], kind: 'amistad', why: 'Unos pesan corazones, otros miden ambiciones. Se intercambian casos difíciles y se ríen, muy serios, de los mismos reyes.', talk: ['¿Lo pesas tú o lo mido yo?', 'Que decida el tablero. Descansamos los dos.'] },
  { between: ['fury', 'sol'], kind: 'amistad', why: 'Para el pueblo del Quinto Sol, un volcán es alguien que se atreve a amanecer cuando quiere. En la Caldera les parece el mejor piropo que han oído.', talk: ['Mi montaña ha madrugado más que tu sol.', 'Por eso hoy he venido a verla de cerca.'] },
  { between: ['shadow', 'plaga'], kind: 'amistad', why: 'La Corte es la única que les pone cubiertos. Los de la Cripta son los únicos que se quedan hasta el postre.', talk: ['Os guardamos el sitio junto a la ventana.', 'Todos… iremos… todos.'] },
  { between: ['shadow', 'grillete'], kind: 'amistad', why: 'Se deben favores tan antiguos que nadie sabe ya quién va perdiendo. Prefieren no echar la cuenta: los dos creen que ganan.', talk: ['Me debes un favor.', 'Mira tu bolsillo. Ya no.'] },

  { between: ['alba', 'grillete'], kind: 'odio', why: 'Los fundaron dos hermanos. Ella pregunta si vendrás. Él, si volverías a hacerlo. Llevan veinte años sin cenar en la misma mesa.', talk: ['Todavía hay un sitio en la mesa.', 'Todavía hay una puerta abierta. Es la misma, hermana.'] },
  { between: ['order', 'shadow'], kind: 'odio', why: 'Unos juraron que nadie se quedaría a oscuras. Los otros nacieron de un funeral que no acabó. Cada uno está convencido de estar consolando a los muertos.', talk: ['Aparta la sombra de mi gente.', 'Tu gente la trae puesta, a la espalda.'] },
  { between: ['order', 'orcos'], kind: 'odio', why: 'En la pila de la Horda hay cascos del Bastión. Ellos los guardan con respeto y los otros los quieren enterrar con respeto, y ahí está el problema.', talk: ['Devolvednos los cascos de los nuestros.', '¡Aquí los recordamos todas las noches! ¿Y vosotros?'] },
  { between: ['fury', 'nature'], kind: 'odio', why: 'Una sola tarde de viento bastó. El bosque ha vuelto a crecer sobre aquella ladera, y en la Caldera lo toman por una provocación.', talk: ['Hueles a leña.', 'Y tú, a la última vez.'] },
  { between: ['arcane', 'void'], kind: 'odio', why: 'La séptima runa hace preguntas y alguien, desde el otro lado, las contesta. En la Ciudadela han tapado las ventanas.', talk: ['Deja de responder a mi runa.', 'Deja tú de preguntar tan alto.'] },
  { between: ['arcane', 'kalevala'], kind: 'odio', why: 'Unos creen que lo que no está escrito no existe. Los otros, que escribir una canción es matarla. Llevan un siglo corrigiéndose.', talk: ['¿Tienes fuentes para esa estrofa?', 'Una. Mana detrás de mi casa.'] },
  { between: ['goblins', 'forja'], kind: 'odio', why: 'Les roban piezas del taller. Lo que el Gremio no perdona es que, montadas al revés y con saliva, a veces funcionan mejor.', talk: ['Ese engranaje es mío.', '¡Era! ¡Ahora es un sombrero!'] },
  { between: ['goblins', 'colosos'], kind: 'odio', why: 'Probaron un petardo cerca de los nidos. La manada no entiende de disculpas. Entiende muy bien de olores.', talk: ['¡Quietos, que a lo mejor no nos ha visto!', '…'] },
  { between: ['olimpo', 'minotauros'], kind: 'odio', why: 'Medio Olimpo se hizo famoso contando que venció a un monstruo en un laberinto. El monstruo era un señor mayor en su pasillo.', talk: ['Nuestros héroes hablan mucho de vuestra casa.', 'Que cuenten también quién les abrió la puerta.'] },
  { between: ['olimpo', 'bestiario'], kind: 'odio', why: 'Las bestias del valle recuerdan a los héroes: venían de uno en uno, con lanza, y se marchaban con un trozo de alguien.', talk: ['Vuestras bestias han sobrepasado la medida.', 'La medida la pusisteis vosotros. Con lanzas.'] },
  { between: ['centauros', 'minotauros'], kind: 'odio', why: 'Pasillos contra praderas. Cada vez que las casas de piedra roja añaden un ala, la llanura pierde una ruta.', talk: ['Habéis puesto un muro en mi camino.', 'Has puesto un camino en mi muro.'] },
  { between: ['fimbul', 'sol'], kind: 'odio', why: 'En el norte llevan una vida entera sin amanecer. Y al sur hay un pueblo que presume de despertar al sol todos los días.', talk: ['Así que lo teníais vosotros.', 'Se queda donde le damos de comer.'] },
  { between: ['corsarios', 'tercios'], kind: 'odio', why: 'Una flota con la paga de tres años desapareció en la niebla. La compañía sigue esperando el dinero, y los corsarios, a que prescriba.', talk: ['Nos debéis tres años de paga.', 'La niebla no da recibos, capitán.'] },
  { between: ['corsarios', 'jade'], kind: 'odio', why: 'El Trono de Jade exige un permiso sellado para fabricar niebla. Los corsarios mandaron la solicitud doblada en forma de barco.', talk: ['Vuestra niebla carece de permiso.', 'El permiso se perdió. En la niebla.'] },
  { between: ['marea', 'enanos'], kind: 'odio', why: 'El agua busca siempre la rendija, y ellos llevan mil doscientos años tapando rendijas. No es nada personal. Precisamente por eso no tiene arreglo.', talk: ['Toda puerta se abre si se espera bastante.', 'Traigo estopa y mil años de paciencia.'] },
  { between: ['plaga', 'samsara'], kind: 'odio', why: 'Quien muere en la Cripta se levanta en el acto y no llega a la rueda. En los ghats hay familias que llevan años guardando la caja de alguien que no vuelve.', talk: ['Devuelve a los que no has dejado marchar.', 'Están… bien… aquí.'] },
  { between: ['plaga', 'hongos'], kind: 'odio', why: 'De lejos los confunden: dos pueblos bajo tierra, los dos unidos. La red pregunta antes de tocar. A la Cripta nunca se le ocurrió preguntar.', talk: ['Unirse es que el otro pueda decir que no.', '¿Por qué… diría… que no?'] },
  { between: ['plaga', 'duna'], kind: 'odio', why: 'Miles de muertos andando sin sentencia, sin peso y sin expediente. Para el Tribunal es la mayor falta de orden de la historia.', talk: ['Ninguno de los tuyos ha pasado por mi balanza.', 'No… cabemos.'] },
]

export const bondsOf = (faction: FactionId): readonly (Bond & { readonly other: FactionId })[] =>
  BONDS.flatMap((bond) => (bond.between.includes(faction) ? [{ ...bond, other: bond.between[bond.between[0] === faction ? 1 : 0] }] : []))

/** Lo que se dicen, en el orden en que se pregunta: primero la frase de `first`. */
export const talkBetween = (first: FactionId, second: FactionId): readonly [string, string] | undefined => {
  const bond = first === second ? undefined : BONDS.find(({ between }) => between.includes(first) && between.includes(second))
  if (!bond) return undefined
  return bond.between[0] === first ? bond.talk : [bond.talk[1], bond.talk[0]]
}
