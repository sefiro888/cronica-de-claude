import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, createMatch, endTurn, STARTER_DECKS, type BoardPiece, type MatchState, type PlayerId } from './index'
import { BONFIRE_HEAL, hasMoon, isFullMoon, turnsToMoon } from './fullMoon'

const deck = (faction: string) => STARTER_DECKS.find((entry) => entry.faction === faction)!
const wolfCard = Object.values(CARD_BY_ID).find((card) => card.faction === 'licantropos' && card.beastForm)!
const wolf = (owner: PlayerId): BoardPiece => ({
  instanceId: `lobo-${owner}`, cardId: wolfCard.id, owner, position: { x: 2, y: owner === 'player' ? 6 : 1 }, currentHealth: wolfCard.health!,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
})
const at = (turn: number, own = 'licantropos', foe = 'fury', board: BoardPiece[] = []): MatchState => {
  const state = createMatch(deck(own), deck(foe), 5)
  return { ...state, turn, phase: 'main', terrain: [], activePlayer: turn % 2 ? 'player' : 'ai', board,
    players: { player: { ...state.players.player, mulliganTaken: true, nexusHealth: 20 }, ai: { ...state.players.ai, mulliganTaken: true, nexusHealth: 20 } } }
}
const pass = (state: MatchState): MatchState => { const result = endTurn(state, state.activePlayer); expect(result.ok).toBe(true); return result.state }

describe('I7 · Luna llena', () => {
  it('solo sale con Licántropos y dura un turno de cada bando', () => {
    expect(hasMoon(at(6, 'fury', 'arcane'))).toBe(false)
    expect(isFullMoon(at(6, 'fury', 'arcane'))).toBe(false)
    expect(hasMoon(at(1, 'arcane', 'licantropos'))).toBe(true)
    expect([1, 5, 6, 7, 8, 11, 12, 13, 14].filter((turn) => isFullMoon(at(turn)))).toEqual([6, 7, 12, 13])
    expect([1, 5, 6, 8].map((turn) => turnsToMoon(at(turn)))).toEqual([5, 1, 0, 4])
  })
  it('al caer la noche se transforman todos los lobos, y de día vuelven a su regla', () => {
    let state = pass(at(5, 'licantropos', 'licantropos', [wolf('player'), wolf('ai')]))
    expect(state.turn).toBe(6)
    expect(state.board.map((piece) => piece.lycanBeast)).toEqual([true, true])
    state = pass(state)
    expect(state.board.every((piece) => piece.lycanBeast)).toBe(true)
    state = pass(pass(state))
    expect(state.turn).toBe(9)
    expect(state.board.some((piece) => piece.lycanBeast)).toBe(false)
  })
  it('el otro pueblo enciende hogueras y su Nexo recupera algo; el Licántropo no', () => {
    const night = pass(at(5))
    expect(night.players.ai.nexusHealth).toBe(20 + BONFIRE_HEAL)
    expect(pass(night).players.player.nexusHealth).toBe(20)
    expect(pass(at(6, 'arcane', 'licantropos')).players.player.nexusHealth).toBe(20 + BONFIRE_HEAL)
  })
})
