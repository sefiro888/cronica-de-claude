import { lycanFromRegistry } from './geniosLicantropos';
import { fieldCommander } from './commanderTrial'
import { objectiveDistance } from './aiObjective'
import { distanceToEnemyNexusRow } from './board'
import { BATTLE_CARD_BY_ID as CARD_BY_ID } from './battleCards';

const aiCardOf = (entry: { readonly cardId: string; readonly lycanBeast?: boolean }) => lycanFromRegistry(entry, CARD_BY_ID);
import { imagineAction, getValidAttacks, getValidMoves, previewAttackNexus, previewAttackPiece } from './engine'
import { settleHandChoices } from './aiChoices'
import { formationAttackBonus } from './tercios'
import { textActive } from './pieceText'
import type { GameAction, MatchState, PlayerId } from './types'

export interface TacticalBudget {
  readonly maxSimulations: number
  readonly maxMs?: number
}

export const BATTLE_TACTICAL_BUDGET: TacticalBudget = { maxSimulations: 54, maxMs: 28 }

const opponent = (seat: PlayerId): PlayerId => seat === 'player' ? 'ai' : 'player'

/**
 * Daño que el rival puede hacer al Nexo propio en su respuesta, tras cerrar
 * el turno: golpes directos más el mejor avance de una sola pieza. Lo usan
 * el planificador (`danger`) y la defensa de finales de la IA base
 * (mejora 29). `undefined` si no se pudo simular.
 */
export const replyNexusDamage = (
  from: MatchState, me: PlayerId,
  simulate: (state: MatchState, action: GameAction) => MatchState | undefined = (state, action) => {
    const result = imagineAction(state, action)
    return result.ok ? { ...settleHandChoices(result.state), animations: [] } : undefined
  },
): { readonly total: number; readonly winner?: PlayerId; readonly nexusHealth: number } | undefined => {
  const next = simulate(from, { type: 'end-turn', playerId: me })
  if (!next) return undefined
  if (next.winner) return { total: 0, winner: next.winner, nexusHealth: next.players[me].nexusHealth }
  let direct = 0
  let approach = 0
  const enemy = opponent(me)
  const commander = fieldCommander(next, me)
  for (const piece of next.board) {
    if (piece.owner !== enemy || aiCardOf(piece)?.type !== 'unit') continue
    if (commander && next.commanderTrial) {
      if (getValidAttacks(next, piece.instanceId).pieceIds.includes(commander.instanceId)) {
        direct += previewAttackPiece(next, piece.instanceId, commander.instanceId)?.damageToDefender ?? 0
        continue
      }
      const moves = [...getValidMoves(next, piece.instanceId)].sort((a, b) =>
        Math.abs(a.x - commander.position.x) + Math.abs(a.y - commander.position.y)
        - Math.abs(b.x - commander.position.x) - Math.abs(b.y - commander.position.y))
      for (const to of moves.slice(0, 5)) {
        const moved = simulate(next, { type: 'move', playerId: enemy, pieceId: piece.instanceId, to })
        if (moved && getValidAttacks(moved, piece.instanceId).pieceIds.includes(commander.instanceId))
          approach = Math.max(approach, previewAttackPiece(moved, piece.instanceId, commander.instanceId)?.damageToDefender ?? 0)
      }
      continue
    }
    if (getValidAttacks(next, piece.instanceId).canAttackNexus) {
      direct += previewAttackNexus(next, piece.instanceId)?.damage ?? 0
      continue
    }
    if (distanceToEnemyNexusRow(enemy, piece.position.y) > (aiCardOf(piece)?.movement ?? 0) + (aiCardOf(piece)?.range ?? 1)) continue
    const moves = getValidMoves(next, piece.instanceId)
    for (const to of moves.slice(0, 5)) {
      const moved = simulate(next, { type: 'move', playerId: enemy, pieceId: piece.instanceId, to })
      if (moved && getValidAttacks(moved, piece.instanceId).canAttackNexus) {
        approach = Math.max(approach, previewAttackNexus(moved, piece.instanceId)?.damage ?? 0)
      }
    }
  }
  return { total: direct + approach, nexusHealth: next.players[me].nexusHealth }
}

/** Valora material y posición sin leer cartas ni semillas del rival. */
export const tacticalValue = (state: MatchState, me: PlayerId): number => {
  if (state.winner) return state.winner === me ? 100_000 : -100_000
  const rival = opponent(me)
  const own = state.players[me]
  const enemy = state.players[rival]
  let value = own.nexusHealth * 1.55 - enemy.nexusHealth * 1.35
    + (own.hand.length - enemy.hand.length) * 1.9
    + (own.resources.length - enemy.resources.length) * 2.2
  for (const piece of state.board) {
    const card = aiCardOf(piece)
    if (!card) continue
    const distance = objectiveDistance(state, piece.owner, piece.position)
    const blast = piece.grantedPetardazo || card.effects.some((effect) => effect.kind === 'passive' && effect.id === 'petardazo')
    const silenced = !textActive(piece)
    const blastValue = blast && !silenced ? state.board.filter((target) => target.owner !== piece.owner
      && Math.abs(target.position.x - piece.position.x) + Math.abs(target.position.y - piece.position.y) === 1).length * 1.6 : 0
    const shield = piece.statuses.find((status) => status.kind === 'shielded')?.amount ?? 0
    const material = 3 + (card.attack ?? 0) * 1.6 + piece.attackModifier + (piece.commander ? 0 : piece.currentHealth) * 1.15
      + formationAttackBonus(state, piece) * 1.25 + blastValue + shield * .6
      + (!silenced && card.keywords.includes('guard') ? 1.5 : 0)
    const position = card.type === 'unit' ? (7 - distance) * .28 : 0
    const control = piece.statuses.some((status) => status.kind === 'frozen' || status.kind === 'stunned') ? 1.5 : 0
    value += (piece.owner === me ? 1 : -1) * (material + position - control)
  }
  return value
}
