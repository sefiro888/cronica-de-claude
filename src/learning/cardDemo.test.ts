import { describe, expect, it } from 'vitest'
import { CARD_BY_ID } from '../game'
import { buildCardDemo } from './cardDemo'

const playable = Object.values(CARD_BY_ID).filter(({ type }) => type !== 'mana')

describe('F28 · explícame esta carta', () => {
  it('sabe enseñar todas las cartas del juego sin inventarse nada', () => {
    const missing: string[] = []
    let still = 0
    for (const card of playable) {
      const frames = buildCardDemo(card)
      if (!frames) { missing.push(card.id); continue }
      const captions = frames.map(({ caption }) => caption)
      expect(captions.join(' '), card.id).not.toMatch(/undefined|NaN|null/)
      expect(captions.every((caption) => caption.length > 5), card.id).toBe(true)
      if (/prepara una ventaja/.test(captions[1]!)) still += 1
    }
    if (process.env.DEMO_LISTA) console.log(missing.length, missing.join(' '), '\nquietas', still, 'de', playable.length)
    expect(missing).toEqual([])
    // Las que solo preparan algo son la excepción: si crecen, faltan mesas de ejemplo.
    expect(still / playable.length).toBeLessThan(0.05)
  }, 120_000)

  it('las fuentes no tienen demostración', () => {
    expect(buildCardDemo(CARD_BY_ID['fuente-furia']!)).toBeUndefined()
  })
})
