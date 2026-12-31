import { CARD_BY_ID, type CardDefinition } from '../game'

/**
 * La carta del día (idea G33): dos por pueblo y un truco escrito a mano para
 * cada una. Primero sale una de cada pueblo y luego la otra, así pasan 28 días
 * antes de repetir facción. Los trucos no citan costes ni cifras de Ataque o
 * Vida: esas cambian al equilibrar y el consejo tiene que seguir valiendo.
 */
export const DAILY_TRICKS: readonly (readonly [cardId: string, trick: string])[] = [
  ['genios-deseo-de-arena', 'El daño no depende de la distancia de tus criaturas. Guarda un Deseo para abrir el paso y recuerda que la reserva no vuelve al cambiar de turno.'],
  ['genios-tres-golpes-a-la-lampara', 'Recuperar tiene más valor después de gastar un Deseo. También roba una carta, pero usarlo con la reserva llena desperdicia la recuperación.'],
  ['licantropos-fiebre-de-luna', 'Transforma antes de moverte o atacar: cambiar de forma no devuelve las acciones que ya hayas gastado. La herida tampoco desaparece.'],
  ['licantropos-soberano-del-eclipse', 'Su llamada beneficia a las otras unidades al comenzar tu turno. Rodéalo de compañeros que puedan aprovechar el Ataque, pero protege sus flancos.'],
  ['temblor-rojo', 'La réplica busca sola a la enemiga con menos Vida. Apunta primero a la grande y deja que la segunda sacudida remate a la que ya estaba tocada: dos bajas con una carta.'],
  ['prision-glacial', 'No la gastes en la unidad más fuerte, sino en la que iba a llegar a tu Nexo. Un turno sin moverse vale tanto como un muro. Y si después cae un Cometa Arcano, pega más.'],
  ['aliento-primavera', 'Mueve, ataca y luego lánzala: la unidad recupera el paso. Sirve para llegar al Nexo cuando el rival ya había contado tus casillas, o para retirarte después de golpear.'],
  ['arcangel-del-veredicto', 'Aturde al entrar, así que guárdalo para el turno en que el rival haya apostado todo a una sola bestia. Con Vínculo vital, cada golpe suyo además te cura.'],
  ['esqueleto-guerrero', 'Déjate dos de Esencia sin gastar al acabar el turno y se levantará él solo. Colócalo delante: el rival tendrá que matarlo dos veces para pasar.'],
  ['quimera-caos', 'Suma para siempre el Ataque de la aliada adyacente más fuerte. No la juegues suelta: espera a tener al lado a tu mejor unidad y despliega pegada a ella.'],
  ['balanza-de-maat', 'Destruye de golpe si se cumple tu Juicio. Antes de lanzarla mira tu panel: a veces basta con pagar una Ofrenda para que la balanza se incline.'],
  ['ocaso-de-los-dioses', 'También alcanza a los tuyos. Es una carta para cuando vas perdiendo la mesa, o para cuando los tuyos aguantan el golpe y salen de él con más Ataque para siempre.'],
  ['danzante-de-la-destruccion', 'Barre a todo el que esté bajo de Vida, sea de quien sea. Ataca primero y despliega después: lo que quede herido desaparece, y lo tuyo que renace vuelve a tu mano.'],
  ['general-de-los-mil-estandartes', 'Reclama el Mandato al entrar, así que guarda para después las cartas que lo piden: el mismo turno ya cuentan con él, y el resto de tu tropa golpea más fuerte.'],
  ['heroe-de-los-doce-trabajos', 'Crece cada vez que daña al Nexo. Mejor dos golpes pequeños en turnos distintos que esperar al golpe perfecto: al tercer trabajo ya nadie lo para.'],
  ['serpiente-emplumada', 'Roba una carta por cada tres puntos de Cuenta del Sol. Fíjate en la cuenta antes de jugarla: esperar un turno a cruzar el siguiente múltiplo es una carta gratis.'],
  ['instinto-de-manada', 'Hace que una unidad que ya se había movido vuelva a hacerlo. Avanza con todas, mira por dónde se abre el hueco y manda por ahí a la más fuerte.'],
  ['turba-devoradora', 'Gana cuerpo por cada otra unidad con Horda que tengas ya en la mesa. Juégala la última del turno, nunca la primera.'],
  ['leviatan-de-las-simas', 'Empuja a todo el ejército rival dos casillas atrás. Es media partida ganada si lo lanzas cuando está a punto de tocar tu Nexo, y en Pleamar además hace daño.'],
  ['coloso-de-la-fundicion', 'Cuenta tus estructuras antes de bajarlo: cada una le da más Ataque y Vida, hasta cuatro. Un taller barato el turno anterior vale más de lo que parece.'],
  ['maquina-andante', 'Al caer estalla y alcanza a todas las de alrededor, también a las tuyas. Mándala sola al centro de la formación rival: les conviene dejarla viva y a ti que no.'],
  ['el-ultimo-cuadro', 'Con dos aliadas pegadas no puede ser destruido. Rodéalo antes de que lleguen los golpes; si el rival quiere abrir el cuadro, tendrá que empezar por los lados.'],
  ['antero-vipunen', 'No se mueve, y no le hace falta. Ponlo delante de tu Nexo: hace de muro y suma dos de Runo cada turno para que tus Cantos lleguen antes.'],
  ['la-ultima-carga', 'Quema todos tus Trofeos, así que solo se juega para ganar. Cuenta: uno más de Ataque para cada unidad por cada tres Trofeos, y todas con Perforar.'],
  ['corsarios-navegante-del-faro-roto', 'Deja Niebla en la casilla de la que sale. Muévelo antes que a los demás y tendrás un hueco en Niebla listo para la unidad que venga detrás.'],
  ['hongos-la-gran-conexion', 'Afecta a todos los que estén en la misma red que la unidad elegida. Antes de lanzarla une las dos mitades de tu ejército con una sola pieza en medio.'],
  ['enanos-coloso-de-las-puertas', 'Crea dos puertas a su lado al entrar. En una columna estrecha, entre él y las puertas cierras medio tablero, y tú decides cuándo se abren.'],
  ['centauros-el-gran-galope', 'Da Ataque y una casilla más de Movimiento a todos. Cuenta las casillas hasta el Nexo sumando una: a menudo la partida se acaba un turno antes de lo que parecía.'],
  ['minotauros-titan-de-los-pasajes', 'Carga solo si avanza dos casillas en línea recta. No lo despliegues pegado a su presa: déjale pasillo y el primer golpe será el bueno.'],
  ['hatzegopteryx-de-la-isla', 'Alcanza a cualquier unidad barata esté donde esté. Úsalo contra las que sostienen al resto —las que curan o dan Ataque—, no contra la que tienes delante.'],
  ['garran-domador-sin-latigo', 'Mejora para siempre a la aliada que tenga al lado al entrar. Despliega antes a quien quieras convertir en protagonista y ponlo a él a su lado.'],
  ['sir-edmar-el-perjuro', 'Pega más fuerte cuando tiene al lado a una enemiga con Guardia o con Escudo. Ese muro que te cortaba el paso es justo donde quiere estar.'],

  ['forja-carmesi', 'Mejora a la primera unidad de Furia de cada turno. Juega una por turno en vez de dos de golpe y si la primera entra atacando, mejor que mejor.'],
  ['biblioteca-sumergida', 'Abarata tus hechizos y te da una carta si acabas con cinco o menos. Lanza lo que tengas antes de terminar: la mano llena no roba.'],
  ['guardian-robledal', 'Rebaja en uno el primer daño de cada turno. Contra muchos golpes pequeños en turnos distintos es eterno; contra uno enorme, no. Elige bien ante quién lo plantas.'],
  ['heraldo-juicio', 'Golpea al entrar y aturde al atacar. Despliega al lado de una herida para rematarla y deja al siguiente objetivo sin responder en su turno.'],
  ['pesadilla-mortal', 'Quita dos cartas y araña a toda la mesa rival. Rinde más pronto, cuando el rival aún guarda cartas, que tarde, cuando ya las ha jugado.'],
  ['devorador-entropico', 'Cada estructura que cae, sea de quien sea, te da Vida. Contra pueblos que construyen, tenlo en la mesa antes de lanzar Aniquilación del Vacío.'],
  ['sacerdote-solar', 'Su Ofrenda te cuesta Vida del Nexo, pero le quita tres a la unidad rival que más pega. Contra un ejército de una sola estrella es un cambio excelente.'],
  ['skald-de-las-sagas', 'Roba si una de las tuyas ha atacado a otra con más Ataque. No hace falta ganar ese duelo: con un disparo desde lejos también cuenta la saga.'],
  ['mono-saltarin', 'La primera vez que cae vuelve a tu mano, y mejorado. Lánzalo sin miedo a morir: además enciende a tus Avatares, que piden que haya caído alguien este turno.'],
  ['zorra-de-nueve-colas', 'Quita una carta, o dos si tienes el Mandato. Espera a reclamarlo: la misma zorra, un turno después, vale el doble.'],
  ['pegaso-de-corinto', 'Con ocho de Hybris se convierte en constelación. Calcula para llegar justo el turno en que lo juegas y procura no quedarte mucho tiempo por encima.'],
  ['canto-de-guerra', 'Da Ataque y permite moverse otra vez. Úsalo sobre una unidad que ya haya avanzado: entra en alcance del Nexo cuando el rival la creía lejos.'],
  ['esfinge-del-umbral', 'Todo el que esté a su lado tiene que atacarla a ella. Colócala en el cruce por el que quieren pasar, no delante de tu Nexo: allí ya es tarde.'],
  ['horda-sin-fin', 'Crece cada vez que muere una Infectada. No remates deprisa: contagia primero a varias con golpes pequeños y recoge después la cosecha.'],
  ['sal-en-la-herida', 'Hace el doble a quien ya estaba herida. Cualquier rasguño previo la activa: un tiro, una explosión, la réplica de otra carta. Que nunca sea tu primer golpe.'],
  ['dar-cuerda', 'La unidad recupera el movimiento y pega más. Con un autómata grande, que se mueve de uno en uno, es la diferencia entre llegar y quedarse a la puerta.'],
  ['mecanico-de-urgencia', 'Arregla cada turno la estructura más dañada. Si mantienes una sola herida, se dedica a ella; con varias, reparte el trabajo y no salva ninguna.'],
  ['descarga-cerrada', 'Barre una fila o una columna entera. Espera a que avancen en línea: contra quien ataca por un pasillo es de las cartas más rentables que hay.'],
  ['kullervo', 'Pega como pocos, y cada vez que mata hiere a uno de los tuyos al azar. Mándalo solo o acompañado de quien pueda aguantarlo.'],
  ['pozo-de-despojos', 'Fabrica Despojos cada vez que alguien cae, en cualquier parte. Ponlo cerca del frente, no en casa: los restos aparecen a su lado y hay que ir a por ellos.'],
  ['corsarios-observatorio-de-las-rocas', 'Te deja mirar la siguiente carta y además roba si tienes a alguien en Niebla. Antes de acabar el turno, comprueba que uno de los tuyos se queda dentro.'],
  ['hongos-enlace-vivo', 'Mueve una unidad y, si queda conectada, la mejora para siempre. Desconecta a propósito a la que vayas a mover y vuelve a unirla.'],
  ['enanos-bastion-del-umbral', 'Cura a tu Nexo por cada puerta cerrada, hasta dos. Las puertas cerradas ya te defendían; con el Bastión detrás, cada turno que aguantas además te devuelve Vida.'],
  ['centauros-heraldo-de-las-tribus', 'Al entrar da una casilla más a todos los demás. Juégalo antes de mover a nadie, no después: parece obvio, y es el error más repetido.'],
  ['minotauros-desafio-de-honor', 'Hace más daño si alguien ha cargado este turno. Primero la carga, después el desafío: en ese orden cae casi cualquiera.'],
  ['proa-de-teruel', 'Responde por los Herbívoros que tenga al lado. Dos juntas se cubren la una a la otra, y el rival paga cada vez que toca a la manada.'],
  ['ilyan-el-que-cierra-portales', 'Da Escudo a quien jure proteger. Elige a la que vaya a pelear este mismo turno: el Escudo absorbe el contragolpe y la Gesta avanza.'],
  ['ferro-el-de-las-llaves-falsas', 'Silencia una estructura durante todo el turno del rival. Con bastante Infamia, si está muy dañada, la abre del todo. Dale antes un par de golpes.'],
]

const DAY = 86_400_000

/** La de hoy, por el calendario del jugador: cambia a su medianoche. */
export const cardOfTheDay = (now: Date): { readonly card: CardDefinition; readonly trick: string } => {
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY)
  const [id, trick] = DAILY_TRICKS[day % DAILY_TRICKS.length]!
  return { card: CARD_BY_ID[id]!, trick }
}
