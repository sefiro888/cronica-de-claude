import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game'
import { simulateLeagueMatch } from './simulate'

const TEAMS = STARTER_DECKS.map((deck) => deck.id)

describe('partidos de liga IA contra IA', () => {
  it('siempre hay un ganador de los dos que juegan y es determinista', () => {
    const [home, away] = [TEAMS[0]!, TEAMS[20]!]
    const result = simulateLeagueMatch(home, away, 101)
    expect([home, away]).toContain(result.winner)
    expect(result.turns).toBeGreaterThan(1)
    expect(result.simulated).toBe(true)
    expect(simulateLeagueMatch(home, away, 101)).toEqual(result)
  })

  it('las facciones nuevas juegan en su escenario sin romperse', () => {
    const nuevas = STARTER_DECKS.filter((deck) => ['corsarios', 'enanos', 'hongos', 'centauros', 'minotauros', 'colosos'].includes(deck.faction))
    for (const deck of nuevas) {
      const result = simulateLeagueMatch(deck.id, TEAMS[1]!, 7)
      expect([deck.id, TEAMS[1]]).toContain(result.winner)
    }
  }, 60_000)
})
