import type { QuoteMoment } from '../battle/commanderQuotes'

/**
 * F86 · frases propias de cada comandante. Se ganan jugando con él y se suman
 * a las de su facción: cuanto más se le conoce, más habla. Textos originales.
 */
export const VOICE_STEPS: readonly { readonly moment: QuoteMoment; readonly wins: number; readonly when: string }[] = [
  { moment: 'win', wins: 1, when: 'al ganar' },
  { moment: 'power', wins: 3, when: 'al usar su poder' },
  { moment: 'hurt', wins: 6, when: 'al recibir un golpe' },
]

/** En el orden de VOICE_STEPS: al ganar, al usar su poder y al recibir un golpe. */
export const COMMANDER_VOICES: Readonly<Record<string, readonly [string, string, string]>> = {
  'genios-la-guardiana-de-la-lampara': ['Has pedido lo justo. Eso también es sabiduría.', 'Lámpara antigua, recuerda nuestra promesa.', 'Ninguna herida borra un trato cumplido.'],
  'genios-el-visir-del-trato': ['La última cláusula estaba de nuestra parte.', 'Renegociemos lo que llamas imposible.', 'Anotaré este golpe entre tus deudas.'],
  'licantropos-la-vieja-alfa': ['El valle dormirá con todos sus nombres.', 'Que cada herida encuentre su aullido.', 'He sobrevivido a lunas más oscuras.'],
  'licantropos-el-cazador-mordido': ['Por fin conozco el rastro que llevaba dentro.', 'Hoy la presa decide cuándo empieza la caza.', 'La cicatriz me enseñará otra vez.'],
  'kaela-corazon-caldera': ['La montaña ha hablado. Tú has escuchado.', 'Corazón mío, sube a la superficie.', 'He dormido en lava. Esto es una brisa.'],
  'oriel-custodio-septima-runa': ['Buena pregunta la tuya. Esta era la respuesta.', 'Seis runas guardan silencio. La séptima, no.', 'Apunta eso: el rival también sabe leer.'],
  'verdania-guardiana-raices': ['Aquí crecerá algo bonito. Ya lo verás.', 'Despertad, abuelos de corteza.', 'He visto caer montañas. Sigo aquí.'],
  'asterin-protector-luz': ['Se hizo justicia. Atended también a sus heridos.', 'Que nadie quede fuera de esta luz.', 'Mientras yo esté en pie, detrás no pasa nada.'],
  'malachar-reidor-sombra': ['No te vayas todavía. Me estaba riendo.', '¿Oyes eso? Es tu sombra cambiando de dueño.', 'Vuelve a hacerlo. Casi tiene gracia.'],
  'nyxaris-heraldo-vacio': ['Llegué antes que tú a este final.', 'Doblo el mapa. Tú estabas en el pliegue.', 'Golpeaste el sitio donde estuve.'],
  'borran-yunque-vivo': ['Buen metal. Lástima de herrero.', 'Un martillazo y se acabó la discusión.', 'Soy el yunque. Llevo así toda la vida.'],
  'sialu-lengua-de-hielo': ['Shhh. Ya está. Ya no hace frío.', 'Quieto. Así. Ni respires.', 'El hielo cruje antes de aguantar.'],
  'marnak-raiz-profunda': ['¿Ya? Apenas me había despertado.', 'Tiro de una raíz. Se mueve el valle entero.', 'Mmm. ¿Eso ha sido un pájaro?'],
  'veyra-espada-consagrada': ['Juramento cumplido. Hoy.', 'Esta hoja no se alza dos veces por lo mismo.', 'De rodillas solo me pongo para jurar.'],
  'oren-el-tercer-luto': ['El luto que tenía preparado era el tuyo.', 'Cambio de velo. Apartad la vista.', 'Este lo añado a la lista. Al final.'],
  'zeph-sin-orilla': ['Mira hacia atrás. ¿Ves tu costa? Yo tampoco.', 'Olvida el suelo un momento.', 'Me has tocado. Qué sensación tan antigua.'],
  'khaeris-la-balanza': ['El plato ha bajado. No hay más que hablar.', 'Pon la mano aquí. No tiembles, se nota.', 'Lo que me quitas también pesa. En tu lado.'],
  'hildr-la-que-elige': ['Tú no. Tú, sí. Y tú también vienes.', 'Hoy vuelo bajo. Procurad que os vea.', 'Bien. Ya sé a quién mirar.'],
  'indrayani-la-rueda': ['No es un final. Es la parte de abajo.', 'Una vuelta más, despacio.', 'Todo golpe vuelve al sitio de donde salió.'],
  'xiwangmu-la-reina-madre': ['Tres mil años de espera y qué rápido ha sido.', 'Abrid el jardín. Solo un instante.', 'Has pisado una flor. Eso no te lo perdono.'],
  'nemesis-la-que-mide': ['Ni un palmo más de lo que te tocaba.', 'A ver cuánto te has pasado de la raya.', 'Anotado. Con intereses.'],
  'itzpapalotl-mariposa-obsidiana': ['Mira el horizonte. Eso naranja eres tú.', 'Alas negras, amanecer rojo.', 'Cada filo que pierdo corta a alguien al caer.'],
  'vaelith-la-guardabestias': ['Ya podéis comer. Con modales.', 'Yo no doy órdenes. Solo digo que hay hambre.', 'No haré nada. Pero ella te ha visto.'],
  'kessra-paciente-cero': ['Respira hondo. Eso es. Ya eres de los nuestros.', 'No duele. Bueno, a mí no.', '¿Era importante, eso que me has quitado?'],
  'nerith-voz-de-la-resaca': ['Sube la marea y se borran las huellas.', 'Escucha cómo se retira. Ahora corre.', 'Al agua no se le hacen heridas.'],
  'torvald-maestro-del-yunque': ['Encajó a la primera. Como debe ser.', 'Dad presión. Más. Ahora.', 'Se ha doblado una pieza. Hay repuestos.'],
  'bromuro-el-afortunado': ['¡Y con todos los dedos que tenía esta mañana!', '¡Agachaos! ¡O no! ¡Yo qué sé!', '¡Eso no era yo! ¡Eso era el ayudante!'],
  'farnesio-duque-de-parma': ['Señores, la plaza es nuestra. Contad a los hombres.', 'Cerrad filas y picas al frente.', 'Que no se vea hueco en la línea.'],
  'vainamoinen-el-cantor-eterno': ['Y así termina este canto. Hay más.', 'Tres palabras bastan, si son las antiguas.', 'Se me ha roto una cuerda. Quedan otras cuatro.'],
  'ghorak-el-que-cuenta-cascos': ['Uno, dos… No, ese ya estaba contado.', '¡Traedme cascos! ¡Y que no estén abollados!', '¡Mi casco no! ¡El mío no se cuenta!'],
  'ghorza-memoria-de-la-pila': ['Ponedlo arriba, que se vea desde el camino.', 'Este casco me lo contó todo.', 'No sé quién eres. Pero tu casco lo recordaré.'],
  'marek-el-sin-puerto': ['Levad el ancla. Aquí ya no queda nada nuestro.', 'Viento de popa y ni una luz.', 'Vía de agua a babor. Nada nuevo.'],
  'lumino-voz-de-la-red': ['Lo han visto todos. Lo recordarán todos.', 'Uno llama y contestamos mil.', 'Hemos sentido eso hasta en el último hilo.'],
  'brottor-guardian-del-umbral': ['Cerrad con dos vueltas. Y ahora, cerveza.', 'De aquí no se pasa sin llamar.', 'La puerta tiene marcas peores. De mi abuelo.'],
  'sairon-explorador-del-horizonte': ['¿Veis aquella colina? Mañana, la siguiente.', 'Leed el viento. Corred con él.', 'Un tropiezo no es una caída.'],
  'maera-la-del-farol': ['Apaga el farol. Ya estamos todos.', 'Seguid la luz verde. Los demás, que se pierdan.', 'Parpadea, pero no se apaga.'],
  'saira-flecha-del-ocaso': ['La flecha ya estaba en el aire cuando preguntaste.', 'Con el sol a la espalda no me verás venir.', 'Me has alcanzado. No volverá a pasar.'],
  'dhorak-rey-del-umbral-de-arena': ['Levántate. Has peleado bien.', 'Un paso. Y otro. Y el muro cede.', 'De frente. Siempre de frente.'],
  'turia-la-madre-de-la-manada': ['Volvamos. Los pequeños tienen sed.', 'Pisad todos a la vez.', 'Eso le habría dolido a alguien más joven.'],
  'ysolde-la-que-reune-pueblos': ['Sentaos todos. Hoy cabemos en la misma mesa.', 'Cada uno con su bandera. Todos conmigo.', 'Atadme la cinta más fuerte. Seguimos.'],
  'el-hombre-de-las-mil-marcas': ['Guardad los grilletes. Que se los encuentre su dueño.', 'Soltad a los de abajo.', 'Otra marca. Hazme sitio en el hombro.'],
  'nebet-cartografa-de-las-dunas': ['Este sitio ya sale en mi mapa.', 'Por aquí no había camino. Ahora sí.', 'Se ha borrado un trozo. Lo dibujo otra vez.'],
  'eldrik-herrero-de-la-escarcha': ['Frío el hierro, frío el trato. Hecho.', 'Soltad cadena. Toda.', 'Abolladuras así le he quitado yo a un barco.'],
  'viren-barquero-de-la-rueda': ['Hemos llegado. Cuidado al bajar.', 'Cambiad de sitio, que la barca se inclina.', 'Ha entrado agua. Siempre entra un poco.'],
  'shen-luo-maestro-de-las-esclusas': ['El arroz volverá a crecer. Paciencia.', 'Tercera compuerta. Abridla del todo.', 'Una fuga. Escuchad por dónde suena.'],
  'melanto-alfarero-de-los-juramentos': ['Lo prometiste. El barro se acuerda.', 'Todavía quema. Dejadlo reposar en la línea.', 'Una grieta. Con esto empieza otra vasija.'],
  'tecuan-guardian-del-eclipse': ['Ha vuelto el sol. No siempre lo hace.', 'Que nadie mire arriba. Avanzad a oscuras.', 'Para golpes así guardé fuego en las piedras.'],
  'odran-pastor-de-grifos': ['Ya está, ya está. Volved al nido.', 'Dos dedos, un silbido.', 'Esa pluma era de la cría. Muy mal hecho.'],
  'morbel-sepulturero-del-pantano': ['Aquí cabe uno más. Siempre cabe.', 'Más hondo. Todavía se oye algo.', 'Tierra en la cara. Es mi día a día.'],
  'brum-piloto-de-arrecifes': ['Fondo limpio. Podéis pasar.', '¡Timón a la contra! ¡Ahora!', 'Ha rozado la quilla. Nada más.'],
  'yrsa-sopladora-de-vidrio': ['Miradlo al trasluz: ni una burbuja.', 'No respiréis todavía. Ahora.', 'Cuidado con los cristales. Son míos.'],
  'pizca-jefa-de-evacuacion': ['¡Estamos todos! ¡He contado dos veces!', '¡Fuera, fuera, fuera! ¡El bocadillo se queda!', '¡Esto no salía en el simulacro!'],
  'ines-de-lujan-maestra-de-puentes': ['Ha cruzado el último. Cortad las amarras.', 'Barca, tablón, barca. Sin mirar abajo.', 'Cruje, pero aguanta. Igual que yo.'],
  'ailikki-zurcidora-de-auroras': ['Se nota la costura, pero no se descose.', 'Pasadme el hilo verde. El violeta, luego.', 'Un siete en la manga. Y otro en el cielo.'],
  'velo-mensajera-de-las-esporas': ['Hasta la rama más lejana se ha enterado.', 'Soplad. Yo voy detrás.', 'Se ha soltado un hilo. Voy volando.'],
  'sigrun-escucha-de-las-vetas': ['¿Lo oís? Ahora la piedra está tranquila.', 'Callad. Detrás de ese muro hay hueco.', 'Eso ha sonado a hueco. Era mi casco.'],
  'ardea-trazadora-del-laberinto': ['Tenías la salida detrás. Nadie mira detrás.', 'Izquierda, izquierda y a través.', 'Me he equivocado de esquina. Una de cada cien.'],
  'kirr-vigia-del-risco': ['Baja el agua. Ya se ve la hierba.', 'Arriba. Todos arriba. Ya.', 'A mí, lo que quieras. Los huevos ni los mires.'],
  'beltran-custodio-de-los-nombres': ['Decid conmigo sus nombres. Despacio.', 'Responded cuando os llame.', 'Queda sitio en el escudo. Pero hoy no escribo el mío.'],
  'nara-cerrajera-del-motin': ['Puerta abierta. No la cierres al salir.', 'Chss. Esta la hice yo.', 'Más apretaban los grilletes.'],
}

export const unlockedVoices = (commanderId: string, wins: number, moment: QuoteMoment): readonly string[] => {
  const voices = COMMANDER_VOICES[commanderId]
  return voices ? VOICE_STEPS.flatMap((step, index) => (step.moment === moment && wins >= step.wins ? [voices[index]!] : [])) : []
}
