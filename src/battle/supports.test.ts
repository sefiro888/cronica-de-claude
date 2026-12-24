import { describe, expect, it } from 'vitest'
import { field, unit } from '../game/cardTestKit'
import { stabilizeFormation } from '../game'
import { supportMark, supportSummary, supportsOf } from './supports'

describe('quién ayuda a quién', () => {
  it('la Fragua da Vida y el hilo sale igual desde los dos lados', () => {
    const state = stabilizeFormation(field({ faction: 'kalevala', board: [
      unit('fragua', 'fragua-de-ilmarinen', 'player', 2, 6),
      unit('soldado', 'oso-forestal', 'player', 5, 5),
      unit('rival', 'oso-forestal', 'ai', 5, 3),
    ] }))
    const expected = [{ from: 'fragua', to: 'soldado', attack: 0, health: 1, guard: false, oath: false }]
    expect(supportsOf(state, 'soldado')).toEqual(expected)
    expect(supportsOf(state, 'fragua')).toEqual(expected)
    expect(supportsOf(state, 'rival')).toEqual([])
  })

  it('señalar algo que ya no está no enseña nada', () => {
    expect(supportsOf(field({ faction: 'plaga', board: [] }), 'nadie')).toEqual([])
  })

  it('quien ha jurado proteger se ve aunque no dé cifras', () => {
    const state = field({ faction: 'alba', board: [
      unit('escudo', 'ser-aldric-escudo-de-la-puerta', 'player', 3, 6, { oathTo: 'jurada' }),
      unit('jurada', 'lancero-voluntario', 'player', 4, 6),
    ] })
    const [support] = supportsOf(state, 'jurada')
    expect(support).toMatchObject({ from: 'escudo', to: 'jurada', oath: true })
    expect(supportMark(support!)).toContain('🛡')
    expect(supportSummary(supportsOf(state, 'jurada'), 'jurada')).toBe('La ayuda 1')
  })
})
