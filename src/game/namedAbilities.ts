/**
 * Habilidades con nombre propio.
 *
 * La misma regla aparecía en quince o veinte cartas de pueblos distintos, cada
 * una con su frase entera y a veces escrita de dos maneras («Al entrar…» y «Al
 * entrar en juego…»). Sin nombre no se puede decir «esa tiene Coraza», ni
 * buscarla en la Galería, ni consultarla en el glosario.
 *
 * El nombre se pone delante y la regla se queda escrita detrás, como en
 * «Guardia: …»: nadie tiene que aprenderse la lista para entender una carta.
 * Solo cambia el texto; lo que hace cada carta sigue en sus efectos.
 *
 * Para cambiar un nombre basta con tocarlo aquí: las cartas y el glosario lo
 * leen de esta tabla. Que no sea una palabra que otra carta use en su texto,
 * porque el glosario la subrayaría también allí (lo vigila la prueba).
 */
export interface NamedAbility {
  readonly id: string
  readonly name: string
  /** Lo que tienen en común todas las que la llevan; la carta dice cuándo y cuánto. */
  readonly definition: string
  /**
   * Las frases que la dicen, enteras. Una variante con condición («si controlas
   * una estructura…») no entra: no es la misma habilidad. `say` la reescribe
   * cuando había más de una manera de decir lo mismo.
   */
  readonly forms: readonly { readonly when: RegExp; readonly say?: string }[]
}

const ability = (id: string, name: string, definition: string, ...forms: readonly (RegExp | readonly [RegExp, string])[]): NamedAbility => ({
  id, name, definition,
  forms: forms.map((form) => form instanceof RegExp ? { when: form } : { when: form[0], say: form[1] }),
})

export const NAMED_ABILITIES: readonly NamedAbility[] = [
  ability('augurio', 'Augurio', 'Cuando llega a la mesa mira lo alto de tu mazo: lo que no te guste lo mandas al fondo.',
    [/^Al entrar(?: en juego)?, escruta (\d)\.$/, 'al entrar en juego, escruta $1.']),
  ability('clarividencia', 'Clarividencia', 'En cada uno de tus turnos mira lo alto de tu mazo: lo que no te guste lo mandas al fondo.',
    /^Al (?:comienzo|final) de tu turno, escruta \d\.$/),
  ability('coraza', 'Coraza', 'El primer golpe que recibe cada turno hace menos daño. Los siguientes entran enteros.',
    [/^La primera vez que recib[ea] daño cada turno, (?:reduce ese daño|lo reduce) en (\d)\.$/, 'la primera vez que recibe daño cada turno, lo reduce en $1.']),
  ability('puas', 'Púas', 'Quien la ataca cuerpo a cuerpo se pincha antes de golpear. Solo una vez por turno.',
    /^La primera vez por turno que la atacan cuerpo a cuerpo, inflige \d de daño al atacante antes del golpe\.$/),
  ability('finta', 'Finta', 'La primera vez que la atacan cada turno se aparta a una casilla vecina y el golpe falla. Si está rodeada, no puede.',
    /^La primera vez por turno que la atacan, esquiva el golpe desplazándose a una casilla libre adyacente, si puede\.$/),
  ability('cicatrices', 'Cicatrices', 'La primera vez que la hieren cada turno, si sigue en pie, se hace más fuerte para siempre.',
    /^La primera vez cada turno que recibe daño y sobrevive, gana \+\d\/\+\d permanentes?\.$/),
  ability('inamovible', 'Inamovible', 'Ningún empujón la mueve de su casilla.',
    /^No puede ser empujad[ao]\.$/),
  ability('cepo', 'Cepo', 'La primera unidad enemiga que termina su movimiento a su lado recibe daño y queda Aturdida.',
    /^La primera unidad enemiga que termina su movimiento adyacente a esta en cada turno recibe \d de daño y queda Aturdida\.$/),
  ability('bravura', 'Bravura', 'Pega más fuerte cuando ataca que cuando se defiende.',
    [/^Cuando ataca, gana \+(\d) (?:de )?Ataque durante ese combate\.$/, 'cuando ataca, gana +$1 Ataque durante ese combate.']),
  ability('sana', 'Saña', 'Hace más daño a las unidades que ya están heridas.',
    /^Inflige \d de daño adicional a las unidades ya dañadas\.$/),
  ability('asedio', 'Asedio', 'Hace más daño a las estructuras.',
    /^Inflige \d de daño adicional a las estructuras\.$/,
    [/^Cuando ataca a una estructura, inflige (\d) de daño adicional\.$/, 'inflige $1 de daño adicional a las estructuras.']),
  ability('empellon', 'Empellón', 'Cuando ataca, empuja hacia atrás. Si detrás hay algo, no se mueve.',
    /^Cuando ataca, empuja 1 casilla hacia atrás a (?:la unidad objetivo|las unidades enemigas adyacentes al objetivo)\.$/),
  ability('lastre', 'Lastre', 'Cuando ataca, todas las unidades enemigas se mueven menos en su próximo turno.',
    /^Cuando ataca, todas las unidades enemigas pierden \d de Movimiento en su próximo turno\.$/),
  ability('arenga', 'Arenga', 'Cuando ataca, las unidades que tiene al lado pegan más fuerte ese turno. Conviene que ataque la primera.',
    [/^Cuando ataca, (?:tus otras unidades|las demás unidades aliadas) adyacentes ganan \+(\d) (?:de )?Ataque hasta el final del turno\.$/,
      'cuando ataca, tus otras unidades adyacentes ganan +$1 Ataque hasta el final del turno.']),
  ability('punteria', 'Puntería', 'Más daño cuando se ataca desde lejos. Pegado al enemigo no cuenta.',
    /^Cuando una unidad tuya ataca a distancia a una pieza, inflige \d de daño adicional\.$/,
    /^Gana \+\d Ataque cuando ataca desde casillas no adyacentes\.$/,
    /^Sus ataques a distancia infligen \d de daño adicional\.$/),
  ability('hostigar', 'Hostigar', 'En cada uno de tus turnos hace daño a una unidad enemiga sin que tengas que atacar.',
    /^Al (?:comienzo|final) de tu turno, inflige \d de daño a la unidad enemiga (?:con menos Vida|más cercana)\.$/),
  ability('rapina', 'Rapiña', 'Cuando destruye a una unidad enemiga robas una carta. Solo una vez por turno.',
    /^La primera vez cada turno que destruye una unidad enemiga, roba \d cartas?\.$/),
  ability('legado', 'Legado', 'Si la destruyen, robas. La carta dice cuántas.',
    [/^Cuando (?:esta unidad )?es destruida, roba (\d) (cartas?)\.$/, 'cuando es destruida, roba $1 $2.']),
  ability('alforja', 'Alforja', 'Cuando llega a la mesa, robas. La carta dice cuántas.',
    [/^Al entrar(?: en juego)?, roba (\d) (cartas?)\.$/, 'al entrar en juego, roba $1 $2.']),
  ability('planos', 'Planos', 'Cuando llega a la mesa, te trae una estructura de tu mazo. Si no te queda ninguna, nada.',
    [/^Al entrar(?: en juego)?, roba 1 carta de estructura si tienes alguna en el mazo\.$/, 'al entrar en juego, roba 1 carta de estructura si tienes alguna en el mazo.']),
  ability('trueque', 'Trueque', 'Robas una carta y a cambio descartas otra de tu mano.',
    [/^Al entrar(?: en juego)?, roba 1 carta y descarta 1 carta\.$/, 'al entrar en juego, roba 1 carta y descarta 1 carta.'],
    /^Al (?:comienzo|final) de tu turno, roba 1 carta y descarta 1 carta\.$/),
  ability('amparo', 'Amparo', 'Da escudo a una unidad tuya. El escudo para el daño antes que la Vida.',
    [/^Al entrar(?: en juego)?, (una|otra) unidad aliada( adyacente)? gana escudo (\d)\.$/, 'al entrar en juego, $1 unidad aliada$2 gana escudo $3.'],
    [/^Al final de tu turno, la unidad aliada sin escudo y con menos Vida gana (?:un escudo de|escudo) (\d)\.$/, 'al final de tu turno, la unidad aliada sin escudo y con menos Vida gana escudo $1.']),
  ability('balsamo', 'Bálsamo', 'Cura a una unidad tuya que esté herida.',
    [/^Al entrar(?: en juego)?, cura (\d) a otra unidad aliada\.$/, 'al entrar en juego, cura $1 a otra unidad aliada.'],
    /^Al (?:comienzo|final) de tu turno, cura \d a la unidad aliada más herida\.$/,
    [/^Al comienzo de tu turno, la unidad aliada más herida recupera (\d) de Vida\.$/, 'al comienzo de tu turno, cura $1 a la unidad aliada más herida.']),
  ability('sustento', 'Sustento', 'Cura a tu Nexo en cada uno de tus turnos.',
    /^Al (?:comienzo|final) de tu turno, cura \d a tu Nexo\.$/),
  ability('reparar', 'Reparar', 'Devuelve Resistencia a la estructura tuya que peor esté.',
    [/^Al entrar(?: en juego)?, la estructura aliada más dañada recupera (\d) de Resistencia\.$/, 'al entrar en juego, la estructura aliada más dañada recupera $1 de Resistencia.'],
    /^Al (?:comienzo|final) de tu turno, la estructura aliada más dañada recupera \d de Resistencia\.$/),
  ability('crianza', 'Crianza', 'Las unidades que saques mientras esté en la mesa entran con más Vida.',
    /^Tus unidades entran en juego con \+\d de Vida\.$/),
  ability('guarnicion', 'Guarnición', 'Si tienes una estructura en la mesa cuando llega, entra más fuerte para siempre.',
    [/^Al entrar(?: en juego)?, si controlas una estructura, gana (\+\d\/\+\d) permanentes?\.$/, 'al entrar en juego, si controlas una estructura, gana $1 permanentes.']),
  ability('brio', 'Brío', 'Da una casilla más de Movimiento ese turno, a una unidad tuya o a todas. La carta dice a cuáles.',
    [/^Al entrar(?: en juego)?, (otra unidad aliada gana|tus otras unidades ganan) \+(\d) Movimiento hasta el final del turno\.$/, 'al entrar en juego, $1 +$2 Movimiento hasta el final del turno.'],
    /^Al comienzo de tu turno, tus unidades ganan \+\d Movimiento hasta el final del turno\.$/),
  ability('maniobra', 'Maniobra', 'En cada uno de tus turnos recoloca a una unidad tuya sin gastar su movimiento.',
    /^Al comienzo de tu turno, puedes mover una unidad aliada \d casillas?\.$/),
]

/** Un texto de carta, frase a frase: el corte es el mismo que hace quien lo lee. */
const sentencesOf = (rules: string): readonly string[] => rules.split(/(?<=[.!?])\s+/)

const named = (sentence: string): string => {
  for (const { name, forms } of NAMED_ABILITIES) {
    const form = forms.find(({ when }) => when.test(sentence))
    if (form) return `${name}: ${form.say ? sentence.replace(form.when, form.say) : sentence.charAt(0).toLocaleLowerCase('es') + sentence.slice(1)}`
  }
  return sentence
}

/** Pone nombre a las habilidades repetidas de un texto. Lo ya nombrado y lo que no coincide entero se queda igual. */
export const nameAbilities = (rules: string): string => sentencesOf(rules).map(named).join(' ')

/** Habilidades con nombre que lleva un texto ya nombrado, en el orden en que salen. */
export const abilitiesIn = (rules: string): readonly NamedAbility[] =>
  sentencesOf(rules).flatMap((sentence) => NAMED_ABILITIES.filter(({ name }) => sentence.startsWith(`${name}: `)))
