import type { MatchState, PlayerId } from '../game'

/**
 * Mejora 113 · narrador en texto. Habla poco: al empezar y en los giros que
 * de verdad cambian la partida, una sola vez cada uno. No cuenta reglas ni da
 * consejos (de eso ya se ocupan otros avisos): solo pone voz a lo que pasa.
 */
export type NarrationMoment = 'apertura' | 'mitad-rival' | 'mitad-propia' | 'final-rival' | 'final-propia' | 'larga' | 'igualada'

const LINES: Readonly<Record<Exclude<NarrationMoment, 'apertura'>, readonly string[]>> = {
  'mitad-rival': ['Al otro lado, el Nexo pierde el compás. Medio reino contiene el aliento.', 'Se abre la primera grieta de verdad, y no es en tu lado.', 'La luz de enfrente ya no llega hasta el borde del campo.'],
  'mitad-propia': ['Tu Nexo late más despacio. Pero late.', 'Hay una grieta en la luz de tu lado. Todavía cabe la mano que la tape.', 'Medio Nexo en sombra. La otra mitad sigue mirando al frente.'],
  'final-rival': ['Queda un hilo de luz. Solo falta quien se atreva a cortarlo.', 'El Nexo rival ya no brilla: parpadea.', 'Desde aquí se oye crujir el cristal.'],
  'final-propia': ['Un hilo de luz. Con menos se han escrito leyendas.', 'Tu Nexo aguanta por pura costumbre.', 'Si esto fuera el final, alguien ya habría bajado las banderas.'],
  larga: ['Nadie recuerda ya cuándo empezó esta batalla. Todos querrán contar cómo acaba.', 'Las sombras han cambiado de lado y el campo sigue sin dueño.', 'Los cronistas piden más tinta.'],
  igualada: ['Dos luces iguales y un solo campo. Una sobra.', 'Ni un paso de ventaja. La próxima carta pesa más que las anteriores.', 'La balanza no se mueve. Alguien tendrá que empujarla.'],
}

/** Vida desde la que se cuenta la mitad y el último aliento. */
const HALF = 0.5
const EDGE = 0.22
const LONG_TURN = 16

export const narrationFor = (state: MatchState, me: PlayerId, fullHealth: Readonly<Record<PlayerId, number>>, told: ReadonlySet<string>): Exclude<NarrationMoment, 'apertura'> | undefined => {
  if (state.winner) return undefined
  const rival: PlayerId = me === 'player' ? 'ai' : 'player'
  const share = (id: PlayerId) => state.players[id].nexusHealth / Math.max(1, fullHealth[id])
  const mine = share(me)
  const theirs = share(rival)
  // De lo más grave a lo más leve: si un golpe salta dos escalones, se cuenta el último.
  if (theirs <= EDGE) return told.has('final-rival') ? undefined : 'final-rival'
  if (mine <= EDGE) return told.has('final-propia') ? undefined : 'final-propia'
  if (theirs <= HALF && !told.has('mitad-rival')) return 'mitad-rival'
  if (mine <= HALF && !told.has('mitad-propia')) return 'mitad-propia'
  if (state.turn >= 10 && Math.abs(mine - theirs) < 0.04 && !told.has('igualada')) return 'igualada'
  if (state.turn >= LONG_TURN && !told.has('larga')) return 'larga'
  return undefined
}

export const narrationLine = (moment: Exclude<NarrationMoment, 'apertura'>, seed: number): string => {
  const options = LINES[moment]
  return options[(seed >>> 3) % options.length]!
}

/** La primera frase de la historia del lugar: suficiente para situarse sin leer un párrafo. */
export const openingLine = (lore: string): string => lore.match(/^.*?[.!?…](?=\s|$)/)?.[0] ?? lore
