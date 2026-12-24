import { describe, expect, it } from 'vitest'
import { applyAction, chooseNextAiAction, createMatch, mulliganOpeningHand, STARTER_DECKS, type MatchState } from '.'
import { canTakeMulligan, HEAD_START_TURNS } from './engine'
import { tidePhase } from './marea'

const open = (startingPlayer: 'player' | 'ai') => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 2024, { startingPlayer })

describe('quién abre la partida', () => {
  it('sin decirlo empieza el jugador, y se puede dar el primer turno al otro', () => {
    expect(createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 2024).activePlayer).toBe('player')
    expect(open('ai').activePlayer).toBe('ai')
    // La Esencia de más es siempre del segundo; lo demás no cambia: mismas manos, mismo campo.
    expect([open('player').players.ai.headStart, open('player').players.player.headStart]).toEqual([HEAD_START_TURNS, undefined])
    expect([open('ai').players.ai.headStart, open('ai').players.player.headStart]).toEqual([undefined, HEAD_START_TURNS])
    const alike = (state: MatchState) => {
      const { player, ai } = state.players
      return { ...state, activePlayer: 'player', players: { player: { ...player, headStart: 0 }, ai: { ...ai, headStart: 0 } } }
    }
    expect(alike(open('ai'))).toEqual(alike(open('player')))
  })

  it('el segundo sigue pudiendo cambiar su mano y los dos viven la misma ronda de marea', () => {
    let state: MatchState = open('ai')
    expect(applyAction(state, { type: 'end-turn', playerId: 'player' }).ok).toBe(false)
    const tide = tidePhase(state)
    state = applyAction(state, { type: 'end-turn', playerId: 'ai' }).state
    expect(state.activePlayer).toBe('player')
    expect(tidePhase(state)).toBe(tide)
    expect(canTakeMulligan(state, 'player')).toBe(true)
    expect(mulliganOpeningHand(state, 'player', [state.players.player.hand[0]!.instanceId]).ok).toBe(true)
  })

  it('una partida abierta por el otro lado se juega sin tropiezos', () => {
    let state: MatchState = open('ai')
    for (let step = 0; step < 160 && !state.winner; step += 1) {
      const result = applyAction(state, chooseNextAiAction(state, new Set(), 'easy', state.activePlayer))
      expect(result.error).toBeUndefined()
      state = { ...result.state, animations: [] }
    }
    expect(state.turn).toBeGreaterThan(8)
  })
})
