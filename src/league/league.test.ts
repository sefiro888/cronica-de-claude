import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game'
import {
  CUP_TEAMS, createSeason, nextCupGame, pendingTies, playerFixture, playerTie, positionChange, qualifiedForCup,
  recordCupResult, recordLeagueResult, roundCount, roundFixtures, roundRobin, standings, tieScore,
  type LeagueResult, type LeagueSeason,
} from './league'

const TEAMS = STARTER_DECKS.map((deck) => deck.id)
const PLAYER = TEAMS[0]!

const win = (winner: string, home: string, turns = 20): LeagueResult => ({
  winner, turns, homeLost: winner === home ? 5 : 35, awayLost: winner === home ? 35 : 5, simulated: true,
})

/** Juega la liga entera: gana siempre el equipo con menor índice en TEAMS. */
const playLeague = (season: LeagueSeason): LeagueSeason => {
  let current = season
  while (current.phase === 'league') {
    for (const fixture of roundFixtures(current)) {
      const winner = TEAMS.indexOf(fixture.home) < TEAMS.indexOf(fixture.away) ? fixture.home : fixture.away
      current = recordLeagueResult(current, fixture, win(winner, fixture.home))
    }
  }
  return current
}

describe('Liga contra la IA: calendario', () => {
  it('26 facciones: 25 jornadas de 13 partidos y cada par se cruza una sola vez', () => {
    expect(TEAMS).toHaveLength(26)
    const fixtures = roundRobin(TEAMS, 77)
    expect(fixtures).toHaveLength(26 * 25 / 2)
    const pairs = new Set(fixtures.map((fixture) => [fixture.home, fixture.away].sort().join('|')))
    expect(pairs.size).toBe(fixtures.length)
    for (let round = 0; round < 25; round += 1) {
      const inRound = fixtures.filter((fixture) => fixture.round === round)
      expect(inRound).toHaveLength(13)
      expect(new Set(inRound.flatMap((fixture) => [fixture.home, fixture.away])).size).toBe(26)
    }
  })

  it('nadie juega siempre en casa', () => {
    const fixtures = roundRobin(TEAMS, 3)
    for (const team of TEAMS) {
      const home = fixtures.filter((fixture) => fixture.home === team).length
      expect(home, team).toBeGreaterThanOrEqual(11)
      expect(home, team).toBeLessThanOrEqual(14)
    }
  })

  it('es determinista con la semilla y cambia con otra', () => {
    expect(roundRobin(TEAMS, 5)).toEqual(roundRobin(TEAMS, 5))
    expect(roundRobin(TEAMS, 5)).not.toEqual(roundRobin(TEAMS, 6))
  })

  it('el jugador tiene un partido en cada jornada', () => {
    const season = createSeason(TEAMS, PLAYER, 9)
    expect(roundCount(season)).toBe(25)
    for (let round = 0; round < 25; round += 1) {
      expect(roundFixtures(season, round).filter((fixture) => fixture.home === PLAYER || fixture.away === PLAYER)).toHaveLength(1)
    }
    expect(playerFixture(season)).toBeDefined()
  })
})

describe('Liga contra la IA: clasificación', () => {
  it('victoria 3 puntos, derrota 0; la jornada avanza al completarse', () => {
    let season = createSeason(TEAMS, PLAYER, 11)
    const [first, ...rest] = roundFixtures(season)
    season = recordLeagueResult(season, first!, win(first!.home, first!.home))
    expect(season.round).toBe(0)
    const top = standings(season)[0]!
    expect(top.team).toBe(first!.home)
    expect(top.points).toBe(3)
    expect(top.nexusDiff).toBe(30)
    for (const fixture of rest) season = recordLeagueResult(season, fixture, win(fixture.away, fixture.home))
    expect(season.round).toBe(1)
    expect(season.positionsByRound).toHaveLength(1)
  })

  it('no se puede anotar dos veces el mismo partido', () => {
    let season = createSeason(TEAMS, PLAYER, 12)
    const fixture = roundFixtures(season)[0]!
    season = recordLeagueResult(season, fixture, win(fixture.home, fixture.home))
    expect(recordLeagueResult(season, fixture, win(fixture.away, fixture.home))).toBe(season)
  })

  it('a igualdad de puntos manda la diferencia de Nexo', () => {
    let season = createSeason(TEAMS, PLAYER, 13)
    const [a, b] = roundFixtures(season)
    season = recordLeagueResult(season, a!, { winner: a!.home, turns: 20, homeLost: 0, awayLost: 35, simulated: true })
    season = recordLeagueResult(season, b!, { winner: b!.home, turns: 20, homeLost: 30, awayLost: 35, simulated: true })
    const table = standings(season)
    expect(table[0]!.team).toBe(a!.home)
    expect(table[1]!.team).toBe(b!.home)
  })

  it('las flechas dicen cuántos puestos sube o baja un equipo', () => {
    const season = playLeague(createSeason(TEAMS, PLAYER, 14))
    for (const team of TEAMS) expect(Number.isFinite(positionChange(season, team))).toBe(true)
  })
})

describe('Liga contra la IA: copa', () => {
  it('al acabar la liga pasan los 8 primeros y los cuartos se sortean', () => {
    const season = playLeague(createSeason(TEAMS, PLAYER, 21))
    expect(season.phase).toBe('cup')
    const top8 = standings(season).slice(0, CUP_TEAMS).map((row) => row.team)
    expect([...qualifiedForCup(season)].sort()).toEqual([...top8].sort())
    expect(season.cup.filter((tie) => tie.stage === 'quarter')).toHaveLength(4)
    // Con el sorteo, el primero no siempre se cruza con el octavo.
    const pairings = [21, 22, 23, 24].map((seed) => playLeague(createSeason(TEAMS, PLAYER, seed)).cup.map((tie) => [tie.a, tie.b].sort().join('|')).sort().join(' '))
    expect(new Set(pairings).size).toBeGreaterThan(1)
  })

  it('cada cruce es al mejor de 3 y el campeón sale de la final', () => {
    let season = playLeague(createSeason(TEAMS, PLAYER, 31))
    let guard = 0
    while (season.phase === 'cup' && guard < 100) {
      guard += 1
      const tie = pendingTies(season)[0]!
      const game = nextCupGame(tie)!
      // Gana el local de cada partida: así los cruces llegan al tercer partido.
      season = recordCupResult(season, tie.id, win(game.home, game.home))
    }
    expect(season.phase).toBe('finished')
    expect(season.champion).toBeDefined()
    for (const tie of season.cup) {
      expect(tie.games.length).toBe(3)
      expect(tieScore(tie)).toContain(2)
    }
    expect(season.cup.filter((tie) => tie.stage === 'semi')).toHaveLength(2)
    expect(season.cup.filter((tie) => tie.stage === 'final')).toHaveLength(1)
    expect(season.cup.find((tie) => tie.stage === 'final')!.winner).toBe(season.champion)
  })

  it('un 2 – 0 cierra el cruce sin tercera partida', () => {
    let season = playLeague(createSeason(TEAMS, PLAYER, 41))
    const tie = season.cup[0]!
    season = recordCupResult(season, tie.id, win(tie.a, tie.a))
    season = recordCupResult(season, tie.id, win(tie.a, tie.b))
    const closed = season.cup.find((entry) => entry.id === tie.id)!
    expect(closed.winner).toBe(tie.a)
    expect(closed.games).toHaveLength(2)
  })

  it('el jugador sabe si sigue vivo en la copa', () => {
    const season = playLeague(createSeason(TEAMS, PLAYER, 51))
    // PLAYER es TEAMS[0]: en esta liga de prueba lo gana todo y se clasifica.
    expect(playerTie(season)).toBeDefined()
    const outsider = playLeague(createSeason(TEAMS, TEAMS[25]!, 51))
    expect(playerTie(outsider)).toBeUndefined()
  })
})

describe('Liga contra la IA: tu temporada', () => {
  it('calendario de 25 partidos, racha y mejor victoria', async () => {
    const { teamCalendar, seasonSummary } = await import('./league')
    const season = playLeague(createSeason(TEAMS, PLAYER, 61))
    expect(teamCalendar(season, PLAYER)).toHaveLength(25)
    const summary = seasonSummary(season, PLAYER)
    // En la liga de prueba gana siempre el de menor índice: PLAYER (TEAMS[0]) lo gana todo.
    expect(summary).toMatchObject({ played: 25, won: 25, lost: 0, longestWinStreak: 25 })
    expect(summary.bestWin?.margin).toBe(30)
    expect(summary.cupReach).toBe('quarter')
    const last = seasonSummary(season, TEAMS[25]!)
    expect(last.won).toBe(0)
    expect(last.bestWin).toBeUndefined()
    expect(last.cupReach).toBeUndefined()
  })
})
