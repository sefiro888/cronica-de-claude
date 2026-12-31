import type { QuoteMoment } from './commanderQuotes'
import type { RivalMoment } from './rivalVoices'

/**
 * Lo que dice cada segundo comandante. Las frases por pueblo se escribieron
 * pensando en el primero («Yo elijo quién cae hoy» es de Hildr): en boca del
 * otro sonaban ajenas. Textos originales del proyecto.
 */
export type LeaderQuotes = Readonly<Record<QuoteMoment, readonly [string, string]> & Record<RivalMoment, string>>

export const LEADER_QUOTES: Readonly<Record<string, LeaderQuotes>> = {
  'genios-el-visir-del-trato': { power: ['Volvamos a leer el contrato.', 'Incluso lo imposible puede renegociarse.'], hurt: ['Eso no figuraba entre tus derechos.', 'Anotado en la cuenta pendiente.'], win: ['El último sello lleva mi firma.', 'Un trato impecablemente cumplido.'], back: 'He añadido una cláusula.', proud: 'Tu deuda vuelve a crecer.', yields: 'Aceptaré el precio de esta derrota.' },
  'licantropos-el-cazador-mordido': { power: ['La caza empieza dentro.', 'Ahora conozco ambas huellas.'], hurt: ['Esta herida también me enseñará.', 'Aún reconozco mi nombre.'], win: ['El rastro terminaba aquí.', 'Hoy vuelvo con la manada.'], back: 'He cambiado de rastro.', proud: 'La presa ya conoce el camino.', yields: 'Volveré cuando calle la luna.' },
  'borran-yunque-vivo': {
    power: ['¡Martillo arriba! Y ahora, abajo.', 'Al rojo vivo. Ahora sí.'],
    hurt: ['Más fuerte me han templado.', '¿Lo has oído? Ha sonado a campana.'],
    win: ['Pieza terminada.', 'Se acabó el turno de fragua.'],
    back: 'He pasado la noche dándole al fuelle.', proud: 'Tu escudo lo usamos de bandeja.', yields: 'Me has doblado. Eso no lo hace cualquiera.',
  },
  'sialu-lengua-de-hielo': {
    power: ['Una palabra mía y el aire se para.', 'Despacio. Que el frío haga su trabajo.'],
    hurt: ['Se ha agrietado. Se volverá a helar.', 'Ay. Eso estaba caliente.'],
    win: ['Todo quieto. Qué descanso.', 'Nieve sobre tus huellas. Y ya.'],
    back: 'El deshielo dura poco. Aquí estoy.', proud: '¿Se te han calentado ya las manos?', yields: 'Me derrito. Disfruta de la primavera.',
  },
  'marnak-raiz-profunda': {
    power: ['Hmm. Habrá que moverse.', 'Tengo raíces debajo de tu casa.'],
    hurt: ['Eso me ha quitado un poco de musgo.', 'Las prisas. Siempre las prisas.'],
    win: ['Listo. Vuelvo a lo mío.', 'Ya puedo sentarme otra vez.'],
    back: 'Me dormí un rato. ¿Por dónde íbamos?', proud: 'Aún tengo tu espada clavada. No molesta.', yields: 'Me tumbo. Un siglo, nada más.',
  },
  'veyra-espada-consagrada': {
    power: ['Un solo tajo. Y limpio.', 'Por lo que juré al alba.'],
    hurt: ['La hoja tiene una mella. Yo, también.', 'He sangrado por menos y por peor.'],
    win: ['Envainad. Ha terminado.', 'La palabra dada se cumple así.'],
    back: 'Juré volver. Yo cumplo.', proud: 'Levanta la guardia. La otra vez la tenías baja.', yields: 'Mi espada es tuya. Cuídale el filo.',
  },
  'oren-el-tercer-luto': {
    power: ['Primer velo, segundo velo… y el tercero.', 'Que alguien apague esa vela.'],
    hurt: ['De negro no se nota la sangre.', 'Habrá que encargar otra corona.'],
    win: ['Te acompaño en el sentimiento.', 'Una ceremonia breve. Las mejores.'],
    back: 'Me quité el luto por ti. Vuelvo a ponérmelo.', proud: 'Llevé flores a tu derrota. Blancas.', yields: 'Esta vez el entierro es mío. No faltes.',
  },
  'zeph-sin-orilla': {
    power: ['Suelta la cuerda. No hace falta.', 'No hay arriba. No hay abajo.'],
    hurt: ['Qué raro. Eso tenía borde.', 'Algo mío se ha quedado allí contigo.'],
    win: ['Y la orilla se acabó.', 'Ahora tú también flotas.'],
    back: 'Di la vuelta. O la dio el mundo.', proud: 'Sigues mirando al suelo. No está.', yields: 'He tocado fondo. No sabía que hubiera.',
  },
  'ghorza-memoria-de-la-pila': {
    power: ['¡Que la pila os oiga!', '¡Por todos los que están en lo alto del montón!'],
    hurt: ['¡Me lo apunto! ¡Aquí! ¡Con una piedra!', '¡He visto caer cascos mejores!'],
    win: ['Uno más para la pila. Y este brilla.', '¡Contadlo bien, que no se olvide!'],
    back: 'Tu casco tiene sitio reservado desde aquel día.', proud: 'Les cuento tu derrota a los pequeños. Se ríen mucho.', yields: 'Esto también se cuenta. Buen golpe.',
  },
  'maera-la-del-farol': {
    power: ['Farol arriba. Que nos sigan los nuestros.', 'Donde yo alumbro, no miran ellos.'],
    hurt: ['Me has derramado el aceite.', 'Queda mecha para toda la noche.'],
    win: ['Puerto a la vista. Buen trabajo.', 'Y ahora, a oscuras y en silencio.'],
    back: 'Dejé el farol encendido. Sabía que volverías.', proud: 'Seguiste la luz equivocada. Pasa mucho.', yields: 'Me has apagado. Nadie lo había hecho.',
  },
  'saira-flecha-del-ocaso': {
    power: ['Tensad. Soltad. Al galope.', 'Cuando se ponga el sol, ya estaremos lejos.'],
    hurt: ['Buena puntería. Peor idea.', 'Sigo corriendo. Eso es lo que cuenta.'],
    win: ['Una flecha bastaba. He usado dos.', 'Al ocaso todo queda en calma.'],
    back: 'He recogido mis flechas. Todas.', proud: 'Te vi caer desde la otra colina.', yields: 'Has tirado antes que yo. Bien hecho.',
  },
  'nebet-cartografa-de-las-dunas': {
    power: ['Un trazo recto, hasta el otro lado.', 'Seguid la línea. La acabo de dibujar.'],
    hurt: ['Se me ha corrido la tinta.', 'Anoto aquí: terreno peligroso.'],
    win: ['Fin del viaje. Enrollad el mapa.', 'Y aquí pongo una cruz.'],
    back: 'Mi mapa tenía un error. Eras tú.', proud: 'Te marqué con una equis pequeña.', yields: 'No estabas en el mapa. Ahora sí.',
  },
  'eldrik-herrero-de-la-escarcha': {
    power: ['¡Echad el ancla! ¡Que cruja el hielo!', 'Aquí no se mueve nadie hasta que yo lo diga.'],
    hurt: ['Bien. Así se prueba una soldadura.', 'Le falta frío a ese acero tuyo.'],
    win: ['Templado y listo. Siguiente.', 'Se ha partido por donde dije.'],
    back: 'He cambiado el remache que falló.', proud: 'Tu hacha sigue aquí, a medio arreglar.', yields: 'Buen hierro, el tuyo. Te lo digo yo.',
  },
  'viren-barquero-de-la-rueda': {
    power: ['Tú a esta orilla, tú a la otra.', 'Remad a la vez. Así.'],
    hurt: ['El río siempre cobra algo.', 'Mojado, pero a flote.'],
    win: ['Última parada.', 'Te espero en la barca. Sin prisa.'],
    back: 'El río da muchas vueltas. Aquí me trae.', proud: 'Ya conoces la barca. Siéntate donde siempre.', yields: 'Hoy remas tú. Yo miro el agua.',
  },
  'shen-luo-maestro-de-las-esclusas': {
    power: ['Abrid. El agua ya sabe el camino.', 'Un palmo a la izquierda. Todos.'],
    hurt: ['Se ha roto un dique. Hay más.', 'El nivel baja. Volverá a subir.'],
    win: ['El canal está limpio.', 'El agua se lleva lo que sobra.'],
    back: 'He subido dos dedos la compuerta.', proud: 'Aún achicas agua de la última vez.', yields: 'Me has desviado el río. Bonita obra.',
  },
  'melanto-alfarero-de-los-juramentos': {
    power: ['Arcilla, agua y una promesa.', 'Levántate, grandullón. Te hice para esto.'],
    hurt: ['Eso lo pego con un poco de barro.', 'Cuidado. Las vasijas rotas cortan.'],
    win: ['Al horno con ello. Así se queda.', 'Una promesa cumplida no hace ruido.'],
    back: 'Volví a amasarlo todo desde el principio.', proud: 'Guardo los trozos de tu palabra en un estante.', yields: 'Me has hecho añicos. Trabajaré mejor.',
  },
  'tecuan-guardian-del-eclipse': {
    power: ['Tapad el fuego. Que no nos vean.', 'El sol cierra un ojo. Moveos.'],
    hurt: ['La piedra guarda el calor del golpe.', 'Aún es de noche. Aguantad.'],
    win: ['Amanece. Ya podéis mirar.', 'La sombra ha pasado, y tú con ella.'],
    back: 'Se fue la sombra. Sigo de guardia.', proud: 'La última vez no viste venir la noche.', yields: 'Has traído el día antes de hora.',
  },
  'odran-pastor-de-grifos': {
    power: ['Fiu-fiiiu. Ven, bonita.', '¿Quién tiene hambre? Por allí.'],
    hurt: ['No la asustéis, que pica.', 'Eso le va a quitar el sueño a la cría.'],
    win: ['Buen vuelo. Cada cual a su percha.', 'Recogedme las plumas, que abrigan.'],
    back: 'Ella se acuerda de ti. No es buena señal.', proud: 'Todavía le gusta jugar con tu capa.', yields: 'Volamos a casa. Hoy mandas tú en el cielo.',
  },
  'morbel-sepulturero-del-pantano': {
    power: ['Un metro más. Ahí está bien.', 'Quietos, que acabo enseguida.'],
    hurt: ['Se me ha roto la pala. Tengo otra.', 'Barro sobre barro.'],
    win: ['Tapado. Ni se nota.', 'Descansa. Aquí hay silencio.'],
    back: 'Dejé un hueco abierto. Por si acaso.', proud: 'Tu sitio sigue con tu nombre puesto.', yields: 'Esta vez me toca a mí tumbarme.',
  },
  'brum-piloto-de-arrecifes': {
    power: ['¡Cambia la corriente! ¡Agarraos!', '¡Todos a la vez, que entra la ola!'],
    hurt: ['¡Achicad! ¡Con lo que tengáis!', 'He encallado en sitios peores.'],
    win: ['Barco a salvo. Algo caliente para todos.', 'Ese arrecife no perdona. Yo avisé.'],
    back: 'He vuelto a medir el fondo. Dos veces.', proud: 'Tu barco aún asoma cuando baja el agua.', yields: 'Me has hecho tocar roca. Buen rumbo.',
  },
  'yrsa-sopladora-de-vidrio': {
    power: ['Aire. Un poco más de aire.', 'Que brille antes de que enfríe.'],
    hurt: ['¡Cuidado, que está caliente!', 'Crac. Mala palabra en mi oficio.'],
    win: ['Transparente y entero. Perfecto.', 'Sopla tú ahora, si puedes.'],
    back: 'Lo rompiste. Lo he soplado más grueso.', proud: 'Barrí tus cristales durante una semana.', yields: 'Hecha añicos. Al menos brillan.',
  },
  'pizca-jefa-de-evacuacion': {
    power: ['¡Salida de emergencia! ¡Por ahí! ¡No, por ahí!', '¡Soltad eso y corred!'],
    hurt: ['¡Calma! ¡He dicho calma! ¡CALMA!', '¡Que alguien apunte esto en el parte!'],
    win: ['¡Simulacro superado! ¡Y con fuego de verdad!', '¡Cero heridos! De los nuestros.'],
    back: '¡He pintado flechas en el suelo! ¡Esta vez sale bien!', proud: '¿Encontraste la salida? Tardaste un rato.', yields: '¡Evacuación completa! Me incluyo.',
  },
  'ines-de-lujan-maestra-de-puentes': {
    power: ['Un tablón aquí. Otro allá. ¡Pasad!', 'Cruzad de tres en tres y sin correr.'],
    hurt: ['Falta una viga. Poned otra.', '¡Sujetad esa cuerda!'],
    win: ['El puente aguanta. Tu plaza, no.', 'Buen trabajo. Desmontad y a otro río.'],
    back: 'Me quemaste un puente. Traigo dos.', proud: 'Cruzamos por donde decías que no se podía.', yields: 'Corté mal la madera. Tuya es la orilla.',
  },
  'ailikki-zurcidora-de-auroras': {
    power: ['Una puntada aquí y otra en el cielo.', 'Sujeta este extremo. No lo sueltes.'],
    hurt: ['Se ha saltado un punto.', 'Esto se cose. Casi todo se cose.'],
    win: ['Corto el hilo. Ya está.', 'Mira arriba: ha quedado bonito.'],
    back: 'He remendado lo que rompiste. Con doble hilo.', proud: 'Tu bandera me sirvió para un parche.', yields: 'Me has descosido entera. Dame tiempo.',
  },
  'velo-mensajera-de-las-esporas': {
    power: ['Al viento. Todos al viento.', 'Ya no estáis lejos. Nadie está lejos.'],
    hurt: ['Un soplido fuerte, nada más.', 'Se pierde una luz. Voy a por otra.'],
    win: ['Voy a contarlo. Es lejos, pero voy.', 'Ha llegado el recado.'],
    back: 'Traigo noticias de abajo. Te esperan.', proud: 'Tu historia ya la cantan las setas pequeñas.', yields: 'Me posaré un rato. Ya vendrá el viento.',
  },
  'sigrun-escucha-de-las-vetas': {
    power: ['Por aquí suena hueco. Picad.', 'Un golpe seco, y al otro lado.'],
    hurt: ['Ha retumbado hasta abajo del todo.', 'La roca siempre avisa. Esta vez, no.'],
    win: ['Silencio otra vez. Qué gusto.', 'La veta acababa en ti.'],
    back: 'He oído tus pasos desde tres galerías más abajo.', proud: 'Haces el mismo ruido que la última vez.', yields: 'No te oí llegar. Eso no me pasa nunca.',
  },
  'ardea-trazadora-del-laberinto': {
    power: ['Esa pared nunca fue de verdad.', 'Recto. Sí, por el muro.'],
    hurt: ['Callejón sin salida. Cambio de ruta.', 'No es un golpe, es una curva.'],
    win: ['Y aquí estaba la salida.', 'Tres giros. Te sobraban dos.'],
    back: 'He movido las paredes. Suerte.', proud: 'La última vez diste cuatro vueltas al mismo patio.', yields: 'Has encontrado la salida. La cerraré mejor.',
  },
  'kirr-vigia-del-risco': {
    power: ['¡Cascarón roto! ¡Arriba, pequeños!', 'Contad conmigo: uno, dos… ¡y salto!'],
    hurt: ['Me he caído de sitios más altos.', '¡Alejaos del nido!'],
    win: ['Nadie ha tocado los huevos. Buen día.', 'Desde aquí arriba te veía venir.'],
    back: 'Llevo un buen rato viéndote llegar. Sube.', proud: 'Las crías juegan a que te ganan.', yields: 'Me llevo a los pequeños a dormir. Hoy ganas tú.',
  },
  'beltran-custodio-de-los-nombres': {
    power: ['Que lo oigan los que ya no están.', 'Nombre por nombre. En voz alta.'],
    hurt: ['Otro nombre que no pienso olvidar.', 'Traigo muchos escudos. Elige cuál rompes.'],
    win: ['Por ellos. Por cada uno.', 'Volvemos todos. Hoy, todos.'],
    back: 'Traigo los nombres de quienes cayeron aquel día.', proud: 'También aprendí los nombres de los tuyos.', yields: 'Añadiré este día a la lista. Con respeto.',
  },
  'nara-cerrajera-del-motin': {
    power: ['Un clic. Solo uno.', 'Celda siete, estás libre.'],
    hurt: ['He dormido en camas más duras.', 'Eso no abre nada. Prueba otra vez.'],
    win: ['Las llaves, a la mesa. Se acabó.', 'Toda cerradura tiene su noche.'],
    back: 'Cambiaste la cerradura. Qué detalle.', proud: 'Todavía tengo copia de tu llave.', yields: 'Me quedo dentro esta vez. Cierra bien.',
  },
}
