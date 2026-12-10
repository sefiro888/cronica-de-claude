import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../../game/decks'
import { createMatch } from '../../game/engine'
import type { MatchState } from '../../game/types'
import { defeatAdvice } from './defeatAdvice'

const lost = (patch: Partial<MatchState> = {}): MatchState => ({ ...createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 9), winner: 'ai', turn: 20, ...patch })

describe('consejo concreto al perder', () => {
  it('no aconseja en una victoria', () => {
    expect(defeatAdvice(lost({ winner: 'player' }), 'player', [])).toBeUndefined()
  })

  it('señala un golpe final enorme', () => {
    expect(defeatAdvice(lost(), 'player', [{ turn: 18, player: 14, ai: 20 }, { turn: 19, player: 0, ai: 20 }])).toMatch(/Perdiste 14 de Vida/)
  })

  it('nombra la carta rival que decidió la partida', () => {
    const match = lost({ contributions: { x: { instanceId: 'x', cardId: 'dragon-caldera', owner: 'ai', damage: 12, kills: 2, lifeGained: 0, support: 0 } } })
    expect(defeatAdvice(match, 'player', [])).toMatch(/Dragón de la Caldera decidió la partida/)
  })

  it('avisa de una derrota rápida', () => {
    expect(defeatAdvice(lost({ turn: 8 }), 'player', [])).toMatch(/muy pronto/)
  })
})
