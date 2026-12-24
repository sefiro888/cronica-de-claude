import { describe, expect, it } from 'vitest'
import { STARTER_DECKS, applyAction, chooseNextAiAction, createMatch, mulliganOpeningHand } from '.'
import { playTape, tapeEnd, type TapeMove } from './tape'
import type { MatchState } from './types'

const quiet = (state: MatchState): MatchState => ({ ...state, animations: [] })

/** Una partida entera de la IA contra sí misma, con cambio de mano inicial incluido. */
const recorded = (first: number, second: number, seed: number) => {
  const opening = createMatch(STARTER_DECKS[first]!, STARTER_DECKS[second]!, seed, { playerNexusHealth: 14, aiNexusHealth: 14 })
  const moves: TapeMove[] = []
  const ids = opening.players.player.hand.slice(0, 3).map(({ instanceId }) => instanceId)
  const start = mulliganOpeningHand(opening, 'player', ids)
  expect(start.ok).toBe(true)
  moves.push({ type: 'mulligan', playerId: 'player', ids })
  let state = quiet(start.state)
  let skipped = new Set<string>()
  for (let step = 0; step < 1500 && !state.winner; step += 1) {
    const me = state.activePlayer
    const action = chooseNextAiAction(state, skipped, 'normal', me, { maxSimulations: 16 })
    const result = applyAction(state, action)
    if (!result.ok) {
      if (action.type !== 'play-card' && action.type !== 'play-resource') throw new Error(`${action.type}: ${result.error?.message}`)
      skipped.add(action.cardInstanceId)
      continue
    }
    moves.push(action)
    state = quiet(result.state)
    if (state.activePlayer !== me) skipped = new Set()
  }
  return { opening, moves, final: state }
}

describe('F97 · la cinta de una partida', () => {
  it.each([[0, 1, 41], [6, 12, 977], [20, 27, 5150]])('mazos %i y %i: se repite idéntica hasta el final', (first, second, seed) => {
    const { opening, moves, final } = recorded(first, second, seed)
    expect(final.winner).toBeDefined()
    // Ida y vuelta por JSON: es como viaja dentro del registro descargado.
    const tape = JSON.parse(JSON.stringify({ opening, moves })) as { opening: MatchState; moves: TapeMove[] }
    const end = tapeEnd(tape)
    expect(end.played).toBe(moves.length)
    expect(JSON.parse(JSON.stringify(end.state))).toEqual(JSON.parse(JSON.stringify(final)))
  })

  it('una jugada imposible detiene la repetición sin romper nada', () => {
    const opening = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 7)
    const steps = [...playTape({ opening, moves: [{ type: 'attack-nexus', playerId: 'player', attackerId: 'no-existe' }, { type: 'end-turn', playerId: 'player' }] })]
    expect(steps).toHaveLength(0)
  })
})
