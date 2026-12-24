import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, applyAction, chooseNextAiAction, createMatch, STARTER_DECKS } from '../game'
import { field, unit } from '../game/cardTestKit'
import type { MatchTape, TapeMove } from '../game/tape'
import { findCombos } from './matchCombos'

const run = <T,>(work: Generator<void, T>): T => {
  let step = work.next()
  while (!step.done) step = work.next()
  return step.value
}

describe('cuaderno de combinaciones', () => {
  it('no cuenta dos ataques que no tienen nada que ver', () => {
    const opening = field({ faction: 'tercios', board: [
      unit('a', 'coselete', 'player', 1, 1, { attackModifier: 6 }), unit('b', 'piquero-de-flandes', 'player', 5, 1, { attackModifier: 6 }),
      unit('x', 'coselete', 'ai', 1, 0), unit('y', 'coselete', 'ai', 5, 0),
    ] })
    const moves: TapeMove[] = [
      { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'x' },
      { type: 'attack-piece', playerId: 'player', attackerId: 'b', defenderId: 'y' },
    ]
    expect(run(findCombos({ opening, moves }, 'player'))).toEqual([])
  })

  it('cuenta al que ablanda y al que remata', () => {
    const opening = field({ faction: 'tercios', board: [
      unit('a', 'coselete', 'player', 1, 1, { attackModifier: 1, currentHealth: 20 }), unit('b', 'piquero-de-flandes', 'player', 0, 0, { attackModifier: 9 }),
      unit('x', 'coselete', 'ai', 1, 0, { currentHealth: 14 }),
    ] })
    const combos = run(findCombos({ opening, moves: [
      { type: 'attack-piece', playerId: 'player', attackerId: 'a', defenderId: 'x' },
      { type: 'attack-piece', playerId: 'player', attackerId: 'b', defenderId: 'x' },
    ] }, 'player'))
    expect(combos).toHaveLength(1)
    expect([...combos[0]!.cards].sort()).toEqual(['coselete', 'piquero-de-flandes'])
    expect(combos[0]!.damage).toBe(14)
    expect(combos[0]!.kills).toBe(1)
  })

  it('en partidas de verdad salen pocas y con cartas que existen', () => {
    for (const [mine, theirs] of [[0, 3], [16, 17]] as const) {
      const opening = createMatch(STARTER_DECKS[mine]!, STARTER_DECKS[theirs]!, 31)
      const moves: TapeMove[] = []
      let state = opening
      let skipped = new Set<string>()
      while (state.turn < 24 && !state.winner) {
        const me = state.activePlayer
        const action = chooseNextAiAction(state, skipped, 'easy', me)
        const result = applyAction({ ...state, animations: [] }, action)
        if (!result.ok) {
          if (action.type !== 'play-card' && action.type !== 'play-resource') break
          skipped.add(action.cardInstanceId)
          continue
        }
        moves.push(action)
        state = result.state
        if (state.activePlayer !== me) skipped = new Set()
      }
      const combos = run(findCombos({ opening, moves } satisfies MatchTape, 'player'))
      expect(combos.length).toBeLessThanOrEqual(6)
      for (const { cards } of combos) {
        expect(new Set(cards).size).toBe(cards.length)
        expect(cards.length).toBeGreaterThanOrEqual(2)
        expect(cards.every((id) => CARD_BY_ID[id])).toBe(true)
      }
    }
  })
})
