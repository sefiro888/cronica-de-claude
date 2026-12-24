import { describe, expect, it } from 'vitest'
import { chooseNextAiAction, isAsked } from './ai'
import { act, field, get, unit } from './cardTestKit'
import type { BoardDecision, MatchState } from './types'

/**
 * Una carta suya puede pedirle elegir en tu turno. La IA contestaba «fin de
 * turno», que no se admite, y la partida se quedaba esperándola para siempre.
 */
const asked = (): MatchState => {
  const decision: BoardDecision = { id: 'decision-1', owner: 'ai', sourceCardId: 'corsarios-taberna-del-sin-puerto', kind: 'ally',
    remaining: 1, optional: false, reason: 'ally-heal', amount: 1, chosenIds: [] }
  return field({ faction: 'fury', board: [unit('herida', 'oso-otso', 'ai', 3, 2, { currentHealth: 1 })], state: { pendingDecisions: [decision] } })
}

describe('la IA contesta aunque no sea su turno', () => {
  for (const level of ['easy', 'normal', 'hard'] as const) it(`en ${level}`, () => {
    const state = asked()
    expect([state.activePlayer, isAsked(state, 'ai'), isAsked(state, 'player')]).toEqual(['player', true, false])
    const next = act(state, chooseNextAiAction(state, new Set(), level, 'ai'))
    expect([next.pendingDecisions?.length ?? 0, get(next, 'herida').currentHealth, next.activePlayer]).toEqual([0, 2, 'player'])
  })
})
