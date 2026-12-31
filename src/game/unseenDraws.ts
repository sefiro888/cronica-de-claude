import { REFILL_EFFECT } from './engine'
import type { MatchState, PlayerId } from './types'

/** Carta que se sabe que se tiene pero aún no se ha visto: no existe en el catálogo, así que nadie puede planear con ella. */
export const UNSEEN_CARD = 'carta-sin-ver'

/**
 * La simulación del cierre de turno puede reponer la mano. La IA no debe
 * conocer esas cartas antes de decidir; también protege replays antiguos.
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
