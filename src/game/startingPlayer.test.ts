import { describe, expect, it } from 'vitest'
import { applyAction, chooseNextAiAction, createMatch, mulliganOpeningHand, STARTER_DECKS, type MatchState } from '.'
import { canTakeMulligan } from './engine'
import { tidePhase } from './marea'

const open = (startingPlayer: 'player' | 'ai') => createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 2024, { startingPlayer })

describe('quién abre la partida', () => {
  it('sin decirlo empieza el jugador, y se puede dar el primer turno al otro', () => {
    expect(createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 2024).activePlayer).toBe('player')
    expect(open('ai').activePlayer).toBe('ai')
    // Lo demás no cambia: mismas manos, mismo campo.
    expect({ ...open('ai'), activePlayer: 'player' }).toEqual(open('player'))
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
