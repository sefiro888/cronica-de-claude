import { describe, expect, it } from 'vitest'
import { factionRank, factionRankLine } from './factionRank'
import type { MatchRecord } from './records'

const rec = (deckId: string, won: boolean, mode: 'ai' | 'pvp' = 'ai'): MatchRecord => ({
  id: `${deckId}-${Math.random()}`, finishedAt: 1, deckId, deckName: deckId, commanderName: 'C', opponentDeckName: 'R',
  won, turns: 10, seconds: 100, damageDealt: 10, seed: 1, mode,
})

describe('rango por facción (mejora 114)', () => {
  it('cuenta solo victorias contra la IA con los mazos de la facción', () => {
    const records = [rec('a', true), rec('a', true), rec('a', true), rec('a', false), rec('b', true), rec('a', true, 'pvp')]
    const rank = factionRank(records, new Set(['a']))
    expect(rank).toEqual({ name: 'Adepto', wins: 3, next: { name: 'Veterano', missing: 3 } })
    expect(factionRankLine('Furia', rank)).toBe('Tu rango con Furia: Adepto · 3 victorias · faltan 3 para Veterano')
  })

  it('empieza en Recluta y termina en Leyenda', () => {
    expect(factionRank([], new Set(['a'])).name).toBe('Recluta')
    const legend = factionRank(Array.from({ length: 20 }, () => rec('a', true)), new Set(['a']))
    expect(legend.next).toBeUndefined()
    expect(factionRankLine('Furia', legend)).toContain('rango máximo')
  })
})
