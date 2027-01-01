import { describe, expect, it } from 'vitest'
import { heraldEdition, lastEdition, rivalWords } from './herald'
import { createSeason, recordLeagueResult, roundFixtures, type LeagueSeason } from './league'

const TEAMS = Array.from({ length: 30 }, (_, index) => `equipo-${index}`)
const name = (team: string) => team.toUpperCase()

/** Cierra la jornada en curso; gana quien diga `winner`, por defecto el local. */
const playRound = (season: LeagueSeason, winner = (home: string, away: string) => (home < away ? home : away), lost = 20): LeagueSeason =>
  roundFixtures(season).reduce((current, fixture) => {
    const best = winner(fixture.home, fixture.away)
    return recordLeagueResult(current, fixture, { winner: best, turns: 20, homeLost: best === fixture.home ? 35 - lost : 35, awayLost: best === fixture.away ? 35 - lost : 35, simulated: true })
  }, season)

const first = (team: string) => (home: string, away: string) => (home === team || away === team ? team : home)
const never = (team: string) => (home: string, away: string) => (home === team ? away : home)

describe('El Heraldo de la Liga', () => {
  it('no sale hasta cerrar la primera jornada', () => {
    const season = createSeason(TEAMS, 'equipo-3', 7)
    expect(lastEdition(season)).toBeUndefined()
    expect(heraldEdition(season, 0, name)).toBeUndefined()
    expect(rivalWords(season, name)).toBeUndefined()
  })

  it('cuenta tu partido, todos los resultados y siempre lo mismo', () => {
    const season = playRound(createSeason(TEAMS, 'equipo-3', 7), first('equipo-3'))
    const edition = heraldEdition(season, 0, name)!
    expect(edition.results).toHaveLength(15)
    expect(edition.headline).toContain('EQUIPO-3')
    expect(edition.lead).toMatch(/^Victoria .* 20 turnos\. Arranca la temporada en el \d+\.º lugar\.$/)
    expect(heraldEdition(season, 0, name)).toEqual(edition)
  })

  it('destaca como sorpresa la victoria del que iba abajo', () => {
    let season = createSeason(TEAMS, 'equipo-3', 7)
    for (let round = 0; round < 5; round += 1) season = playRound(season, never('equipo-3'))
    const before = season.positionsByRound[4]!
    season = playRound(season, first('equipo-3'))
    const { surprise, cover } = heraldEdition(season, 5, name)!
    const loser = cover.home === 'equipo-3' ? cover.away : cover.home
    expect(before.indexOf('equipo-3') - before.indexOf(loser)).toBeGreaterThanOrEqual(8)
    expect(surprise?.title).toBe('La sorpresa del día')
  })

  it('un número atrasado no cambia al seguir la temporada', () => {
    let season = createSeason(TEAMS, 'equipo-3', 11)
    for (let round = 0; round < 6; round += 1) season = playRound(season)
    const old = heraldEdition(season, 5, name)
    season = playRound(playRound(season))
    expect(heraldEdition(season, 5, name)).toEqual(old)
  })

  it('tu próximo rival habla de cómo llegas', () => {
    let season = createSeason(TEAMS, 'equipo-3', 7)
    for (let round = 0; round < 3; round += 1) season = playRound(season, never('equipo-3'))
    const words = rivalWords(season, name)!
    expect(roundFixtures(season).some((fixture) => [fixture.home, fixture.away].includes(words.rival) && [fixture.home, fixture.away].includes('equipo-3'))).toBe(true)
    expect(words.text).toMatch(/nada que perder|tres veces/)
  })
})
