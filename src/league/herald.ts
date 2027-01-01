import { fixtureMargin, playerFixture, roundFixtures, standings, type LeagueFixture, type LeagueSeason } from './league'

/**
 * El Heraldo de la Liga (H21): la portada que sale al cerrar cada jornada.
 *
 * Solo lee la temporada y no guarda nada: la misma temporada da siempre el
 * mismo periódico, así que se pueden hojear los números atrasados.
 *
 * Los titulares evitan que el nombre del pueblo sea el sujeto de un verbo:
 * unos van en singular (Furia) y otros en plural (Genios), y «Genios gana»
 * o «Furia vencen» quedaban mal según a quién le tocara.
 */
export interface HeraldEdition {
  /** Jornada que cuenta, desde 0. */
  readonly round: number
  readonly headline: string
  readonly lead: string
  /** El partido de portada: siempre el del jugador. */
  readonly cover: LeagueFixture
  readonly surprise?: { readonly fixture: LeagueFixture; readonly title: string; readonly text: string }
  readonly briefs: readonly string[]
  readonly results: readonly LeagueFixture[]
}

export type TeamName = (team: string) => string

const loserOf = (fixture: LeagueFixture): string => (fixture.result!.winner === fixture.home ? fixture.away : fixture.home)

/** Elige una variante fija para esa temporada y jornada: al volver a abrirlo dice lo mismo. */
const pick = <T,>(options: readonly T[], season: LeagueSeason, salt: number): T =>
  options[((Math.imul(season.seed ^ (salt * 0x9e3779b1), 16777619) >>> 8) % options.length)]!

/** Última jornada cerrada, o undefined si aún no se ha jugado ninguna entera. */
export const lastEdition = (season: LeagueSeason): number | undefined =>
  season.positionsByRound.length > 0 ? season.positionsByRound.length - 1 : undefined

/** La temporada tal como estaba al cerrar esa jornada. */
const asOf = (season: LeagueSeason, round: number): LeagueSeason => ({
  ...season, fixtures: season.fixtures.map((fixture) => (fixture.round > round && fixture.result ? { ...fixture, result: undefined } : fixture)),
})

const inTurns = (turns: number) => `${turns} ${turns === 1 ? 'turno' : 'turnos'}`

/** Un margen de Nexo así de corto o de largo ya es noticia (los Nexos rondan los 35 de Vida). */
const CLOSE_MARGIN = 8
const ROUT_MARGIN = 28
/** Puestos de diferencia para que una victoria del de abajo sea la sorpresa del día. */
const UPSET_GAP = 8

export const heraldEdition = (season: LeagueSeason, round: number, name: TeamName): HeraldEdition | undefined => {
  const results = roundFixtures(season, round).filter((fixture) => fixture.result)
  const me = season.playerTeam
  const cover = results.find((fixture) => fixture.home === me || fixture.away === me)
  const now = season.positionsByRound[round]
  if (!cover || !now) return undefined
  const before = season.positionsByRound[round - 1]
  const rival = cover.home === me ? cover.away : cover.home
  const won = cover.result!.winner === me
  const margin = Math.abs(fixtureMargin(cover, me))
  const place = now.indexOf(me) + 1
  const turns = cover.result!.turns
  const mine = name(me)
  const theirs = name(rival)

  const headline = won
    ? margin >= ROUT_MARGIN ? pick([`Paliza de ${mine}`, `${mine}, sin piedad`, `Lección de ${mine}`], season, round)
      : margin <= CLOSE_MARGIN ? pick([`${mine}, por los pelos`, `Victoria agónica de ${mine}`, `Sufrido triunfo de ${mine}`], season, round)
        : pick([`Triunfo de ${mine}`, `Victoria de ${mine} ante ${theirs}`, `Tres puntos para ${mine}`], season, round)
    : margin <= CLOSE_MARGIN ? pick([`${mine}, a un paso`, `Derrota cruel de ${mine}`, `${theirs}, por un suspiro`], season, round)
      : pick([`Tropiezo de ${mine}`, `Golpe de ${theirs} a ${mine}`, `Día gris para ${mine}`], season, round)
  const moved = before ? before.indexOf(me) + 1 - place : 0
  const lead = `${won ? 'Victoria' : 'Derrota'} ${cover.home === me ? 'en casa' : 'a domicilio'} contra ${theirs} en ${inTurns(turns)}. ${
    moved > 0 ? `Sube ${moved} ${moved === 1 ? 'puesto' : 'puestos'} y queda` : moved < 0 ? `Baja ${-moved} ${moved === -1 ? 'puesto' : 'puestos'} y queda` : before ? 'Se mantiene' : 'Arranca la temporada'} en el ${place}.º lugar.`

  const others = results.filter((fixture) => fixture !== cover)
  let surprise: HeraldEdition['surprise']
  const upset = before && [...results]
    .map((fixture) => ({ fixture, gap: before.indexOf(fixture.result!.winner) - before.indexOf(loserOf(fixture)) }))
    .sort((a, b) => b.gap - a.gap)[0]
  if (upset && upset.gap >= UPSET_GAP) {
    const winner = upset.fixture.result!.winner
    surprise = {
      fixture: upset.fixture, title: 'La sorpresa del día',
      text: winner === me
        ? `La sorpresa eres tú: ${mine}, desde el ${before.indexOf(me) + 1}.º puesto, tumba a ${theirs}, que iba en el ${before.indexOf(rival) + 1}.º.`
        : `Desde el ${before.indexOf(winner) + 1}.º puesto, victoria de ${name(winner)} ante ${name(loserOf(upset.fixture))}, que iba en el ${before.indexOf(loserOf(upset.fixture)) + 1}.º. Nadie la había visto venir.`,
    }
  } else {
    const rout = [...others].sort((a, b) => fixtureMargin(b, b.result!.winner) - fixtureMargin(a, a.result!.winner))[0]
    if (rout) surprise = {
      fixture: rout, title: 'El resultado del día',
      text: `La victoria más clara de la jornada: ${name(rout.result!.winner)} ante ${name(loserOf(rout))}, en ${inTurns(rout.result!.turns)}.`,
    }
  }

  const briefs: string[] = []
  const leader = now[0]!
  if (before && before[0] !== leader) briefs.push(`Cambio en lo más alto: el primer puesto pasa de ${name(before[0]!)} a ${name(leader)}.`)
  else briefs.push(`Primer puesto para ${name(leader)}.`)
  const table = standings(asOf(season, round))
  const streak = table.find((row) => row.form.length >= 4 && row.form.every((mark) => mark === 'W'))
  if (streak && streak.team !== leader) briefs.push(`En racha: ${streak.form.length} victorias seguidas de ${name(streak.team)}.`)
  const quick = [...others].sort((a, b) => a.result!.turns - b.result!.turns)[0]
  // Si ya es «el resultado del día», contarlo otra vez sobra.
  if (quick && quick !== surprise?.fixture) briefs.push(`El partido más corto: ${name(quick.result!.winner)} ante ${name(loserOf(quick))}, en ${inTurns(quick.result!.turns)}.`)

  return { round, headline, lead, cover, surprise, briefs, results }
}

/**
 * Lo que dice de ti tu próximo rival. Solo en el último número y mientras
 * quede liga: en uno atrasado ese partido ya se habría jugado.
 */
export const rivalWords = (season: LeagueSeason, name: TeamName): { readonly rival: string; readonly text: string } | undefined => {
  const next = playerFixture(season)
  const table = standings(season)
  const mine = table.findIndex((row) => row.team === season.playerTeam)
  const me = table[mine]
  if (!next || !me || me.played === 0) return undefined
  const rival = next.home === season.playerTeam ? next.away : next.home
  const theirs = table.findIndex((row) => row.team === rival)
  const team = name(season.playerTeam)
  const lastThree = me.form.slice(-3)
  const options = lastThree.length === 3 && lastThree.every((mark) => mark === 'W')
    ? [`Tres victorias seguidas de ${team}. Alguien tenía que pararlo, y me ha tocado a mí.`, `Todo el mundo habla de ${team}. Mañana hablarán de otra cosa.`]
    : lastThree.length === 3 && lastThree.every((mark) => mark === 'L')
      ? [`Con ${team} no me confío: quien ya no tiene nada que perder pelea mejor.`, `He visto caer a ${team} tres veces. No pienso ser quien le devuelva la alegría.`]
      : mine < theirs
        ? [`${team} va por delante en la tabla. En la mesa eso no vale nada.`, `Me gusta mirar hacia arriba: así se ve mejor dónde golpear.`, `He estudiado cómo juega ${team}. Ya veréis.`]
        : [`Respeto a ${team}, pero yo voy por delante, y no es casualidad.`, `${team} querrá mi puesto. Que venga a buscarlo.`, `Un partido más. Aunque de ${team} no me fío del todo.`]
  return { rival, text: pick(options, season, season.round + 101) }
}
