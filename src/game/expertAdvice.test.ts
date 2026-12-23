import { describe, expect, it } from 'vitest'
import { chooseNextAiAction } from './ai'
import { STARTER_DECKS } from './decks'
import { applyAction, createMatch } from './engine'
import { expertAdvice } from './expertAdvice'

const cell = ({ x, y }: { x: number; y: number }) => `${x},${y}`

describe('F24 · qué haría un experto', () => {
  it('nombra la jugada y da un motivo en cada decisión de una partida entera', () => {
    let state = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[3]!, 20261223)
    const plays = new Set<string>()
    for (let step = 0; step < 160 && !state.winner; step += 1) {
      const me = state.activePlayer
      const action = chooseNextAiAction(state, new Set(), 'normal', me)
      const advice = expertAdvice(state, action, me, cell)
      expect(advice.play.length).toBeGreaterThan(8)
      expect(advice.reason.length).toBeGreaterThan(8)
      expect(`${advice.play} ${advice.reason}`).not.toMatch(/undefined|NaN|-\d/)
      plays.add(action.type)
      const result = applyAction({ ...state, animations: [] }, action)
      state = result.ok ? result.state : applyAction({ ...state, animations: [] }, { type: 'end-turn', playerId: me }).state
    }
    expect(plays).toContain('attack-piece')
    expect(plays).toContain('move')
    expect(plays).toContain('play-card')
  }, 20_000)
})
