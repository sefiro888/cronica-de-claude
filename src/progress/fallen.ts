import { CARD_BY_ID, type MatchState, type PlayerId } from '../game'

export type FallenCount = Readonly<Record<PlayerId, number>>
export const NO_FALLEN: FallenCount = { player: 0, ai: 0 }

/**
 * Unidades que ha perdido cada bando. Se cuenta al salir del tablero y no al
 * final, porque lo que vuelve a la mano o al mazo no es una baja y en el
 * descarte se mezclaría con lo descartado desde la mano.
 */
export const countFallen = (current: FallenCount, before: MatchState, after: MatchState): FallenCount => {
  const alive = new Set(after.board.map((piece) => piece.instanceId))
  const gone = before.board.filter((piece) => !alive.has(piece.instanceId) && CARD_BY_ID[piece.cardId]?.type === 'unit')
  if (gone.length === 0) return current
  const kept = new Set((['player', 'ai'] as const).flatMap((id) => [...after.players[id].hand, ...after.players[id].deck].map((card) => card.instanceId)))
  const fallen = { ...current }
  for (const piece of gone) if (!kept.has(piece.instanceId)) fallen[piece.owner] += 1
  return fallen
}
