import { describe, expect, it } from 'vitest'
import { STARTER_DECKS, applyAction, chooseNextAiAction, createMatch, type MatchState } from '../game'
import type { MatchTape, TapeMove } from '../game/tape'
import { alternativeFor, nextDraws, reviewMatch } from './matchReview'

const run = <T,>(work: Generator<void, T>): T => {
  let step = work.next()
  while (!step.done) step = work.next()
  return step.value
}

const play = (turns: number): { readonly tape: MatchTape; readonly end: MatchState } => {
  const opening = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[3]!, 77, { playerNexusHealth: 14, aiNexusHealth: 14 })
  const moves: TapeMove[] = []
  let state = opening
  let skipped = new Set<string>()
  while (state.turn < turns && !state.winner) {
    const me = state.activePlayer
    const action = chooseNextAiAction(state, skipped, 'normal', me, { maxSimulations: 12 })
    const result = applyAction({ ...state, animations: [] }, action)
    if (!result.ok) {
      if (action.type === 'play-card' || action.type === 'play-resource') { skipped.add(action.cardInstanceId); continue }
      throw new Error('la partida de prueba se atasca')
    }
    moves.push(action)
    state = result.state
    if (state.activePlayer !== me) skipped = new Set()
  }
  return { tape: { opening, moves }, end: state }
}

describe('repaso de la partida', () => {
  const { tape, end } = play(26)
  const review = run(reviewMatch(tape))

  it('ofrece mis turnos, con la mesa tal como estaba', () => {
    expect(review.turns.length).toBeGreaterThan(5)
    expect(review.turns.every(({ state, turn }) => state.activePlayer === 'player' && state.turn === turn && !state.winner)).toBe(true)
    expect(new Set(review.turns.map(({ turn }) => turn)).size).toBe(review.turns.length)
  })

  it('elige como mucho tres momentos, en orden y de turnos distintos', () => {
    expect(review.moments.length).toBeGreaterThan(0)
    expect(review.moments.length).toBeLessThanOrEqual(3)
    const turns = review.moments.map(({ turn }) => turn)
    expect(turns).toEqual([...new Set(turns)].sort((a, b) => a - b))
    for (const { answer, turn, text } of review.moments) {
      expect(text).not.toBe('')
      if (answer) expect(answer.turn).toBeLessThanOrEqual(turn)
    }
  })

  it('una alternativa solo se cuenta si acababa mejor', () => {
    for (const moment of review.moments) {
      const other = run(alternativeFor(moment))
      if (other) { expect(other.gain).toBeGreaterThan(0); expect(other.steps.length).toBeGreaterThan(0) }
    }
  })

  it('las siguientes cartas son las del mazo, en orden de robo', () => {
    expect(nextDraws(end, 'player').map(({ instanceId }) => instanceId)).toEqual(end.players.player.deck.slice(0, 5).map(({ instanceId }) => instanceId))
  })
})
