import type { FactionId } from './types'

/**
 * Diálogos de rivalidad (checklist 52, elegido por el propietario el 11 dic.).
 * Cuando se enfrentan dos facciones con cuentas pendientes, la crónica abre
 * la partida con el nombre de la rivalidad y una frase de cada lado. Textos
 * originales, escritos a partir de los temas de cada facción.
 *
 * Una pareja aparece una sola vez y da igual el orden en que se crucen.
 */
export interface Rivalry {
  readonly a: FactionId
  readonly b: FactionId
  readonly title: string
  /** Lo que dice cada lado al empezar. */
  readonly lines: Readonly<Record<'a' | 'b', string>>
}

export const RIVALRIES: readonly Rivalry[] = [
  { a: 'fury', b: 'fimbul', title: 'Fuego contra invierno',
    lines: { a: 'Tu nieve se fundirá antes del tercer golpe.', b: 'Todo fuego se apaga. El invierno solo espera.' } },
  { a: 'fury', b: 'marea', title: 'La lava y el mar',
    lines: { a: 'Hervirá tu mar entero.', b: 'Cada ola que rompe enfría una montaña.' } },
  { a: 'arcane', b: 'void', title: 'El saber y el hueco',
    lines: { a: 'Lo que no se puede medir no merece existir.', b: 'Tus libros terminan donde empiezo yo.' } },
  { a: 'nature', b: 'plaga', title: 'La raíz y la podredumbre',
    lines: { a: 'El bosque cura lo que tú muerdes.', b: 'Toda raíz acaba alimentando algo.' } },
  { a: 'nature', b: 'forja', title: 'El bosque y el engranaje',
    lines: { a: 'Cada árbol que talas vuelve a crecer.', b: 'Cada árbol que talo se convierte en una rueda.' } },
  { a: 'order', b: 'shadow', title: 'El muro y la sombra',
    lines: { a: 'Ningún veneno atraviesa un escudo bien alzado.', b: 'Todo muro proyecta una sombra. Ahí espero yo.' } },
  { a: 'order', b: 'goblins', title: 'Disciplina contra chispa',
    lines: { a: 'En formación. Nadie toca nada que haga chispas.', b: '¿Y si toco solo un poquito?' } },
  { a: 'samsara', b: 'shadow', title: 'Los que vuelven',
    lines: { a: 'Yo regreso más grande. Tú solo regresas.', b: 'El cementerio es mío; tus muertos también.' } },
  { a: 'samsara', b: 'colosos', title: 'La rueda y la extinción',
    lines: { a: 'Nada se extingue: todo da otra vuelta.', b: 'Hasta la rueda se rompe cuando cae lo bastante grande.' } },
  { a: 'jade', b: 'olimpo', title: 'Dos cielos para un trono',
    lines: { a: 'El Mandato no se hereda: se gana cada turno.', b: 'Mis dioses no piden permiso a ningún cielo.' } },
  { a: 'sol', b: 'duna', title: 'Las ofrendas',
    lines: { a: 'El sol necesita sangre para salir mañana.', b: 'La arena juzga lo que das, no lo que prometes.' } },
  { a: 'olimpo', b: 'minotauros', title: 'El héroe y el laberinto',
    lines: { a: 'Ningún laberinto retuvo a un héroe mucho tiempo.', b: 'Muchos héroes entraron. Cuenta cuántos salieron.' } },
  { a: 'tercios', b: 'centauros', title: 'Picas contra galope',
    lines: { a: '¡Cerrad el cuadro! Que se estrellen contra las picas.', b: 'Un cuadro no sabe girar. La llanura entera es nuestra.' } },
  { a: 'tercios', b: 'orcos', title: 'El cuadro y la horda',
    lines: { a: 'Una horda es solo gente corriendo sin orden.', b: 'Tu formación será mi próximo trofeo.' } },
  { a: 'corsarios', b: 'marea', title: 'Los dueños del mar',
    lines: { a: 'La niebla esconde lo que la marea no se lleva.', b: 'Ningún barco navega sin mi permiso.' } },
  { a: 'enanos', b: 'goblins', title: 'Las puertas y las bombas',
    lines: { a: 'Esta puerta ha resistido mil años.', b: 'Mil años. Y ninguno de ellos con mis petardos.' } },
  { a: 'enanos', b: 'forja', title: 'Dos gremios del metal',
    lines: { a: 'La piedra se talla; el hierro se respeta.', b: 'Vuestro martillo es bonito. Mi máquina pega más.' } },
  { a: 'hongos', b: 'plaga', title: 'Esporas y contagio',
    lines: { a: 'Nuestra red cuida a los suyos.', b: 'Tu red y mi contagio viajan igual de rápido.' } },
  { a: 'kalevala', b: 'fimbul', title: 'Los cantos del norte',
    lines: { a: 'Un buen canto derrite el hielo más viejo.', b: 'En mi invierno no se oye ninguna canción.' } },
  { a: 'bestiario', b: 'colosos', title: 'El tamaño importa',
    lines: { a: 'Ninguna bestia se dejó domar. Tampoco las tuyas.', b: 'Las tuyas son grandes. Las mías vinieron antes.' } },
  { a: 'void', b: 'jade', title: 'El orden del cielo y el hueco',
    lines: { a: 'Tu cielo tiene un agujero. Lo hice yo.', b: 'El Mandato también gobierna lo que no se ve.' } },
  { a: 'duna', b: 'marea', title: 'Arena y agua',
    lines: { a: 'Todo mar termina siendo desierto.', b: 'Y todo desierto fue fondo del mar.' } },
  { a: 'alba', b: 'grillete', title: 'La banda y el grillete',
    lines: { a: 'Ninguno de los nuestros se vende ni abandona al que jura proteger.', b: 'Veremos cuánto dura ese juramento cuando el hambre llame a tu puerta.' } },
]

/** La rivalidad entre dos facciones, en cualquier orden, con las frases del lado de cada una. */
export const rivalryFor = (
  first: FactionId,
  second: FactionId,
): { readonly title: string; readonly first: string; readonly second: string } | undefined => {
  const found = RIVALRIES.find((rivalry) => (rivalry.a === first && rivalry.b === second) || (rivalry.a === second && rivalry.b === first))
  if (!found) return undefined
  return found.a === first
    ? { title: found.title, first: found.lines.a, second: found.lines.b }
    : { title: found.title, first: found.lines.b, second: found.lines.a }
}

/**
 * Líneas de apertura de la crónica si los dos comandantes son de facciones
 * rivales: el nombre de la rivalidad y una frase de cada lado.
 */
export const rivalryOpening = (
  player: { readonly faction: FactionId; readonly name: string },
  ai: { readonly faction: FactionId; readonly name: string },
): readonly { readonly by?: 'player' | 'ai'; readonly text: string }[] => {
  const rivalry = rivalryFor(player.faction, ai.faction)
  if (!rivalry) return []
  return [
    { text: `⚔ Rivalidad · ${rivalry.title}` },
    { by: 'player', text: `${player.name}: «${rivalry.first}»` },
    { by: 'ai', text: `${ai.name}: «${rivalry.second}»` },
  ]
}
