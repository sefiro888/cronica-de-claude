import { describe, expect, it } from 'vitest'
import type { MatchState } from '../game'
import { leagueMatchKey, playerLeagueResult } from './battle'

const state = (player: number, ai: number, winner?: 'player' | 'ai') =>
  ({ turn: 14, winner, players: { player: { nexusHealth: player }, ai: { nexusHealth: ai } } }) as unknown as MatchState

describe('partido de liga jugado por el jugador', () => {
  const start = state(35, 35)
  it('como local: su Vida perdida es la del local', () => {
    const result = playerLeagueResult({ home: 'yo', away: 'rival', label: 'Jornada 1' }, 'yo', start, state(30, 0, 'player'))
    expect(result).toEqual({ winner: 'yo', turns: 14, homeLost: 5, awayLost: 35, simulated: false })
  })
  it('como visitante: se da la vuelta', () => {
    const result = playerLeagueResult({ home: 'rival', away: 'yo', label: 'Jornada 2' }, 'yo', start, state(0, 12, 'ai'))
    expect(result).toEqual({ winner: 'rival', turns: 14, homeLost: 23, awayLost: 35, simulated: false })
  })
  it('la marca distingue jornada y cruce', () => {
    expect(leagueMatchKey('liga-1', { home: 'a', away: 'b', label: 'Jornada 1' })).not.toBe(leagueMatchKey('liga-1', { home: 'a', away: 'b', label: 'Final · partida 1' }))
  })
})

describe('marca de partido de liga', () => {
  it('guarda la Vida de salida y se reconoce por su clave', async () => {
    const { leagueMatchIsPrepared, leagueStartOf, prepareLeagueMatch, isLeagueStamped } = await import('./battle')
    const match = state(35, 30)
    const stamped = prepareLeagueMatch(match, 'k1')
    expect(leagueMatchIsPrepared(stamped, 'k1')).toBe(true)
    expect(leagueMatchIsPrepared(stamped, 'k2')).toBe(false)
    expect(isLeagueStamped(match)).toBe(false)
    const later = { ...stamped, players: { player: { nexusHealth: 10 }, ai: { nexusHealth: 0 } } } as unknown as MatchState
    expect(leagueStartOf(later).players.ai.nexusHealth).toBe(30)
  })
})
