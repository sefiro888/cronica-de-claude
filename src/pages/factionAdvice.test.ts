import { describe, expect, it } from 'vitest'
import { STARTER_DECKS } from '../game/decks'
import { ADVISOR } from './factionAdvice'

describe('recomendador de primera facción', () => {
  it('cada respuesta lleva a una facción con mazo inicial y sin repetir', () => {
    const picks = Object.values(ADVISOR).flatMap((row) => Object.values(row).map((entry) => entry.faction))
    expect(new Set(picks).size).toBe(picks.length)
    for (const faction of picks) expect(STARTER_DECKS.some((deck) => deck.faction === faction), faction).toBe(true)
  })
})
