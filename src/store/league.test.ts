import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game'
import { createSeason, roundFixtures } from '../league/league'
import { applySimulation, fixtureSeed, nextSimulation, playerMatchUp, useLeague } from './league'

const TEAMS = STARTER_DECKS.map((deck) => deck.id)
const PLAYER = TEAMS[3]!

describe('temporada de liga guardada', () => {
  it('simula los catorce partidos ajenos y espera al del jugador', () => {
    let season = createSeason(TEAMS, PLAYER, 2024)
    while (nextSimulation(season)) season = applySimulation(season)
    const round = roundFixtures(season)
    expect(round.filter((fixture) => fixture.result)).toHaveLength(14)
    expect(season.round).toBe(0)
    const mine = playerMatchUp(season)!
    expect([mine.home, mine.away]).toContain(PLAYER)
    expect(mine.label).toBe('Jornada 1')
  }, 30_000)

  it('el resultado del jugador cierra la jornada y pasa a la siguiente', async () => {
    useLeague.getState().start(PLAYER, 99)
    await useLeague.getState().simulatePending()
    const before = useLeague.getState().season!
    expect(before.round).toBe(0)
    const mine = playerMatchUp(before)!
    useLeague.getState().recordPlayerResult({ winner: PLAYER, turns: 18, homeLost: 0, awayLost: 35, simulated: false })
    const after = useLeague.getState().season!
    expect(after.round).toBe(1)
    const played = after.fixtures.find((fixture) => fixture.round === 0 && fixture.home === mine.home && fixture.away === mine.away)!
    expect(played.result?.simulated).toBe(false)
    useLeague.getState().abandon()
    expect(useLeague.getState().season).toBeUndefined()
  }, 30_000)

  it('cada partido tiene su semilla y la revancha de copa otra distinta', () => {
    const season = createSeason(TEAMS, PLAYER, 5)
    expect(fixtureSeed(season, TEAMS[0]!, TEAMS[1]!)).not.toBe(fixtureSeed(season, TEAMS[1]!, TEAMS[0]!))
    expect(fixtureSeed(season, TEAMS[0]!, TEAMS[1]!, 1)).not.toBe(fixtureSeed(season, TEAMS[0]!, TEAMS[1]!, 2))
  })
})

/**
 * Temporada entera (325 partidos de liga más la copa). Tarda unos segundos,
 * así que solo corre con `RUN_LEAGUE_FULL=1`.
 */
describe.skipIf(process.env.RUN_LEAGUE_FULL !== '1')('temporada completa', () => {
  it('llega a la copa y sale un campeón, con el jugador simulado como uno más', async () => {
    const { simulateLeagueMatch } = await import('../league/simulate')
    let season = createSeason(TEAMS, PLAYER, 777)
    for (let guard = 0; guard < 2000 && season.phase !== 'finished'; guard += 1) {
      if (nextSimulation(season)) { season = applySimulation(season); continue }
      const mine = playerMatchUp(season)
      if (!mine) break
      useLeague.setState({ season })
      useLeague.getState().recordPlayerResult(simulateLeagueMatch(mine.home, mine.away, guard))
      season = useLeague.getState().season!
    }
    expect(season.phase).toBe('finished')
    expect(season.champion).toBeDefined()
    expect(season.fixtures.every((fixture) => fixture.result)).toBe(true)
  }, 120_000)
})

describe('temporada guardada dañada o antigua', () => {
  it('se acepta una temporada recién creada y se rechaza una con facciones que ya no existen', async () => {
    const { isUsableSeason } = await import('./league')
    const season = createSeason(TEAMS, PLAYER, 3)
    expect(isUsableSeason(season)).toBe(true)
    expect(isUsableSeason(undefined)).toBe(false)
    expect(isUsableSeason({ ...season, teams: [...TEAMS.slice(1), 'mazo-desaparecido'] })).toBe(false)
    expect(isUsableSeason({ ...season, fixtures: season.fixtures.slice(1) })).toBe(false)
    expect(isUsableSeason({ ...season, playerTeam: 'otro' })).toBe(false)
    expect(isUsableSeason({ ...season, phase: 'rara' })).toBe(false)
  })

  it('al cargar del navegador, la dañada se descarta y el historial se queda', async () => {
    localStorage.setItem('cronicas-nexo-liga', JSON.stringify({
      state: { season: { teams: ['x'] }, history: [{ id: 'liga-1', playerTeam: PLAYER, position: 3, finishedAt: 1 }] },
      version: 1,
    }))
    await useLeague.persist.rehydrate()
    expect(useLeague.getState().season).toBeUndefined()
    expect(useLeague.getState().history).toHaveLength(1)
  })
})
