import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, type AnimationEvent, type GameAction, type MatchState, type PlayerId } from '../game'
import { attackKindFor, type AttackKind } from './attackStyle'
import { isElement } from './elements'

/** Con esta Vida o menos en el Nexo de quien gana, ha sido por los pelos. */
export const HAIR_HEALTH = 3

/**
 * Cómo se ha ganado. `golpe`: una unidad en combate; `conjuro`: una carta
 * lanzada; `llegada`: al entrar una unidad; `orden`: el poder del comandante;
 * `goteo`: algo que ya estaba en la mesa y actúa al pasar el turno.
 */
export type FinaleKind = 'golpe' | 'conjuro' | 'llegada' | 'orden' | 'goteo' | 'agotamiento' | 'centro' | 'ruina'

export interface Finale {
  readonly kind: FinaleKind
  readonly winner: PlayerId
  /** La carta que lo ha hecho, si ha sido una. */
  readonly cardId?: string
  /** Con cuánta Vida acaba el Nexo de quien gana. */
  readonly left: number
  /** Daño del último golpe. */
  readonly amount: number
}

/**
 * G35 · mira la jugada que ha terminado la partida y dice de qué manera se ha
 * ganado. No decide nada: el motor ya ha declarado ganador.
 */
export const finaleOf = (before: MatchState, after: MatchState, events: readonly AnimationEvent[], action?: GameAction): Finale | undefined => {
  const { winner } = after
  if (!winner || before.winner) return undefined
  const loser: PlayerId = winner === 'player' ? 'ai' : 'player'
  const latest = [...events].reverse()
  const ending = latest.find((event) => event.type === 'victory')?.effectId ?? ''
  const last = latest.find((event) => event.type === 'nexus-damage' && event.targetId === `${loser}-nexus` && (event.amount ?? 0) > 0)
  const close = { winner, left: after.players[winner].nexusHealth, amount: last?.amount ?? 0 }
  if (ending === 'center-victory') return { ...close, kind: 'centro' }
  if (ending === 'fatigue-victory') return { ...close, kind: 'agotamiento' }
  if (ending === 'olimpo-hybris-ruin') return { ...close, kind: 'ruina' }
  const seat = (id?: string) => id ? [...before.board, ...after.board].find((piece) => piece.instanceId === id) : undefined
  const played = (cardId?: string): Finale => {
    const type = cardId ? CARD_BY_ID[cardId]?.type : undefined
    return { ...close, kind: type === 'unit' || type === 'structure' ? 'llegada' : 'conjuro', cardId }
  }
  if (action?.playerId === winner) {
    if (action.type === 'attack-nexus' || action.type === 'attack-piece') return { ...close, kind: 'golpe', cardId: seat(action.attackerId)?.cardId }
    if (action.type === 'play-card') return played(before.players[winner].hand.find((card) => card.instanceId === action.cardInstanceId)?.cardId)
    if (action.type === 'commander-power') return { ...close, kind: 'orden' }
  } else if (!action && !events.some((event) => event.type === 'turn')) {
    // En una sala, el invitado recibe la mesa ya resuelta y no la jugada: se lee en lo que pasó.
    const root = latest.find((event) => event.type === 'attack' || event.cast || event.type === 'summon')
    if (root?.type === 'attack') return { ...close, kind: 'golpe', cardId: seat(root.actorId)?.cardId ?? root.cardId }
    if (root?.cast?.kind === 'power') return { ...close, kind: 'orden' }
    if (root) return played(root.cardId)
  }
  return { ...close, kind: 'goteo', cardId: seat(last?.actorId)?.cardId ?? last?.cardId }
}

/** Marca que deja el final en pantalla: la del arma de quien golpea, o la propia de cada desenlace. */
export type FinaleMark = 'slash' | 'claw' | 'crush' | 'spectral' | 'arrow' | 'shot' | 'bolt' | 'breath' | 'barbs' | 'orb' | 'seal' | 'ash' | 'rings' | 'cracks'

/** El final se dibuja a pantalla completa con menos formas que el tablero: cada arma usa la que más se le parece. */
const markOf = (kind: AttackKind): FinaleMark => {
  if (kind === 'lightning') return 'bolt'
  if (kind === 'fire') return 'breath'
  if (kind === 'spear') return 'arrow'
  if (kind === 'net' || kind === 'peck' || kind === 'sting') return 'barbs'
  if (kind === 'bite') return 'claw'
  if (kind === 'bomb' || kind === 'rock' || kind === 'gore') return 'crush'
  return isElement(kind as never) ? 'orb' : kind as FinaleMark
}

export const finaleMark = ({ kind, cardId }: Finale): FinaleMark => {
  const card = cardId ? CARD_BY_ID[cardId] : undefined
  if (kind === 'golpe') return markOf(attackKindFor(card, (card?.range ?? 1) <= 1))
  if (kind === 'llegada') return 'crush'
  if (kind === 'agotamiento') return 'ash'
  if (kind === 'centro') return 'rings'
  if (kind === 'ruina') return 'cracks'
  return 'seal'
}

export interface FinaleText { readonly over: string; readonly title: string; readonly line: string }

const lives = (amount: number): string => `${amount} de Vida`

/** Lo que se lee mientras cae el Nexo. */
export const finaleText = (finale: Finale, match: MatchState, me: PlayerId): FinaleText => {
  const won = finale.winner === me
  const commander = COMMANDER_BY_ID[match.players[finale.winner].commanderId]
  const beaten = COMMANDER_BY_ID[match.players[won ? me === 'player' ? 'ai' : 'player' : me].commanderId]
  const name = (finale.cardId && CARD_BY_ID[finale.cardId]?.name) || commander?.name || 'El Nexo'
  const nexus = won ? 'el Nexo rival' : 'tu Nexo'
  const hit = finale.amount > 0 ? `${finale.amount} de daño y ${nexus} no aguanta más.` : `${won ? 'El Nexo rival' : 'Tu Nexo'} no aguanta más.`
  const text = ((): FinaleText => {
    switch (finale.kind) {
      case 'golpe': return { over: 'El último golpe', title: name, line: hit }
      case 'llegada': return { over: 'Entra y termina', title: name, line: hit }
      case 'conjuro': return { over: 'La última palabra', title: name, line: hit }
      case 'orden': return { over: 'Por orden directa', title: name, line: hit }
      case 'goteo': return { over: 'Gota a gota', title: name, line: `Nadie tuvo que atacar: ${hit.charAt(0).toLocaleLowerCase('es')}${hit.slice(1)}` }
      case 'agotamiento': return { over: 'Sin una carta que robar', title: 'Se apaga solo', line: `${won ? 'El Nexo rival' : 'Tu Nexo'} se queda sin nada que contar.` }
      case 'centro': return { over: 'Dueño del campo', title: won ? 'El centro es tuyo' : 'El centro es suyo', line: 'Los dos Nexos siguen en pie, pero solo uno manda.' }
      case 'ruina': return { over: 'Castigo de los dioses', title: 'Lo hunde su Hybris', line: `${beaten?.name ?? 'El vencido'} quiso demasiado.` }
    }
  })()
  if (finale.left > HAIR_HEALTH) return text
  return { ...text, over: 'Por los pelos', line: `${text.line} ${won ? 'A ti te quedaban' : 'Al rival le quedaban'} ${lives(finale.left)}.` }
}

/** La misma historia en una frase, para la pantalla del resultado. */
export const finaleLine = (finale: Finale, me: PlayerId): string => {
  const won = finale.winner === me
  const name = finale.cardId ? CARD_BY_ID[finale.cardId]?.name : undefined
  const nexus = won ? 'el Nexo rival' : 'tu Nexo'
  const story = ((): string => {
    if (finale.kind === 'centro') return won ? 'El centro del campo es tuyo y con él, la partida.' : 'El rival domina el centro del campo y se lleva la partida.'
    if (finale.kind === 'agotamiento') return won ? 'Sin cartas que robar, el Nexo rival se apaga.' : 'Sin cartas que robar, tu Nexo se apaga. La fatiga no perdona.'
    if (finale.kind === 'ruina') return won ? 'La Hybris del rival ha hundido su propio Nexo.' : 'Tu propia Hybris ha hundido tu Nexo. Bájala antes de acabar el turno.'
    if (!name) return won ? 'El Nexo rival se quiebra bajo tu voluntad.' : 'Tu Nexo se desvanece. La siguiente crónica aún puede cambiar.'
    if (finale.kind === 'golpe') return `${name} derriba ${nexus} con el último golpe.`
    if (finale.kind === 'llegada') return `${name} entra en el campo y ${nexus} cae en ese mismo instante.`
    if (finale.kind === 'conjuro') return `${name}: la carta que apaga ${nexus}.`
    return `${name} remata ${nexus} sin necesidad de atacar.`
  })()
  return finale.left > HAIR_HEALTH ? story : `${story} ${won ? `Has ganado con ${lives(finale.left)}.` : `Al rival le quedaban ${lives(finale.left)}.`}`
}
