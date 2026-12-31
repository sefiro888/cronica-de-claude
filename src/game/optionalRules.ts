import { BOARD_SIZE } from './board'
import { nextRandom } from './random'
import type { FactionId, MatchState, PlayerId, Position, TerrainTile } from './types'

/**
 * Reglas opcionales de la escaramuza. Vienen todas apagadas y una partida sin
 * `rules` se juega exactamente como siempre: cada gancho del motor pregunta
 * primero por su regla.
 *
 * La lista viaja dentro de la partida y no se consulta en los ajustes: cambiar
 * una opción a mitad de batalla no puede alterar la que ya está en la mesa.
 */
export const OPTIONAL_RULES = [
  { id: 'initiative', name: 'Iniciativa por velocidad', group: 'Combate', text: 'Cuerpo a cuerpo golpea antes quien tenga más Movimiento. Si derriba a la otra, no recibe respuesta. Con el mismo Movimiento, los golpes son a la vez.' },
  { id: 'guard-zones', name: 'Zonas de control', group: 'Combate', text: 'Una unidad que empieza junto a una Guardia enemiga solo puede moverse 1 casilla. Las voladoras se libran.' },
  { id: 'flanking', name: 'Flanqueo', group: 'Combate', text: 'Atacar cuerpo a cuerpo a una unidad que tiene a otra de las tuyas justo al otro lado hace 1 de daño más.' },
  { id: 'reaction', name: 'Cartas de reacción', group: 'Combate', text: 'En tu turno puedes dejar preparado un hechizo con objetivo, pagándolo. Se lanza solo contra la primera unidad enemiga que ataque y pueda recibirlo.' },
  { id: 'high-ground', name: 'Terreno elevado', group: 'Campo', text: 'Cuatro casillas quedan en alto, repartidas por igual. Desde ellas se hace 1 de daño más a las unidades que estén abajo.' },
  { id: 'terrain-works', name: 'Obras de campo', group: 'Campo', text: 'Una vez por turno, y tres por partida, pagas 2 de Esencia para levantar una Cobertura o unas Ruinas donde podrías desplegar.' },
  { id: 'ambient', name: 'Clima de la batalla', group: 'Campo', text: 'Cada partida trae una condición distinta que afecta a los dos bandos por igual: vendaval, noche cerrada, manantial, sangre caliente o piedra antigua.' },
  { id: 'center', name: 'Dominio del centro', group: 'Victoria', text: 'Si al empezar tu turno tienes más unidades que el rival en las cuatro casillas centrales, ganas 1 punto. Con 5 ganas la partida.' },
  { id: 'fatigue', name: 'Fatiga', group: 'Victoria', text: 'Al vaciarse tu mazo ya no se baraja el descarte: cada robo quita Vida a tu Nexo, primero 1, luego 2, luego 3…' },
  { id: 'saved-essence', name: 'Esencia guardada', group: 'Recursos', text: 'Si acabas el turno con Esencia sin gastar, empiezas el siguiente con 1 de más. No se acumula.' },
  { id: 'source-gifts', name: 'Fuentes con don', group: 'Recursos', text: 'Desde tu quinta fuente, jugar una tiene un pequeño efecto propio de su facción: curar el Nexo, dar filo, proteger o desgastar.' },
  { id: 'ascension', name: 'Ascenso del comandante', group: 'Comandante', text: 'Desde tu cuarto turno eliges una mejora para el resto de la partida: recuperar el poder, sanar el Nexo o reforzar a tus tropas.' },
  { id: 'home-ground', name: 'Campo propio', group: 'Comandante', text: 'Quien lucha en el escenario de su facción empieza con 3 de Vida más en el Nexo.' },
] as const

export type OptionalRuleId = (typeof OPTIONAL_RULES)[number]['id']

export const OPTIONAL_RULE_IDS: readonly OptionalRuleId[] = OPTIONAL_RULES.map(({ id }) => id)
export const isOptionalRule = (value: unknown): value is OptionalRuleId => OPTIONAL_RULE_IDS.includes(value as OptionalRuleId)

export const hasRule = (state: Pick<MatchState, 'rules'>, rule: OptionalRuleId): boolean => state.rules?.includes(rule) ?? false

const same = (a: Position, b: Position): boolean => a.x === b.x && a.y === b.y
const steps = (a: Position, b: Position): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

// ── Clima ────────────────────────────────────────────────────────────────

export const AMBIENTS = [
  { id: 'gale', name: 'Vendaval', text: 'Todas las unidades tienen 1 más de Movimiento.' },
  { id: 'night', name: 'Noche cerrada', text: 'Los ataques desde dos o más casillas hacen 1 de daño menos (mínimo 1).' },
  { id: 'spring', name: 'Manantial', text: 'Quien empieza su turno con el Nexo por debajo de la mitad recupera 1 de Vida.' },
  { id: 'hot-blood', name: 'Sangre caliente', text: 'Las unidades heridas hacen 1 de daño más al atacar.' },
  { id: 'old-stone', name: 'Piedra antigua', text: 'Las estructuras reciben 1 de daño menos de cada ataque (mínimo 1).' },
] as const

export type AmbientId = (typeof AMBIENTS)[number]['id']

export const ambientFor = (seed: number): AmbientId => AMBIENTS[Math.floor(nextRandom((seed ^ 0x5f3759df) >>> 0).value * AMBIENTS.length)]!.id

// ── Centro y alturas ─────────────────────────────────────────────────────

export const CENTER_GOAL = 5
const MID = BOARD_SIZE / 2
export const CENTER_CELLS: readonly Position[] = [
  { x: MID - 1, y: MID - 1 }, { x: MID, y: MID - 1 }, { x: MID - 1, y: MID }, { x: MID, y: MID },
]
export const isCenter = (cell: Position): boolean => CENTER_CELLS.some((other) => same(other, cell))

/**
 * Dos parejas de alturas, cada una con su gemela al otro lado del tablero:
 * nadie empieza con mejor terreno. Quedan a dos filas de cada Nexo para que
 * haya que ir a por ellas, y nunca bajo un obstáculo.
 */
export const highGroundFor = (seed: number, terrain: readonly TerrainTile[], blocked: (cell: Position) => boolean): readonly Position[] => {
  const cells: Position[] = []
  let random = nextRandom((seed ^ 0x2545f491) >>> 0)
  for (let attempt = 0; attempt < 60 && cells.length < 4; attempt += 1) {
    const x = Math.floor(random.value * BOARD_SIZE)
    random = nextRandom(random.state)
    const y = 2 + Math.floor(random.value * (MID - 2))
    random = nextRandom(random.state)
    const pair = [{ x, y }, { x: BOARD_SIZE - 1 - x, y: BOARD_SIZE - 1 - y }]
    if (pair.some((cell) => blocked(cell) || isCenter(cell) || terrain.some((tile) => same(tile.position, cell)) || cells.some((other) => steps(other, cell) < 2))) continue
    cells.push(...pair)
  }
  return cells
}

export const isHighGround = (state: Pick<MatchState, 'highGround'>, cell: Position): boolean =>
  state.highGround?.some((other) => same(other, cell)) ?? false

// ── Obras, fuentes y ascenso ─────────────────────────────────────────────

export const WORKS_COST = 2
export const WORKS_PER_MATCH = 3

export type SourceGift = 'heal' | 'edge' | 'ward' | 'wither'
export const SOURCE_GIFTS: Readonly<Record<SourceGift, string>> = {
  heal: 'Tu Nexo recupera 1 de Vida.',
  edge: 'Tu unidad más adelantada gana +1 de Ataque este turno.',
  ward: 'Tu unidad más herida gana Escudo 1.',
  wither: 'El Nexo rival pierde 1 de Vida.',
}

const GIFT_BY_FACTION: Readonly<Record<FactionId, SourceGift>> = {
  fury: 'edge', arcane: 'ward', nature: 'heal', order: 'ward', shadow: 'wither', void: 'wither', duna: 'heal', fimbul: 'edge',
  samsara: 'heal', jade: 'heal', olimpo: 'edge', sol: 'edge', bestiario: 'edge', plaga: 'wither', marea: 'ward', forja: 'ward',
  goblins: 'wither', tercios: 'ward', kalevala: 'heal', orcos: 'edge', corsarios: 'wither', hongos: 'heal', enanos: 'ward',
  centauros: 'edge', minotauros: 'edge', colosos: 'heal', alba: 'ward', grillete: 'wither',

  genios: 'ward',
  licantropos: 'wither',
}
export const giftOf = (faction: FactionId): SourceGift => GIFT_BY_FACTION[faction]
/** Fuentes que ya hay que tener en juego para que la siguiente traiga su don. */
export const GIFT_AFTER = 4

export const ASCENSIONS = [
  { id: 'command', name: 'Voz de mando', text: 'Recuperas el poder del comandante: puedes volver a usarlo.' },
  { id: 'bulwark', name: 'Baluarte', text: 'Tu Nexo recupera 6 de Vida.' },
  { id: 'banner', name: 'Estandarte', text: 'Las unidades que despliegues desde ahora entran con 1 de Vida más.' },
] as const
export type AscensionId = (typeof ASCENSIONS)[number]['id']
/** Los turnos son compartidos: el cuarto de quien empieza es el 7 y el del otro, el 8. */
export const ASCENSION_TURN = 7

export const canAscend = (state: MatchState, playerId: PlayerId): boolean =>
  hasRule(state, 'ascension') && state.turn >= ASCENSION_TURN && !state.players[playerId].ascension
  && state.activePlayer === playerId && state.phase === 'main'

export const HOME_GROUND_BONUS = 3

/**
 * Lo que `viewer` sabe de verdad de la mesa: la reacción preparada del rival
 * se ve que existe, pero no cuál es. La usan la IA y los avisos al jugador
 * para no planear con información que nadie les ha enseñado.
 */
export const hidePreparedReaction = (state: MatchState, viewer: PlayerId): MatchState => {
  const rival: PlayerId = viewer === 'player' ? 'ai' : 'player'
  return state.players[rival].preparedReaction
    ? { ...state, players: { ...state.players, [rival]: { ...state.players[rival], preparedReaction: undefined } } }
    : state
}
