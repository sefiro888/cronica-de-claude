import { distanceToEnemyNexusRow } from './board'
import { fieldCommander } from './commanderTrial'
import type { BoardPiece, MatchState, PlayerId, Position } from './types'

/** El Nexo vacío es inmune: marchar hasta su fila separaba al ejército de su verdadero objetivo. */
export const enemyCommander = (state: MatchState, me: PlayerId): BoardPiece | undefined =>
  state.commanderTrial ? fieldCommander(state, me === 'player' ? 'ai' : 'player') : undefined

export const objectiveDistance = (state: MatchState, me: PlayerId, position: Position): number => {
  const commander = enemyCommander(state, me)
  return commander ? Math.abs(position.x - commander.position.x) + Math.abs(position.y - commander.position.y)
    : distanceToEnemyNexusRow(me, position.y)
}
