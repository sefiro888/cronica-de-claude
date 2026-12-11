import type { MatchState } from '../game'
import type { LeagueResult } from './league'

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
