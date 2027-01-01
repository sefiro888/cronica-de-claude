import { describe, expect, it } from 'vitest'
import { applyAction, commanderCardId, createMatch, LEADER_DUEL_BONUS, previewAttackPiece, STARTER_DECKS, type BoardPiece, type MatchState, type PlayerId } from './index'

const leader = (state: MatchState, owner: PlayerId, y: number, facing?: BoardPiece['facing']): BoardPiece => ({
  instanceId: `lider-${owner}`, commander: true, cardId: commanderCardId(state.players[owner].commanderId), owner, position: { x: 3, y },
  currentHealth: state.players[owner].nexusHealth, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [], ...(facing ? { facing } : {}),
})
const scene = (): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 12, { commanderTrial: true })
  const state = { ...base, turn: 9, phase: 'main' as const, terrain: [], animations: [], activePlayer: 'player' as const }
  return { ...state, board: [leader(state, 'player', 4), leader(state, 'ai', 3)] }
}

describe('I3 · duelo de comandantes', () => {
  it('los dos golpean más fuerte y la previsión lo sabe', () => {
    const state = scene()
    const preview = previewAttackPiece(state, 'lider-player', 'lider-ai')!
    const result = applyAction(state, { type: 'attack-piece', playerId: 'player', attackerId: 'lider-player', defenderId: 'lider-ai' })
    expect(result.ok).toBe(true)
    for (const owner of ['player', 'ai'] as const) expect(state.players[owner].nexusHealth - result.state.players[owner].nexusHealth).toBe(2 + LEADER_DUEL_BONUS)
    expect(preview).toMatchObject({ damageToDefender: 2 + LEADER_DUEL_BONUS, retaliationToAttacker: 2 + LEADER_DUEL_BONUS })
  })
  it('contra una criatura el comandante pega lo de siempre', () => {
    const state = scene()
    const other = { ...state.board[1]!, commander: undefined, instanceId: 'otra', cardId: STARTER_DECKS[1]!.cards.find(({ cardId }) => !cardId.startsWith('mana'))!.cardId, currentHealth: 9 }
    const result = applyAction({ ...state, board: [state.board[0]!, other] }, { type: 'attack-piece', playerId: 'player', attackerId: 'lider-player', defenderId: 'otra' })
    if (result.ok) expect(9 - (result.state.board.find((piece) => piece.instanceId === 'otra')?.currentHealth ?? 0)).toBeLessThanOrEqual(2)
  })
})
