import type { FactionId } from '../../game'

/**
 * El bestiario espera láminas de cuerpo entero hechas a propósito (encargo en
 * docs/ENCARGO-IMAGENES-2026-12-24.md): los recortes de las cartas no daban la
 * talla. Hasta entonces no se anuncia en el Atlas; se ve en /atlas?bestiario=1.
 */
export const BESTIARY_READY: boolean = false

/** Quien sirve de medida: una persona con armadura. */
export const PERSON = { id: 'coselete', height: 1.78, ratio: 0.488 } as const

export interface BestiaryEntry {
  readonly cardId: string
  readonly faction: FactionId
  /** Metros que ocupa la lámina de abajo arriba. */
  readonly height: number
  /** Ancho partido por alto de la lámina recortada. */
  readonly ratio: number
  /** Metros que lo separan del suelo, si vuela o nada. */
  readonly lift?: number
  /** Parte de la lámina que queda bajo la línea del suelo. */
  readonly sunk?: number
  /** Cómo se dice su medida. */
  readonly measure: string
  /** Para hacerse una idea. */
  readonly like: string
  readonly note: string
}

/**
 * Bestiario a escala (idea G30): de menor a mayor. Las medidas son del mundo
 * del juego, no reglas: ninguna carta las usa.
 */
export const BESTIARY: readonly BestiaryEntry[] = [
  { cardId: 'colibri-del-sur', faction: 'sol', height: 0.11, ratio: 0.626, lift: 0.05, measure: '11 centímetros', like: 'Cabe en una mano cerrada, si se deja.',
    note: 'En los pueblos del Sol dicen que cada colibrí es un guerrero que ha vuelto. Nadie lo ha comprobado: no se están quietos ni para que les pregunten el nombre.' },
  { cardId: 'lanzabombas', faction: 'goblins', height: 1.15, ratio: 0.959, measure: '1,15 metros', like: 'Te llega al cinturón, y ahí es donde tiene la mano.',
    note: 'Medido antes de encender la mecha. Después hubo que medirlo en varias veces.' },
  { cardId: 'leon-de-piel-de-hierro', faction: 'bestiario', height: 2.3, ratio: 1.298, measure: '2,30 metros de alto', like: 'Como una puerta con dientes.',
    note: 'Ni flecha ni espada le hacen mella. El naturalista que lo dibujó anotó al margen que tampoco los lápices tirados desde un árbol.' },
  { cardId: 'centauros-veterano-del-alba', faction: 'centauros', height: 2.75, ratio: 0.607, measure: '2,75 metros', like: 'Para hablarle a la cara hay que subirse a una mesa.',
    note: 'Los centauros no paran de crecer hasta los veinte años. Los viejos dicen que lo que crece después es la paciencia.' },
  { cardId: 'qilin-de-buen-augurio', faction: 'jade', height: 3.1, ratio: 0.81, measure: '3,10 metros', like: 'Como un elefante, pero no dobla la hierba que pisa.',
    note: 'Solo aparece cuando gobierna alguien justo. En la corte llevan ochenta años diciendo que está al llegar.' },
  { cardId: 'oso-otso', faction: 'kalevala', height: 3.6, ratio: 0.483, measure: '3,60 metros de pie', like: 'Si se levanta, toca el techo de tu casa.',
    note: 'En Kalevala no se dice su nombre en voz alta: se le llama «el de la pata de miel» y se le pide permiso para entrar en el bosque.' },
  { cardId: 'quimera-de-licia', faction: 'olimpo', height: 3.9, ratio: 0.908, measure: '3,90 metros', like: 'Tres cabezas, un solo estómago y ninguna votación.',
    note: 'La cabra es la que piensa, el león el que manda y la serpiente la que ve venir a los héroes por la espalda.' },
  { cardId: 'pegaso-de-corinto', faction: 'olimpo', height: 4.4, ratio: 0.913, lift: 0.5, measure: '4,40 metros con las alas abiertas', like: 'Necesita un corral sin techo.',
    note: 'Posado mide como un caballo grande. El problema es que casi nunca está posado.' },
  { cardId: 'tiranosaurio-rex-el-ultimo-rey', faction: 'colosos', height: 4.8, ratio: 0.95, measure: '4,80 metros hasta el lomo', like: 'Tu cabeza le llega a la rodilla.',
    note: 'El último de los suyos en el valle del Ámbar. Los demás animales no lo saben y siguen apartándose por si hay más.' },
  { cardId: 'ariete-volcanico', faction: 'fury', height: 5.4, ratio: 0.825, measure: '5,40 metros', like: 'Como una casa de dos pisos que camina.',
    note: 'Lo construyeron para abrir puertas. Nadie pensó en decirle que algunas ya estaban abiertas.' },
  { cardId: 'lobo-de-fenrir', faction: 'fimbul', height: 6.6, ratio: 0.47, measure: '6,60 metros hasta la cruz', like: 'Podrías pasar de pie por debajo. No lo hagas.',
    note: 'La cadena que arrastra pesa más que un barco. La rompió jugando.' },
  { cardId: 'toro-de-las-columnas', faction: 'minotauros', height: 7.8, ratio: 0.906, measure: '7,80 metros hasta los cuernos', like: 'Alto como la puerta de una ciudad.',
    note: 'Los minotauros miden los templos con él: si cabe entre dos columnas, el templo es pequeño.' },
  { cardId: 'titan-de-cuerda', faction: 'forja', height: 9.5, ratio: 0.552, measure: '9,50 metros con la llave', like: 'Hacen falta seis personas para darle cuerda.',
    note: 'Una vuelta de llave son doce pasos. Los ingenieros cuentan las vueltas dos veces desde lo del puente.' },
  { cardId: 'escorpion-de-basalto', faction: 'duna', height: 12, ratio: 0.765, measure: '12 metros con la cola en alto', like: 'El aguijón es del tamaño de un carro.',
    note: 'Duerme bajo la arena siglos enteros. Por eso en la Duna se pregunta antes de clavar una tienda.' },
  { cardId: 'ancestro-del-bosque', faction: 'nature', height: 16, ratio: 0.653, measure: '16 metros con la copa', like: 'Un roble viejo que se ha levantado.',
    note: 'Le hicieron un corte para contarle los anillos y se rio: le hacía cosquillas. Iban por el novecientos.' },
  { cardId: 'monolito-viviente', faction: 'sol', height: 21, ratio: 0.706, measure: '21 metros', like: 'Siete pisos de piedra labrada.',
    note: 'Cada bloque lleva el nombre de quien lo subió. Cuando camina despacio es porque los está leyendo.' },
  { cardId: 'dragon-escarcha', faction: 'arcane', height: 28, ratio: 1.202, lift: 5, measure: '34 metros de ala a ala', like: 'Su sombra enfría una plaza entera.',
    note: 'No echa fuego ni le hace falta: donde respira, el agua se queda quieta a media caída.' },
  { cardId: 'gigante-magma', faction: 'fury', height: 36, ratio: 0.679, measure: '36 metros', like: 'Como el campanario de una catedral.',
    note: 'Cada paso suyo deja un charco que tarda un invierno en enfriarse. Los pueblos de la Caldera los usan de cocina.' },
  { cardId: 'behemot', faction: 'bestiario', height: 48, ratio: 0.821, measure: '48 metros hasta el lomo', like: 'Tiene su propio bosque en la espalda.',
    note: 'Come una colina al día, empezando por arriba. El dibujante necesitó tres jornadas a caballo para ver la otra mitad.' },
  { cardId: 'leviatan-abismal', faction: 'void', height: 76, ratio: 0.971, lift: 4, measure: '110 metros de largo', like: 'Más largo que cuatro barcos en fila.',
    note: 'Nada en el Vacío, donde no hay agua. Se ve que nunca se lo han dicho.' },
  { cardId: 'aspidoquelone', faction: 'bestiario', height: 170, ratio: 1.317, sunk: 0.22, measure: '220 metros de orilla a orilla', like: 'Parece una isla, y a veces la habitan.',
    note: 'Quien hizo la casa de arriba lleva cuarenta años viviendo allí. Todavía no sabe por qué cambian las estrellas.' },
]

/** Hueco entre dos láminas vecinas, en metros: ha de caber la persona de medida. */
const gapBefore = (entry: BestiaryEntry) => PERSON.height * PERSON.ratio * 1.5 + entry.height * entry.ratio * 0.16

/** Borde izquierdo de cada criatura sobre la línea del suelo, en metros. */
export const BESTIARY_LEFT: readonly number[] = BESTIARY.reduce<number[]>((lefts, entry, index) => {
  const before = BESTIARY[index - 1]
  return [...lefts, before ? lefts[index - 1]! + before.height * before.ratio + gapBefore(entry) : 0]
}, [])

/** Paso de la regla: 1, 2 o 5 por una potencia de diez, para que salgan entre cuatro y diez marcas. */
export const rulerStep = (visibleMetres: number): number => {
  const power = 10 ** Math.floor(Math.log10(visibleMetres / 4))
  const factor = [5, 2, 1].find((candidate) => visibleMetres / (candidate * power) >= 4) ?? 1
  return factor * power
}

export const metresLabel = (metres: number): string => metres === 0 ? 'suelo'
  : metres < 0.995 ? `${Math.round(metres * 100)} cm` : `${metres.toLocaleString('es-ES', { maximumFractionDigits: 1 })} m`
