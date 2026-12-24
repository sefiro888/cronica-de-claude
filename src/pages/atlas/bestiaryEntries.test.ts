import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../../game'
import { BESTIARY, BESTIARY_LEFT, PERSON, metresLabel, rulerStep } from './bestiaryEntries'

describe('G30 · bestiario a escala', () => {
  it('cada criatura es una carta de su pueblo, tiene su lámina y va de menor a mayor', () => {
    for (const { cardId, faction } of BESTIARY) {
      expect(CARD_BY_ID[cardId]?.faction, cardId).toBe(faction)
      expect(existsSync(`public/assets/bestiario/${cardId}.webp`), cardId).toBe(true)
    }
    expect(existsSync(`public/assets/bestiario/${PERSON.id}.webp`)).toBe(true)
    expect(BESTIARY.map(({ height }) => height)).toEqual([...BESTIARY].map(({ height }) => height).sort((a, b) => a - b))
  })

  it('ninguna pisa a su vecina y entre las dos cabe la persona de medida', () => {
    BESTIARY.slice(1).forEach((_, index) => {
      const before = BESTIARY[index]!
      expect(BESTIARY_LEFT[index + 1]! - BESTIARY_LEFT[index]! - before.height * before.ratio).toBeGreaterThan(PERSON.height * PERSON.ratio)
    })
  })

  it('la regla usa pasos redondos y dice centímetros o metros', () => {
    expect([0.2, 3, 12, 45, 260].map(rulerStep)).toEqual([0.05, 0.5, 2, 10, 50])
    expect([0, 0.05, 1.5, 50].map(metresLabel)).toEqual(['suelo', '5 cm', '1,5 m', '50 m'])
  })
})
