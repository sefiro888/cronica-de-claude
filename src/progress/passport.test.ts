import { describe, expect, it } from 'vitest'
import { COMMANDERS, FACTION_IDS } from '../game'
import { readPassport } from './passport'

describe('Pasaporte del Nexo', () => {
  it('tiene una página por pueblo, con su escenario y sus comandantes', () => {
    const { pages, stamped, total } = readPassport({}, {})
    expect(pages).toHaveLength(FACTION_IDS.length)
    expect(pages.every((page) => page.place && page.leaders.length === 2)).toBe(true)
    expect(total).toBe(FACTION_IDS.length + COMMANDERS.length)
    expect(stamped).toBe(0)
  })
  it('sella lo ganado y completa la página con los tres', () => {
    const [kaela, borran] = COMMANDERS.filter((commander) => commander.faction === 'fury').map(({ id }) => id)
    const half = readPassport({ caldera: { wins: 2, hardWins: 0 } }, { [kaela!]: 1 })
    expect(half.stamped).toBe(2)
    expect(half.pages.find((page) => page.faction === 'fury')!.complete).toBe(false)
    const full = readPassport({ caldera: { wins: 2, hardWins: 0 } }, { [kaela!]: 1, [borran!]: 4 })
    expect(full.pages.find((page) => page.faction === 'fury')!.complete).toBe(true)
  })
})
