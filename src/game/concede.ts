import type { MatchState, PlayerId } from './types'

/** Antes de este turno no hay partida que dar por perdida: solo prisa. */
export const HONOR_TURN = 8

/**
 * I12 · ¿Se puede rendir con honor? Hace falta haber peleado (turno 8) e ir
 * perdiendo de verdad: con la mitad o menos de la Vida y por detrás del rival.
 * Sin esas tres condiciones, empezar y rendirse una y otra vez sería la forma
 * más rápida de juntar Esquirlas.
 */
export const canConcedeWithHonor = (state: MatchState, playerId: PlayerId, startingHealth: number): boolean => {
  const rival: PlayerId = playerId === 'player' ? 'ai' : 'player'
  const own = state.players[playerId].nexusHealth
  return !state.winner && state.practiceTurn === undefined && state.turn >= HONOR_TURN
    && own * 2 <= startingHealth && own < state.players[rival].nexusHealth
}

/** Cierra la partida como derrota de quien se rinde. Los Nexos se quedan como estaban. */
export const concede = (state: MatchState, playerId: PlayerId): MatchState =>
  state.winner ? state : { ...state, phase: 'finished', winner: playerId === 'player' ? 'ai' : 'player', concededBy: playerId }
