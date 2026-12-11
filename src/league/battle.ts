import type { MatchState } from '../game'
import { standings, tieScore, type LeagueResult, type LeagueSeason } from './league'

/**
 * Partido de liga jugado de verdad: el jugador ocupa siempre el asiento
 * «player» del motor, sea local o visitante en el calendario. Esto traduce el
 * final de la batalla al resultado del calendario (quién es local importa
 * para la diferencia de Nexo).
 */
export interface LeagueMatchUp {
  readonly home: string
  readonly away: string
  readonly label: string
}

/** Marca que se guarda en la partida para reconocerla como la de esta jornada. */
export const leagueMatchKey = (seasonId: string, matchUp: LeagueMatchUp): string =>
  `${seasonId}|${matchUp.label}|${matchUp.home}|${matchUp.away}`

export const playerLeagueResult = (matchUp: LeagueMatchUp, playerTeam: string, start: Pick<MatchState, 'players'>, end: MatchState): LeagueResult => {
  const playerHome = matchUp.home === playerTeam
  const rival = playerHome ? matchUp.away : matchUp.home
  const playerLost = Math.max(0, start.players.player.nexusHealth - end.players.player.nexusHealth)
  const rivalLost = Math.max(0, start.players.ai.nexusHealth - end.players.ai.nexusHealth)
  const playerWon = end.winner ? end.winner === 'player' : end.players.player.nexusHealth >= end.players.ai.nexusHealth
  return {
    winner: playerWon ? playerTeam : rival,
    turns: end.turn,
    homeLost: playerHome ? playerLost : rivalLost,
    awayLost: playerHome ? rivalLost : playerLost,
    simulated: false,
  }
}

type LeagueStamped = MatchState & {
  readonly leaguePreparation?: string
  /** Vida de Nexo de cada asiento al empezar: para la diferencia de Nexo. */
  readonly leagueStart?: { readonly player: number; readonly ai: number }
}

export const leagueMatchIsPrepared = (match: MatchState | undefined, key: string): boolean =>
  (match as LeagueStamped | undefined)?.leaguePreparation === key

export const isLeagueStamped = (match: MatchState | undefined): boolean =>
  Boolean((match as LeagueStamped | undefined)?.leaguePreparation)

/** La marca viaja con el guardado: recargar la página no empieza otra partida. */
export const prepareLeagueMatch = (match: MatchState, key: string): MatchState => {
  const stamped: LeagueStamped = {
    ...match,
    leaguePreparation: key,
    leagueStart: { player: match.players.player.nexusHealth, ai: match.players.ai.nexusHealth },
  }
  return stamped
}

/** Vida de salida guardada en la partida (o la actual si faltara la marca). */
export const leagueStartOf = (match: MatchState): Pick<MatchState, 'players'> => {
  const start = (match as LeagueStamped).leagueStart
  if (!start) return match
  return { players: { ...match.players, player: { ...match.players.player, nexusHealth: start.player }, ai: { ...match.players.ai, nexusHealth: start.ai } } }
}

/**
 * Línea para el diálogo de final de partido: cómo queda el jugador tras
 * anotar el resultado. En liga, puesto y puntos; en copa, el cruce.
 */
export const leagueStandingNote = (season: LeagueSeason | undefined): string | undefined => {
  if (!season) return undefined
  const table = standings(season)
  const index = table.findIndex((row) => row.team === season.playerTeam)
  const row = table[index]
  if (season.phase === 'league' && row) return `Liga: vas ${index + 1}.º con ${row.points} puntos`
  const tie = [...season.cup].reverse().find((entry) => entry.a === season.playerTeam || entry.b === season.playerTeam)
  if (!tie) return row ? `Liga terminada: acabaste ${index + 1}.º, fuera de la copa` : undefined
  const [a, b] = tieScore(tie)
  const mine = tie.a === season.playerTeam ? a : b
  const theirs = tie.a === season.playerTeam ? b : a
  const stage = tie.stage === 'quarter' ? 'cuartos' : tie.stage === 'semi' ? 'semifinal' : 'final'
  if (season.champion === season.playerTeam) return '¡Campeón de la Copa del Nexo!'
  if (tie.winner) return tie.winner === season.playerTeam ? `Copa: pasas la ${stage} ${mine} – ${theirs}` : `Copa: caes en ${stage} ${mine} – ${theirs}`
  return `Copa, ${stage}: vas ${mine} – ${theirs}`
}
