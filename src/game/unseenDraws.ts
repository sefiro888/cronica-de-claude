import { REFILL_EFFECT } from './engine'
import type { MatchState, PlayerId } from './types'

/** Carta que se sabe que se tiene pero aún no se ha visto: no existe en el catálogo, así que nadie puede planear con ella. */
export const UNSEEN_CARD = 'carta-sin-ver'

/**
 * Cómo ve la IA el resultado de vaciar su mano mientras planea. Al simular la
 * jugada, el motor ya reparte las cinco cartas de verdad, y mirarlas sería
 * hacer trampa; pero cortar ahí el plan le haría no ver un remate que venía
 * después de su última carta. Se quedan como cinco cartas boca abajo: cuentan
 * como mano, no se pueden jugar y el turno se sigue pensando.
 */
export const withUnseenRefill = (before: MatchState, after: MatchState, me: PlayerId): MatchState => {
  const refilled = new Set(after.animations.flatMap((event) =>
    event.type === 'draw' && event.effectId === REFILL_EFFECT && event.actorId === me && event.targetId ? [event.targetId] : []))
  if (!refilled.size) return after
  const own = after.players[me]
  const onlyRefill = own.deck.length + refilled.size === before.players[me].deck.length
  return { ...after, players: { ...after.players, [me]: {
    ...own,
    hand: own.hand.map((card) => refilled.has(card.instanceId) ? { ...card, cardId: UNSEEN_CARD } : card),
    // Mismo mazo que antes: los planificadores lo leen como «no se ha robado nada que haya que ver».
    ...(onlyRefill ? { deck: before.players[me].deck } : {}),
  } } }
}
