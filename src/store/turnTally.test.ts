import { describe, expect, it } from 'vitest'
import { applyAction, createMatch, STARTER_DECKS, type AnimationEvent, type BoardPiece, type MatchState } from '../game'
import { actionSpot, tallyTurnDamage } from './turnTally'

const pieza = (instanceId: string, cardId: string, owner: 'player' | 'ai', y: number, currentHealth: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x: 3, y }, currentHealth, attackModifier: 0,
  movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})
const partida = (board: BoardPiece[]): MatchState => ({
  ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7), turn: 5, phase: 'main', activePlayer: 'player', terrain: [], board,
})

describe('daño del turno', () => {
  it('suma lo que pierde el rival, sin el exceso ni el contragolpe', () => {
    const before = partida([pieza('mio', 'dragon-caldera', 'player', 4, 6), pieza('suyo', 'gigante-magma', 'ai', 3, 2)])
    const { ok, state } = applyAction(before, { type: 'attack-piece', playerId: 'player', attackerId: 'mio', defenderId: 'suyo' })
    expect(ok).toBe(true)
    expect(tallyTurnDamage(undefined, before, state, state.animations)).toMatchObject({ turn: 5, by: 'player', amount: 2 })
  })

  it('acumula dentro del turno y empieza de cero en el siguiente', () => {
    const before = partida([])
    const golpe = { id: 'g', type: 'nexus-damage', targetId: 'ai-nexus', amount: 3, effectId: 'x', durationMs: 1 } as AnimationEvent
    const primero = tallyTurnDamage(undefined, before, before, [golpe])
    expect(tallyTurnDamage(primero, before, before, [golpe]).amount).toBe(6)
    expect(tallyTurnDamage(primero, { ...before, turn: 6 }, before, [golpe]).amount).toBe(3)
  })

  it('la cámara va a la última casilla con acción', () => {
    const evento = (to?: { x: number; y: number }) => ({ id: 'e', type: 'move', effectId: 'x', durationMs: 1, to }) as AnimationEvent
    expect(actionSpot([evento({ x: 1, y: 1 }), evento({ x: 2, y: 5 }), evento()])).toEqual({ x: 2, y: 5 })
    expect(actionSpot([])).toBeUndefined()
  })
})
