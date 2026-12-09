import { describe, expect, it } from 'vitest'
import { CARDS, FACTION_IDS } from '../game'
import { ENTRY_CRIES, entryCryFor } from './entryCries'

describe('gritos de entrada', () => {
  it('toda facción con unidades raras o míticas tiene grito', () => {
    const needed = new Set(CARDS.filter((card) => card.type === 'unit' && (card.rarity === 'rare' || card.rarity === 'mythic')).map((card) => card.faction))
    for (const faction of needed) expect(ENTRY_CRIES[faction]?.length, faction).toBeGreaterThan(0)
    expect(Object.keys(ENTRY_CRIES).sort()).toEqual([...FACTION_IDS].sort())
  })
  it('la misma invocación dice siempre la misma frase', () => {
    expect(entryCryFor('enanos', 'abc-1')).toBe(entryCryFor('enanos', 'abc-1'))
    expect(ENTRY_CRIES.enanos).toContain(entryCryFor('enanos', 'abc-1'))
  })
})
