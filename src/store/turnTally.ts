import type { AnimationEvent, MatchState, PlayerId, Position } from '../game'

export interface TurnDamage {
  readonly turn: number
  readonly by: PlayerId
  readonly amount: number
}

const ownerOfTarget = (event: AnimationEvent, before: MatchState, after: MatchState): PlayerId | undefined => {
  if (event.type === 'nexus-damage') {
    return event.targetId === 'player-nexus' ? 'player' : event.targetId === 'ai-nexus' ? 'ai' : undefined
  }
  if (event.type !== 'damage') return undefined
  const find = (state: MatchState) => state.board.find((piece) => piece.instanceId === event.targetId)
  return (find(before) ?? find(after))?.owner
}

/**
 * Daño hecho por quien tiene el turno, sumado de los eventos del motor. Antes
 * se leía de los textos de la crónica, que redondean, juntan golpes y cambian
 * de redacción. El exceso sobre la Vida que le quedaba a la pieza no cuenta.
 */
export const tallyTurnDamage = (
  current: TurnDamage | undefined,
  before: MatchState,
  after: MatchState,
  events: readonly AnimationEvent[],
): TurnDamage => {
  const by = before.activePlayer
  const base = current && current.turn === before.turn && current.by === by ? current.amount : 0
  const dealt = events.reduce((sum, event) => {
    const owner = ownerOfTarget(event, before, after)
    if (!owner || owner === by || !event.amount) return sum
    return sum + (event.pieceHealth ? Math.min(event.amount, event.pieceHealth.before) : event.amount)
  }, 0)
  return { turn: before.turn, by, amount: base + dealt }
}

/** Casilla donde acabó pasando algo en la última jugada; sirve para llevar allí la cámara. */
export const actionSpot = (events: readonly AnimationEvent[]): Position | undefined => {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const spot = events[index]!.to ?? events[index]!.from
    if (spot) return spot
  }
  return undefined
}
