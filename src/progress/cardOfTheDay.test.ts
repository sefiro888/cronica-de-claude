import { describe, expect, it } from 'vitest'
import { CARD_BY_ID, PLAYABLE_FACTIONS } from '../game'
import { DAILY_TRICKS, cardOfTheDay } from './cardOfTheDay'

describe('la carta del día', () => {
  it('hay dos por pueblo, todas existen y ninguna se repite', () => {
    const ids = DAILY_TRICKS.map(([id]) => id)
    expect(ids.filter((id) => !CARD_BY_ID[id])).toEqual([])
    expect(new Set(ids).size).toBe(ids.length)
    for (const { id } of PLAYABLE_FACTIONS) expect(ids.filter((card) => CARD_BY_ID[card]!.faction === id), id).toHaveLength(2)
  })
  it('es la misma todo el día y cambia a medianoche', () => {
    expect(cardOfTheDay(new Date(2026, 11, 24, 0, 1)).card.id).toBe(cardOfTheDay(new Date(2026, 11, 24, 23, 59)).card.id)
    expect(cardOfTheDay(new Date(2026, 11, 25)).card.id).not.toBe(cardOfTheDay(new Date(2026, 11, 24)).card.id)
  })
})
