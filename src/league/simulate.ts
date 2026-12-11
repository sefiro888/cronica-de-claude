import { STARTER_DECKS, createMatch, runAiTurn, type MatchState } from '../game'
import { boardLayoutForScenario, resolveScenario } from '../battle/scenarioForFaction'
import type { LeagueResult } from './league'

/**
 * Partido de liga o de copa entre dos IA, sin tablero ni animaciones: la
 * misma IA juega los dos bandos (como el banco de equilibrio), así que el
 * resultado lo decide el mazo y la suerte del robo, no un bando mejor
 * programado. El local ocupa el asiento «player» y pone su escenario.
 *
 * Nunca hay empate: si la partida se atasca o pasa del tope de turnos, gana
 * quien conserva más Vida de Nexo, y a igualdad, el local.
 */
export const MAX_HALF_TURNS = 400

export const leagueMatch = (home: string, away: string, seed: number): MatchState => {
  const homeDeck = STARTER_DECKS.find((deck) => deck.id === home)
  const awayDeck = STARTER_DECKS.find((deck) => deck.id === away)
  if (!homeDeck || !awayDeck) throw new Error(`Mazo de liga desconocido: ${!homeDeck ? home : away}`)
  return createMatch(homeDeck, awayDeck, seed, { boardLayout: boardLayoutForScenario(resolveScenario('auto', homeDeck.faction)) })
}

/** Resultado de una partida ya terminada (o cortada), visto como liga. */
export const resultFromMatch = (home: string, away: string, start: MatchState, end: MatchState, simulated: boolean): LeagueResult => {
  const homeLeft = end.players.player.nexusHealth
  const awayLeft = end.players.ai.nexusHealth
  const winnerSeat = end.winner ?? (awayLeft > homeLeft ? 'ai' : 'player')
  return {
    winner: winnerSeat === 'player' ? home : away,
    turns: end.turn,
    homeLost: Math.max(0, start.players.player.nexusHealth - homeLeft),
    awayLost: Math.max(0, start.players.ai.nexusHealth - awayLeft),
    simulated,
  }
}

export const simulateLeagueMatch = (home: string, away: string, seed: number): LeagueResult => {
  const start = leagueMatch(home, away, seed)
  let state = start
  for (let half = 0; half < MAX_HALF_TURNS && !state.winner; half += 1) {
    const before = state
    state = runAiTurn(state, state.activePlayer)
    if (state === before) break
  }
  return resultFromMatch(home, away, start, state, true)
}
