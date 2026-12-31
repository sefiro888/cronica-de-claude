import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';
import { currentAttack } from './attack'
import { imagineAction, decisionOptions, sacrificeCandidates } from './engine'
import type { BoardDecision, BoardPiece, CardInstance, GameAction, MatchState, PlayerId } from './types'

/**
 * Lo que la IA decide mirando sus cartas y no la mesa: qué deja arriba al
 * escrutar y qué suelta al descartar. Usa solo lo que el efecto le enseña.
 */
const totalCost = (instance: CardInstance): number => {
  const cost = CARD_BY_ID[instance.cardId]?.cost
  return cost ? cost.generic + Object.values(cost.colored).reduce<number>((sum, amount) => sum + (amount ?? 0), 0) : 0
}
const isSource = (instance: CardInstance): boolean => CARD_BY_ID[instance.cardId]?.type === 'mana'

/** Fuentes a partir de las cuales otra más ya no hace falta: con siete se paga casi cualquier carta. */
const ENOUGH_SOURCES = 7

/** Cuánto le sirve esa carta ahora mismo; por debajo de cero, estorba. */
const cardWorth = (state: MatchState, me: PlayerId, instance: CardInstance): number => {
  const { hand, resources } = state.players[me]
  const inPlay = resources.filter((resource) => !resource.temporary).length
  const others = hand.filter((card) => card.instanceId !== instance.instanceId)
  const held = others.filter(isSource).length
  if (isSource(instance)) {
    const spare = inPlay + held - ENOUGH_SOURCES
    return spare >= 0 ? -2 - spare : held === 0 ? 8 : 4 - held * 2
  }
  // Una carta cara no sobra: solo espera. Cuanto más lejos queda, menos corre.
  const wait = Math.max(0, totalCost(instance) - inPlay - 1)
  const repeated = others.filter((card) => card.cardId === instance.cardId).length
  return 5 + Math.min(4, totalCost(instance)) * 0.5 - wait * 2 - repeated
}

/**
 * Desempate al elegir a una aliada cuando el favor no cambia ni su Ataque ni su
 * Vida: a quién aliviar, a quién escudar, a quién cargar de pólvora.
 */
export const allyFavour = (state: MatchState, decision: BoardDecision, piece: BoardPiece): number => {
  const attack = (CARD_BY_ID[piece.cardId]?.attack ?? 0) + piece.attackModifier
  const beside = state.board.filter(({ position: { x, y } }) => Math.abs(x - piece.position.x) + Math.abs(y - piece.position.y) === 1)
  const foes = beside.filter(({ owner }) => owner !== piece.owner).length
  if (decision.reason === 'ally-cleanse') return attack + (piece.statuses.some(({ kind }) => kind === 'frozen' || kind === 'stunned') ? 20 : 0)
  if (decision.reason === 'ally-shield') return attack + foes * 2 - (piece.statuses.some(({ kind }) => kind === 'shielded') ? 20 : 0)
  if (decision.reason === 'ally-petardazo') return foes * 4 - (beside.length - foes) * 3 - piece.currentHealth
  return 0
}

/**
 * A quién entrega la IA para pagar un Sacrificio, de la que menos duele a la
 * que más: antes las que dan algo al caer y las que este turno ya han hecho lo
 * suyo; lo último, un cuerpo entero que todavía puede golpear.
 */
export const sacrificeOrder = (state: MatchState, me: PlayerId): readonly BoardPiece[] => {
  const price = (piece: BoardPiece): number => currentAttack(state, piece) + piece.currentHealth
    - (CARD_BY_ID[piece.cardId]?.effects.some((effect) => effect.kind === 'passive' && effect.id.startsWith('on-sacrifice')) ? 4 : 0)
    - (piece.attackedThisTurn ? 1 : 0)
  return [...sacrificeCandidates(state, me)].sort((a, b) => price(a) - price(b) || a.instanceId.localeCompare(b.instanceId))
}

const choiceFor = (decision: BoardDecision) => ({ type: 'resolve-choice' as const, playerId: decision.owner, decisionId: decision.id })

/** Respuesta a un escrutinio o a un descarte; nada si la decisión es de otra clase. */
export const chooseHandAction = (state: MatchState, me: PlayerId, decision: BoardDecision): GameAction | undefined => {
  if (decision.kind !== 'scry' && decision.kind !== 'discard') return undefined
  const { deck, hand } = state.players[me]
  const options = decisionOptions(state, decision)
  if (decision.kind === 'scry') {
    const seen = deck.slice(0, options.length)
    const worth = new Map(seen.map((card) => [card.instanceId, cardWorth(state, me, card)]))
    const kept = seen.filter((card) => worth.get(card.instanceId)! >= 0).sort((a, b) => worth.get(b.instanceId)! - worth.get(a.instanceId)!)
    return { ...choiceFor(decision), order: kept.map(({ instanceId }) => instanceId),
      bottom: seen.filter((card) => !kept.includes(card)).map(({ instanceId }) => instanceId) }
  }
  const worst = [...hand].sort((a, b) => cardWorth(state, me, a) - cardWorth(state, me, b) || a.instanceId.localeCompare(b.instanceId))[0]
  return worst ? { ...choiceFor(decision), pieceId: worst.instanceId } : { ...choiceFor(decision), skip: true }
}

/**
 * Al ensayar una jugada, escrutar y descartar no cambian la mesa. Se contestan
 * a ciegas —sin mirar lo que saldría— para que la búsqueda pueda seguir.
 */
export const settleHandChoices = (state: MatchState): MatchState => {
  let next = state
  for (let guard = 0; guard < 12; guard += 1) {
    const decision = next.pendingDecisions?.[0]
    if (!decision || (decision.kind !== 'scry' && decision.kind !== 'discard')) return next
    const first = decision.kind === 'discard' ? decisionOptions(next, decision)[0] : undefined
    const result = imagineAction(next, { ...choiceFor(decision), ...(first ?? { skip: true }) })
    if (!result.ok) return next
    next = result.state
  }
  return next
}
