import { nextRandom } from '../game/random'

/**
 * Liga contra la IA (checklist 263, decisiones del propietario del 11 dic.):
 *
 * - Fase de liga: las 26 facciones, todos contra todos, a una vuelta
 *   (25 jornadas de 13 partidos). Victoria 3 puntos, derrota 0.
 * - Copa: los 8 primeros, cruces por sorteo, eliminación directa y cada
 *   cruce al mejor de 3 partidas.
 * - Si el jugador no se clasifica, la copa se juega simulada y la ve.
 *
 * Este módulo es lógica pura y determinista con la semilla: calendario,
 * resultados, clasificación y cuadro de la copa. No sabe jugar partidas; eso
 * lo hace `simulate.ts` (IA contra IA) o la batalla de verdad (el jugador).
 * Los equipos se identifican por el id de su mazo de facción.
 */

export interface LeagueResult {
  readonly winner: string
  /** Turnos que duró la partida. */
  readonly turns: number
  /** Vida de Nexo que perdió cada lado (para la diferencia de Nexo). */
  readonly homeLost: number
  readonly awayLost: number
  /** Jugada de verdad por el jugador o simulada IA contra IA. */
  readonly simulated: boolean
}

export interface LeagueFixture {
  readonly round: number
  readonly home: string
  readonly away: string
  readonly result?: LeagueResult
}

export type CupStage = 'quarter' | 'semi' | 'final'

export interface CupGame {
  readonly home: string
  readonly away: string
  readonly result?: LeagueResult
}

export interface CupTie {
  readonly id: string
  readonly stage: CupStage
  /** Posición en el cuadro: los ganadores de 0 y 1 se cruzan en la ronda siguiente. */
  readonly slot: number
  readonly a: string
  readonly b: string
  readonly games: readonly CupGame[]
  readonly winner?: string
}

export type LeaguePhase = 'league' | 'cup' | 'finished'

export interface LeagueSeason {
  readonly id: string
  readonly seed: number
  /** Mazo con el que juega el jugador: es su equipo. */
  readonly playerTeam: string
  readonly teams: readonly string[]
  readonly fixtures: readonly LeagueFixture[]
  /** Jornada en curso, desde 0. */
  readonly round: number
  readonly phase: LeaguePhase
  readonly cup: readonly CupTie[]
  readonly champion?: string
  /** Clasificación al acabar cada jornada, para las flechas de subida y bajada. */
  readonly positionsByRound: readonly (readonly string[])[]
}

export const WIN_POINTS = 3
export const CUP_TEAMS = 8
/** Partidas que hay que ganar para pasar un cruce (al mejor de 3). */
export const CUP_WINS_NEEDED = 2

/** Baraja determinista (Fisher–Yates) con el generador del motor. */
export const shuffled = <T,>(items: readonly T[], seed: number): T[] => {
  const list = [...items]
  let state = seed >>> 0 || 1
  for (let index = list.length - 1; index > 0; index -= 1) {
    const step = nextRandom(state)
    state = step.state
    const other = Math.floor(step.value * (index + 1))
    ;[list[index], list[other]] = [list[other]!, list[index]!]
  }
  return list
}

/**
 * Calendario de todos contra todos por el método del círculo: un equipo fijo
 * y el resto girando. Con un número par de equipos cada uno juega una vez por
 * jornada y todos se cruzan exactamente una vez. El local se alterna para que
 * nadie juegue siempre en casa (el local pone el escenario).
 */
export const roundRobin = (teams: readonly string[], seed: number): LeagueFixture[] => {
  const order = shuffled(teams, seed)
  if (order.length % 2 === 1) order.push('')
  const count = order.length
  const fixtures: LeagueFixture[] = []
  const rotating = order.slice(1)
  // Local: el que menos veces lo ha sido hasta ahora (a igualdad, alterna por
  // jornada). Así todos quedan con 12 o 13 partidos en casa.
  const homeGames = new Map<string, number>()
  for (let round = 0; round < count - 1; round += 1) {
    const lineup = [order[0]!, ...rotating]
    for (let pair = 0; pair < count / 2; pair += 1) {
      const a = lineup[pair]!
      const b = lineup[count - 1 - pair]!
      if (!a || !b) continue
      const ha = homeGames.get(a) ?? 0
      const hb = homeGames.get(b) ?? 0
      const aHome = ha !== hb ? ha < hb : (round + pair) % 2 === 0
      const home = aHome ? a : b
      homeGames.set(home, (homeGames.get(home) ?? 0) + 1)
      fixtures.push({ round, home, away: aHome ? b : a })
    }
    rotating.unshift(rotating.pop()!)
  }
  return fixtures
}

export const roundCount = (season: Pick<LeagueSeason, 'teams'>): number =>
  season.teams.length % 2 === 0 ? season.teams.length - 1 : season.teams.length

export const createSeason = (teams: readonly string[], playerTeam: string, seed: number): LeagueSeason => {
  if (!teams.includes(playerTeam)) throw new Error('El equipo del jugador tiene que estar en la liga.')
  if (new Set(teams).size !== teams.length) throw new Error('Hay equipos repetidos en la liga.')
  return {
    id: `liga-${seed}`,
    seed,
    playerTeam,
    teams: [...teams],
    fixtures: roundRobin(teams, seed),
    round: 0,
    phase: 'league',
    cup: [],
    positionsByRound: [],
  }
}

// ── Clasificación ────────────────────────────────────────────────────────────

export interface StandingRow {
  readonly team: string
  readonly played: number
  readonly won: number
  readonly lost: number
  readonly points: number
  /** Vida quitada a los rivales menos Vida perdida. */
  readonly nexusDiff: number
  /** Turnos de media de las victorias (menos es mejor); Infinity sin victorias. */
  readonly winTurns: number
  /** Últimos cinco resultados, del más antiguo al más reciente. */
  readonly form: readonly ('W' | 'L')[]
}

const playedFixtures = (season: LeagueSeason) => season.fixtures.filter((fixture) => fixture.result)

export const standings = (season: LeagueSeason): StandingRow[] => {
  const rows = new Map(season.teams.map((team) => [team, { team, played: 0, won: 0, lost: 0, points: 0, nexusDiff: 0, turnsSum: 0, form: [] as ('W' | 'L')[] }]))
  const fixtures = [...playedFixtures(season)].sort((a, b) => a.round - b.round)
  for (const fixture of fixtures) {
    const result = fixture.result!
    for (const side of ['home', 'away'] as const) {
      const row = rows.get(fixture[side])
      if (!row) continue
      const won = result.winner === fixture[side]
      row.played += 1
      row.won += won ? 1 : 0
      row.lost += won ? 0 : 1
      row.points += won ? WIN_POINTS : 0
      row.nexusDiff += side === 'home' ? result.awayLost - result.homeLost : result.homeLost - result.awayLost
      if (won) row.turnsSum += result.turns
      row.form.push(won ? 'W' : 'L')
    }
  }
  const headToHead = (a: string, b: string): number => {
    const match = fixtures.find((fixture) => (fixture.home === a && fixture.away === b) || (fixture.home === b && fixture.away === a))
    if (!match?.result) return 0
    return match.result.winner === a ? -1 : 1
  }
  const list = [...rows.values()].map((row) => ({
    team: row.team, played: row.played, won: row.won, lost: row.lost, points: row.points, nexusDiff: row.nexusDiff,
    winTurns: row.won ? row.turnsSum / row.won : Infinity, form: row.form.slice(-5),
  }))
  // Desempates, en este orden: puntos, enfrentamiento directo (solo si el
  // empate es entre dos), diferencia de Nexo, victoria más rápida y, al final,
  // el orden del sorteo de la temporada para que nunca quede indefinido.
  const drawOrder = new Map(shuffled(season.teams, season.seed ^ 0x5eed).map((team, index) => [team, index]))
  return list.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points
    const tied = list.filter((row) => row.points === a.points)
    if (tied.length === 2) {
      const direct = headToHead(a.team, b.team)
      if (direct !== 0) return direct
    }
    if (b.nexusDiff !== a.nexusDiff) return b.nexusDiff - a.nexusDiff
    if (a.winTurns !== b.winTurns) return a.winTurns - b.winTurns
    return drawOrder.get(a.team)! - drawOrder.get(b.team)!
  })
}

/** Puestos que ha subido (+) o bajado (−) un equipo desde la jornada anterior. */
export const positionChange = (season: LeagueSeason, team: string): number => {
  const history = season.positionsByRound
  if (history.length < 2) return 0
  const before = history[history.length - 2]!.indexOf(team)
  const now = history[history.length - 1]!.indexOf(team)
  return before < 0 || now < 0 ? 0 : before - now
}

// ── Jornadas ─────────────────────────────────────────────────────────────────

export const roundFixtures = (season: LeagueSeason, round = season.round): LeagueFixture[] =>
  season.fixtures.filter((fixture) => fixture.round === round)

/** El partido del jugador en la jornada en curso (o el cruce de copa pendiente). */
export const playerFixture = (season: LeagueSeason): LeagueFixture | undefined =>
  season.phase === 'league'
    ? roundFixtures(season).find((fixture) => !fixture.result && (fixture.home === season.playerTeam || fixture.away === season.playerTeam))
    : undefined

const sameFixture = (a: LeagueFixture, b: Pick<LeagueFixture, 'home' | 'away' | 'round'>) =>
  a.round === b.round && a.home === b.home && a.away === b.away

/** Anota el resultado de un partido de liga y, si la jornada está completa, avanza. */
export const recordLeagueResult = (
  season: LeagueSeason,
  fixture: Pick<LeagueFixture, 'home' | 'away' | 'round'>,
  result: LeagueResult,
): LeagueSeason => {
  if (season.phase !== 'league') return season
  const target = season.fixtures.find((entry) => sameFixture(entry, fixture))
  if (!target || target.result) return season
  if (result.winner !== target.home && result.winner !== target.away) throw new Error('El ganador no juega este partido.')
  const next: LeagueSeason = { ...season, fixtures: season.fixtures.map((entry) => (entry === target ? { ...entry, result } : entry)) }
  return advanceRound(next)
}

const advanceRound = (season: LeagueSeason): LeagueSeason => {
  if (roundFixtures(season).some((fixture) => !fixture.result)) return season
  const positions = [...season.positionsByRound, standings(season).map((row) => row.team)]
  const round = season.round + 1
  if (round < roundCount(season)) return { ...season, round, positionsByRound: positions }
  return drawCup({ ...season, round, positionsByRound: positions })
}

// ── Copa ─────────────────────────────────────────────────────────────────────

/** Los 8 primeros pasan; los cruces de cuartos se sortean (decisión del propietario). */
export const drawCup = (season: LeagueSeason): LeagueSeason => {
  const qualified = standings(season).slice(0, CUP_TEAMS).map((row) => row.team)
  const drawn = shuffled(qualified, season.seed ^ 0xc0b)
  const cup: CupTie[] = []
  for (let slot = 0; slot < drawn.length / 2; slot += 1) {
    cup.push(newTie('quarter', slot, drawn[slot * 2]!, drawn[slot * 2 + 1]!))
  }
  return { ...season, phase: 'cup', cup }
}

const newTie = (stage: CupStage, slot: number, a: string, b: string): CupTie => ({
  id: `${stage}-${slot}`, stage, slot, a, b, games: [{ home: a, away: b }],
})

export const qualifiedForCup = (season: LeagueSeason): readonly string[] => [...new Set(season.cup.filter((tie) => tie.stage === 'quarter').flatMap((tie) => [tie.a, tie.b]))]

/** Cruce de copa que aún no tiene ganador, empezando por los de la ronda más temprana. */
export const pendingTies = (season: LeagueSeason): CupTie[] => season.cup.filter((tie) => !tie.winner)

/** La partida que toca dentro de un cruce: siempre la última, que no tiene resultado. */
export const nextCupGame = (tie: CupTie): CupGame | undefined => tie.games.find((game) => !game.result)

const winsOf = (tie: CupTie, team: string) => tie.games.filter((game) => game.result?.winner === team).length

/**
 * Anota una partida de un cruce. Al mejor de 3: quien llega a 2 victorias
 * pasa; si no, se añade la siguiente partida alternando el local. Cuando toda
 * una ronda tiene ganadores, se monta la siguiente con los ganadores en el
 * orden del cuadro.
 */
export const recordCupResult = (season: LeagueSeason, tieId: string, result: LeagueResult): LeagueSeason => {
  if (season.phase !== 'cup') return season
  const tie = season.cup.find((entry) => entry.id === tieId)
  const game = tie && nextCupGame(tie)
  if (!tie || tie.winner || !game) return season
  if (result.winner !== tie.a && result.winner !== tie.b) throw new Error('El ganador no juega este cruce.')
  const games = tie.games.map((entry) => (entry === game ? { ...entry, result } : entry))
  let updated: CupTie = { ...tie, games }
  const winner = [tie.a, tie.b].find((team) => winsOf(updated, team) >= CUP_WINS_NEEDED)
  if (winner) updated = { ...updated, winner }
  else {
    const last = games[games.length - 1]!
    updated = { ...updated, games: [...games, { home: last.away, away: last.home }] }
  }
  const cup = season.cup.map((entry) => (entry === tie ? updated : entry))
  return advanceCup({ ...season, cup })
}

const NEXT_STAGE: Readonly<Record<CupStage, CupStage | undefined>> = { quarter: 'semi', semi: 'final', final: undefined }

const advanceCup = (season: LeagueSeason): LeagueSeason => {
  const stages: CupStage[] = ['quarter', 'semi', 'final']
  for (const stage of stages) {
    const ties = season.cup.filter((tie) => tie.stage === stage)
    if (ties.length === 0 || ties.some((tie) => !tie.winner)) return season
    const following = NEXT_STAGE[stage]
    if (!following) return { ...season, phase: 'finished', champion: ties[0]!.winner }
    if (season.cup.some((tie) => tie.stage === following)) continue
    const ordered = [...ties].sort((a, b) => a.slot - b.slot)
    const next: CupTie[] = []
    for (let slot = 0; slot < ordered.length / 2; slot += 1) {
      next.push(newTie(following, slot, ordered[slot * 2]!.winner!, ordered[slot * 2 + 1]!.winner!))
    }
    return { ...season, cup: [...season.cup, ...next] }
  }
  return season
}

/** ¿Sigue vivo el jugador? En liga siempre; en copa, si está en un cruce sin decidir. */
export const playerTie = (season: LeagueSeason): CupTie | undefined =>
  season.phase === 'cup' ? pendingTies(season).find((tie) => tie.a === season.playerTeam || tie.b === season.playerTeam) : undefined

/** Cuántas victorias lleva cada equipo de un cruce: para pintar «1 – 0». */
export const tieScore = (tie: CupTie): readonly [number, number] => [winsOf(tie, tie.a), winsOf(tie, tie.b)]

// ── Tu temporada ─────────────────────────────────────────────────────────────

/** Los partidos de liga de un equipo, por jornada. */
export const teamCalendar = (season: LeagueSeason, team: string): LeagueFixture[] =>
  season.fixtures.filter((fixture) => fixture.home === team || fixture.away === team).sort((a, b) => a.round - b.round)

/** Diferencia de Nexo de un partido visto por un equipo (positiva si quitó más de lo que perdió). */
export const fixtureMargin = (fixture: LeagueFixture, team: string): number => {
  if (!fixture.result) return 0
  const { homeLost, awayLost } = fixture.result
  return fixture.home === team ? awayLost - homeLost : homeLost - awayLost
}

export interface SeasonSummary {
  readonly played: number
  readonly won: number
  readonly lost: number
  readonly longestWinStreak: number
  /** La victoria con más diferencia de Nexo. */
  readonly bestWin?: { readonly rival: string; readonly margin: number; readonly round: number }
  /** Hasta dónde llegó en la copa: undefined si no entró. */
  readonly cupReach?: CupStage | 'champion'
}

export const seasonSummary = (season: LeagueSeason, team: string): SeasonSummary => {
  const played = teamCalendar(season, team).filter((fixture) => fixture.result)
  let streak = 0
  let longest = 0
  let bestWin: SeasonSummary['bestWin']
  for (const fixture of played) {
    const won = fixture.result!.winner === team
    streak = won ? streak + 1 : 0
    longest = Math.max(longest, streak)
    const margin = fixtureMargin(fixture, team)
    if (won && (!bestWin || margin > bestWin.margin)) {
      bestWin = { rival: fixture.home === team ? fixture.away : fixture.home, margin, round: fixture.round }
    }
  }
  const ties = season.cup.filter((tie) => tie.a === team || tie.b === team)
  const order: CupStage[] = ['quarter', 'semi', 'final']
  const furthest = ties.map((tie) => tie.stage).sort((a, b) => order.indexOf(b) - order.indexOf(a))[0]
  const won = played.filter((fixture) => fixture.result!.winner === team).length
  return {
    played: played.length,
    won,
    lost: played.length - won,
    longestWinStreak: longest,
    bestWin,
    cupReach: season.champion === team ? 'champion' : furthest,
  }
}
