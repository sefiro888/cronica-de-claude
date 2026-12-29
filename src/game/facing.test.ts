import { chooseNextAiAction } from './ai'
import { describe, expect, it } from 'vitest'
import { field, unit } from './cardTestKit'
import { applyAction, previewAttackPiece } from './engine'
import { facingOf, isInFront } from './facing'
import { guestIntentSchema } from '../multiplayer/guestIntent'
import type { PlayerId } from './types'

describe('defensa con frente fijo', () => {
  it('ambos bandos cubren tres vecinas delanteras y dejan cinco expuestas', () => {
    for (const owner of ['player', 'ai'] as const) {
      const defender = unit('d', 'sabueso-brasa', owner, 3, 3)
      const forward = owner === 'player' ? -1 : 1
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        expect(isInFront(defender, { x: 3 + dx, y: 3 + dy })).toBe(dy === forward)
      }
    }
  })

  it('previsión y combate coinciden por delante, los lados y detrás para ambos bandos', () => {
    for (const owner of ['player', 'ai'] as const) {
      const enemy: PlayerId = owner === 'player' ? 'ai' : 'player'
      for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
        const state = { ...field({ faction: 'fury', board: [
          unit('a', 'sabueso-brasa', enemy, 3 + dx!, 3 + dy!, { currentHealth: 10 }),
          unit('d', 'sabueso-brasa', owner, 3, 3, { currentHealth: 10 }),
        ] }), activePlayer: enemy }
        const preview = previewAttackPiece(state, 'a', 'd')!
        const result = applyAction(state, { type: 'attack-piece', playerId: enemy, attackerId: 'a', defenderId: 'd' })
        expect(result.ok).toBe(true)
        expect(result.state.board.find(p => p.instanceId === 'a')?.currentHealth).toBe(preview.attackerHealthAfter)
        expect(result.state.board.find(p => p.instanceId === 'd')?.currentHealth).toBe(preview.defenderHealthAfter)
        expect(preview.retaliationToAttacker > 0).toBe(dy === (owner === 'player' ? -1 : 1))
      }
    }
  })

  it('ignora giros de guardados anteriores y conserva el frente al moverse', () => {
    for (const owner of ['player', 'ai'] as const) {
      const piece = unit('a', 'sabueso-brasa', owner, 3, 3, { facing: 'west' })
      expect(facingOf(piece)).toBe(owner === 'player' ? 'north' : 'south')
      const state = { ...field({ faction: 'fury', board: [piece] }), activePlayer: owner }
      const result = applyAction(state, { type: 'move', playerId: owner, pieceId: 'a', to: { x: 4, y: 3 } })
      expect(result.ok).toBe(true)
      expect(facingOf(result.state.board[0]!)).toBe(facingOf(piece))
    }
  })

  it('multijugador rechaza giros y revisiones de la prueba anterior', () => {
    expect(guestIntentSchema.safeParse({ kind: 'action', action: { type: 'face-piece', playerId: 'ai', pieceId: 'd', facing: 'east' } }).success).toBe(false)
    expect(guestIntentSchema.safeParse({ kind: 'action', action: { type: 'end-turn', playerId: 'ai', facings: [{ pieceId: 'd', facing: 'east' }] } }).success).toBe(false)
    expect(guestIntentSchema.safeParse({ kind: 'action', action: { type: 'end-turn', playerId: 'ai' } }).success).toBe(true)
  })

  it('la IA aprovecha un flanco para evitar un intercambio mortal', () => {
    const state = field({ faction: 'fury', hand: [], player: { commanderPowerUsed: true }, board: [
      unit('a', 'sabueso-brasa', 'player', 3, 3),
      unit('frente', 'sabueso-brasa', 'ai', 3, 2, { currentHealth: 2 }),
      unit('flanco', 'sabueso-brasa', 'ai', 4, 3, { currentHealth: 2 }),
    ] })
    expect(chooseNextAiAction(state, new Set(), 'normal', 'player')).toMatchObject({ type: 'attack-piece', attackerId: 'a', defenderId: 'flanco' })
  })
})
