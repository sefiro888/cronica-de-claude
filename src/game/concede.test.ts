import { describe, expect, it } from 'vitest'
import { defeatAdvice } from '../pages/battle/defeatAdvice'
import { canConcedeWithHonor, concede } from './concede'
import { createMatch, STARTER_DECKS } from './index'
import type { MatchState } from './types'

const at = (turn: number, own: number, foe: number): MatchState => {
  const state = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 3)
  return { ...state, turn, players: { player: { ...state.players.player, nexusHealth: own }, ai: { ...state.players.ai, nexusHealth: foe } } }
}

describe('rendirse con honor', () => {
  it('pide haber peleado, ir por la mitad de Vida y por detrás', () => {
    expect(canConcedeWithHonor(at(8, 17, 20), 'player', 35)).toBe(true)
    expect(canConcedeWithHonor(at(7, 17, 20), 'player', 35)).toBe(false)
    expect(canConcedeWithHonor(at(8, 18, 20), 'player', 35)).toBe(false)
    expect(canConcedeWithHonor(at(8, 10, 10), 'player', 35)).toBe(false)
    expect(canConcedeWithHonor({ ...at(8, 5, 20), practiceTurn: 4 }, 'player', 35)).toBe(false)
  })
  it('acaba en derrota, sin tocar los Nexos y siempre con consejo', () => {
    const end = concede(at(12, 9, 22), 'player')
    expect(end).toMatchObject({ winner: 'ai', phase: 'finished', concededBy: 'player' })
    expect(end.players.player.nexusHealth).toBe(9)
    expect(concede(end, 'ai')).toBe(end)
    expect(defeatAdvice(end, 'player', [])).toBeTruthy()
  })
})
