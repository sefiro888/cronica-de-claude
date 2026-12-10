import { describe, expect, it } from 'vitest'
import { explainAiAction } from './aiExplain'
import { STARTER_DECKS } from './decks'
import { createMatch } from './engine'
import type { BoardPiece, MatchState } from './types'

const piece = (instanceId: string, owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
  instanceId, cardId: 'sabueso-brasa', owner, position: { x, y }, currentHealth: 3,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})
const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 3)
const withBoard = (board: BoardPiece[]): MatchState => ({ ...base, board })

describe('por qué jugó así la IA', () => {
  it('no explica las jugadas del jugador', () => {
    const state = withBoard([piece('a', 'player', 3, 5)])
    expect(explainAiAction(state, { type: 'move', playerId: 'player', pieceId: 'a', to: { x: 3, y: 4 } }, state)).toBeUndefined()
  })

  it('distingue avanzar hacia tu Nexo de replegarse', () => {
    const state = withBoard([piece('r', 'ai', 3, 2)])
    expect(explainAiAction(state, { type: 'move', playerId: 'ai', pieceId: 'r', to: { x: 3, y: 3 } }, state)).toBe('acercarse a tu Nexo')
    expect(explainAiAction(state, { type: 'move', playerId: 'ai', pieceId: 'r', to: { x: 3, y: 1 } }, state)).toBe('replegarse hacia su Nexo')
  })

  it('explica una baja según si su unidad sobrevivió', () => {
    const before = withBoard([piece('r', 'ai', 3, 2), piece('a', 'player', 3, 3)])
    const action = { type: 'attack-piece', playerId: 'ai', attackerId: 'r', defenderId: 'a' } as const
    expect(explainAiAction(before, action, withBoard([piece('r', 'ai', 3, 2)]))).toBe('podía destruirla y seguir en pie')
    expect(explainAiAction(before, action, withBoard([]))).toBe('cambió su unidad por la tuya')
  })
})
