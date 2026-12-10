import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game/decks'
import { rivalSummary } from './rivalSummary'

describe('resumen del rival', () => {
  it('cada mazo inicial da tres amenazas con sus cifras', () => {
    for (const deck of STARTER_DECKS) {
      const summary = rivalSummary(deck)
      expect(summary.threats.length, deck.id).toBe(3)
      for (const threat of summary.threats) expect(threat).toMatch(/\(\d+\/\d+\)$/)
      expect(summary.keywords.length).toBeLessThanOrEqual(3)
    }
  })
})
