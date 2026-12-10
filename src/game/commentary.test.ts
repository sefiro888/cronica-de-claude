import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from './decks'
import { createMatch } from './engine'
import { commentaryFor } from './commentary'
import type { BoardPiece, MatchState } from './types'

const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 8)
const withNexus = (state: MatchState, player: number, ai: number): MatchState => ({
  ...state, players: { player: { ...state.players.player, nexusHealth: player }, ai: { ...state.players.ai, nexusHealth: ai } },
})
const unit = (id: string): BoardPiece => ({ instanceId: id, cardId: 'sabueso-brasa', owner: 'ai', position: { x: 1, y: 1 }, currentHealth: 1, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] })

describe('comentarista de la partida (mejora 71)', () => {
  it('avisa del golpe grande y de cuando un Nexo baja de 10 por primera vez', () => {
    expect(commentaryFor(withNexus(base, 30, 30), withNexus(base, 30, 23))).toBe('¡Qué golpe! El Nexo rival pierde 7 de Vida de una vez.')
    expect(commentaryFor(withNexus(base, 12, 30), withNexus(base, 9, 30))).toBe('Tu Nexo tiembla: le quedan 9 de Vida.')
    expect(commentaryFor(withNexus(base, 9, 30), withNexus(base, 8, 30))).toBeUndefined()
  })

  it('celebra las bajas múltiples y calla en lo cotidiano', () => {
    const before = { ...base, board: [unit('a'), unit('b'), unit('c')] }
    expect(commentaryFor(before, { ...base, board: [unit('c')] })).toBe('¡Doble baja en una sola jugada!')
    expect(commentaryFor(before, { ...base, board: [] })).toBe('¡Barrido! Caen 3 unidades en una sola jugada.')
    expect(commentaryFor(before, { ...base, board: [unit('a'), unit('b')] })).toBeUndefined()
    expect(commentaryFor(before, { ...before, winner: 'player' })).toBeUndefined()
  })
})
