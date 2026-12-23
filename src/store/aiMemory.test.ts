import { beforeEach, describe, expect, it } from 'vitest'
import { STARTER_DECKS, createMatch, type MatchState } from '../game'
import { adaptiveDifficulty } from './adaptiveDifficulty'
import { recallForAi, useAiMemory } from './aiMemory'
import type { MatchLogEntry } from './match'

const partida = (winner: 'player' | 'ai'): MatchState => ({
  ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 3), winner, phase: 'finished', turn: 14,
  contributions: {
    a: { instanceId: 'a', cardId: 'sabueso-brasa', owner: 'player', damage: 9, kills: 1, lifeGained: 0, support: 0 },
    b: { instanceId: 'b', cardId: 'oso-forestal', owner: 'ai', damage: 20, kills: 0, lifeGained: 0, support: 0 },
  },
})
const golpes = (nexus: number, units: number): MatchLogEntry[] => [
  ...Array.from({ length: nexus }, () => ({ turn: 1, by: 'player' as const, type: 'attack-nexus' as const, ok: true })),
  ...Array.from({ length: units }, () => ({ turn: 1, by: 'player' as const, type: 'attack-piece' as const, ok: true })),
  { turn: 1, by: 'ai', type: 'attack-nexus', ok: true },
]

describe('memoria de la IA', () => {
  beforeEach(() => useAiMemory.getState().forget())

  it('recuerda las cartas del jugador que la derrotaron, no las suyas', () => {
    useAiMemory.getState().learn(partida('player'), golpes(2, 2), 'player')
    expect(useAiMemory.getState().feared).toEqual({ 'sabueso-brasa': 1 })
    expect(useAiMemory.getState().lost[0]?.cards).toEqual(['sabueso-brasa'])
  })

  it('les pierde el miedo cuando gana ella', () => {
    useAiMemory.getState().learn(partida('player'), [], 'player')
    useAiMemory.getState().learn(partida('ai'), [], 'player')
    expect(useAiMemory.getState().feared).toEqual({})
    expect(useAiMemory.getState().lost).toHaveLength(1)
  })

  it('no saca conclusiones de cuatro golpes', () => {
    useAiMemory.getState().learn(partida('ai'), golpes(4, 0), 'player')
    expect(recallForAi(useAiMemory.getState())).toBeUndefined()
    useAiMemory.getState().learn(partida('ai'), golpes(5, 3), 'player')
    expect(recallForAi(useAiMemory.getState())?.rush).toBeCloseTo(0.75)
  })
})

describe('dificultad adaptable', () => {
  const fila = (results: string) => [...results].map((mark, index) => ({ won: mark === 'g', mode: 'ai' as const, finishedAt: 100 - index }))
  it('sube, baja o se queda según las últimas cinco', () => {
    expect(adaptiveDifficulty('normal', fila('ggggg'))).toBe('hard')
    expect(adaptiveDifficulty('normal', fila('ppppp'))).toBe('easy')
    expect(adaptiveDifficulty('normal', fila('gpgpg'))).toBe('normal')
    expect(adaptiveDifficulty('normal', fila('gg'))).toBe('normal')
    expect(adaptiveDifficulty('master', fila('ggggg'))).toBe('master')
  })
})
