import { getValidAttacks, getValidMoves, imagineAction } from './engine'
import { pieceDefinition } from './pieceRules'
import type { CardDefinition, MatchState, PlayerId } from './types'

/** Un Deseo es limitado: aumentar Ataque que nadie podrá usar no es una ventaja de mesa. */
export const genieCardIsUseful = (state: MatchState, me: PlayerId, card: CardDefinition): boolean => {
  if (!card.effects.some(effect => effect.kind === 'spend-wish')) return true
  if (!card.effects.some(effect => effect.kind === 'buff-all-allies-attack')) return true
  for (const piece of state.board) {
    if (piece.owner !== me || piece.attackedThisTurn || pieceDefinition(piece)?.type !== 'unit') continue
    const canHit = (from: MatchState) => {
      const valid = getValidAttacks(from, piece.instanceId)
      return valid.canAttackNexus || valid.pieceIds.length > 0
    }
    if (canHit(state)) return true
    for (const to of getValidMoves(state, piece.instanceId)) {
      const range = pieceDefinition(piece)?.range ?? 1
      if (!state.board.some(enemy => enemy.owner !== me
        && Math.abs(enemy.position.x - to.x) + Math.abs(enemy.position.y - to.y) <= range)
        && Math.abs(to.y - (me === 'player' ? -1 : 8)) > range) continue
      const moved = imagineAction(state, { type: 'move', playerId: me, pieceId: piece.instanceId, to })
      if (moved.ok && canHit(moved.state)) return true
    }
  }
  return false
}
