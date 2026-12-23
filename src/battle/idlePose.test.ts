import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../game'
import { STILL, idleKindOf, idlePose, type IdleKind } from './idlePose'

const KINDS: readonly IdleKind[] = ['flyer', 'beast', 'machine', 'spirit', 'plant', 'giant', 'goblin', 'soldier', 'still']

describe('reposo de las criaturas (F35)', () => {
  it('clasifica por lo que es la criatura y deja quietas a las que no son unidades', () => {
    expect(idleKindOf('dragon-caldera', false)).toBe('beast')
    expect(idleKindOf('dragon-caldera', true)).toBe('flyer')
    const spell = Object.values(CARD_BY_ID).find((card) => card.type !== 'unit')!
    expect(idleKindOf(spell.id, false)).toBe('still')
    const used = new Set(Object.values(CARD_BY_ID).map((card) => idleKindOf(card.id, card.keywords.includes('flying'))))
    expect([...used].sort()).toEqual([...KINDS].sort())
  })

  it('son gestos de milímetros: nunca sacan la carta de su casilla', () => {
    for (const kind of KINDS) {
      for (let time = 0; time < 40; time += 0.13) {
        const pose = idlePose(kind, time, 1.7)
        expect(Math.abs(pose.rise), kind).toBeLessThan(0.16)
        expect(Math.abs(pose.stretch - 1), kind).toBeLessThan(0.08)
        for (const angle of [pose.lean, pose.turn, pose.roll]) expect(Math.abs(angle), kind).toBeLessThan(0.16)
      }
    }
    expect(idlePose('still', 12, 3)).toEqual(STILL)
  })
})
